// Thông tin lớp, cài đặt, môn học, danh sách học sinh, tài khoản.
const crypto = require('crypto');
const express = require('express');
const db = require('../lib/db');
const auth = require('../lib/auth');
const password = require('../lib/password');
const { laGV, laBanBienTap, chiGV, HttpError } = require('../lib/quyen');
const { lamSach, wrap } = require('../lib/kiemtra');

const router = express.Router();

const CAI_DAT_SUA_DUOC = {
  ten_lop: { type: 'text', max: 100, label: 'tên lớp' },
  truong: { type: 'text', max: 150, label: 'tên trường' },
  khoa: { type: 'text', max: 50 },
  nam_hoc: { type: 'text', max: 50 },
  gvcn: { type: 'text', max: 100 },
  phu_trach: { type: 'text', max: 100 },
  kiem_duyet: { type: 'text', max: 100 },
  loi_ngo: { type: 'longtext', max: 5000 },
  hoc_ky_hien_tai: { type: 'enum', values: ['1', '2'] },
  phe_binh_cong_khai: { type: 'enum', values: ['0', '1'] },
  tuyen_duong_cong_khai: { type: 'enum', values: ['0', '1'] },
  can_duyet: { type: 'enum', values: ['0', '1'] },
  push_yen_tu: { type: 'time', label: 'giờ bắt đầu yên lặng' },
  push_yen_den: { type: 'time', label: 'giờ kết thúc yên lặng' },
  push_nhac_toi: { type: 'enum', values: ['0', '1'] },
  push_gio_nhac: { type: 'time', label: 'giờ nhắc' },
};

// Thông tin chung của lớp mà ai đăng nhập cũng cần
router.get('/lop', (req, res) => {
  const cd = db.caiDat();
  const monhoc = db.all('SELECT id, ten, giao_vien, kieu, thu_tu FROM monhoc WHERE active = 1 ORDER BY thu_tu, id');
  const out = { cai_dat: cd, mon_hoc: monhoc };
  // Ban biên tập cần danh sách để chọn tên khi ghi tuyên dương / phê bình
  if (laBanBienTap(req.user)) {
    out.hoc_sinh = db.all('SELECT id, stt, ho_ten, ten_goi FROM hocsinh WHERE active = 1 ORDER BY stt, ho_ten');
  }
  res.json(out);
});

router.put('/lop/cai-dat', chiGV, (req, res) => {
  const v = lamSach(req.body, CAI_DAT_SUA_DUOC, { partial: true });
  db.tx(() => { for (const [k, val] of Object.entries(v)) db.datCaiDat(k, val); });
  res.json({ cai_dat: db.caiDat() });
});

// ---------- Môn học ----------
const MON = {
  ten: { type: 'text', required: true, max: 60, label: 'tên môn' },
  giao_vien: { type: 'text', max: 100 },
  kieu: { type: 'enum', values: ['diem', 'nhanxet'] },
  thu_tu: { type: 'int' },
};
router.get('/monhoc', (req, res) => {
  res.json(db.all('SELECT * FROM monhoc WHERE active = 1 ORDER BY thu_tu, id'));
});
router.post('/monhoc', chiGV, (req, res) => {
  const v = lamSach(req.body, MON);
  const thuTu = v.thu_tu ?? (db.get('SELECT COALESCE(MAX(thu_tu),0)+1 AS n FROM monhoc').n);
  const r = db.run('INSERT INTO monhoc (ten, giao_vien, kieu, thu_tu) VALUES (?, ?, ?, ?)', [v.ten, v.giao_vien, v.kieu || 'diem', thuTu]);
  res.json(db.get('SELECT * FROM monhoc WHERE id = ?', [r.lastInsertRowid]));
});
router.put('/monhoc/:id', chiGV, (req, res) => {
  const v = lamSach(req.body, MON, { partial: true });
  const cu = db.get('SELECT * FROM monhoc WHERE id = ?', [req.params.id]);
  if (!cu) throw new HttpError(404, 'Không tìm thấy môn học');
  const m = { ...cu, ...v };
  db.run('UPDATE monhoc SET ten = ?, giao_vien = ?, kieu = ?, thu_tu = ? WHERE id = ?', [m.ten, m.giao_vien, m.kieu, m.thu_tu, cu.id]);
  res.json(db.get('SELECT * FROM monhoc WHERE id = ?', [cu.id]));
});
// Đưa môn lên / xuống một bậc: đánh lại số thứ tự 1, 2, 3… rồi đổi chỗ với môn bên cạnh
router.post('/monhoc/:id/doi-cho', chiGV, (req, res) => {
  const huong = Number((req.body || {}).huong) < 0 ? -1 : 1;
  db.tx(() => {
    const ds = db.all('SELECT id FROM monhoc WHERE active = 1 ORDER BY thu_tu, id').map(m => m.id);
    const i = ds.indexOf(Number(req.params.id));
    if (i < 0) throw new HttpError(404, 'Không tìm thấy môn học');
    const j = i + huong;
    if (j >= 0 && j < ds.length) [ds[i], ds[j]] = [ds[j], ds[i]];
    ds.forEach((id, k) => db.run('UPDATE monhoc SET thu_tu = ? WHERE id = ?', [k + 1, id]));
  });
  res.json(db.all('SELECT * FROM monhoc WHERE active = 1 ORDER BY thu_tu, id'));
});
// Bỏ môn = ẩn đi, điểm và bài tập cũ vẫn giữ
router.delete('/monhoc/:id', chiGV, (req, res) => {
  db.run('UPDATE monhoc SET active = 0 WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

// ---------- Học sinh ----------
router.get('/hocsinh', (req, res) => {
  if (!laBanBienTap(req.user)) throw new HttpError(403, 'Không có quyền');
  const ds = db.all(`
    SELECT h.*,
      (SELECT COUNT(*) FROM ghinhan_hs gh JOIN ghinhan g ON g.id = gh.ghinhan_id
        WHERE gh.hocsinh_id = h.id AND g.loai = 'tuyen_duong' AND g.trang_thai = 'da_dang') AS so_tuyen_duong,
      (SELECT COUNT(*) FROM ghinhan_hs gh JOIN ghinhan g ON g.id = gh.ghinhan_id
        WHERE gh.hocsinh_id = h.id AND g.loai = 'phe_binh' AND g.trang_thai = 'da_dang') AS so_phe_binh
    FROM hocsinh h WHERE h.active = 1 ORDER BY h.stt, h.ho_ten`);
  if (laGV(req.user)) {
    const tk = db.all(`SELECT l.hocsinh_id, u.id, u.username, u.ho_ten, u.vai_tro, u.active
      FROM lienket l JOIN users u ON u.id = l.user_id ORDER BY u.vai_tro, u.id`);
    for (const h of ds) h.tai_khoan = tk.filter(t => t.hocsinh_id === h.id);
  } else {
    // Ghi chú về học sinh là của riêng cô (hoàn cảnh gia đình…): ban cán sự không nhận
    for (const h of ds) delete h.ghi_chu;
  }
  res.json(ds);
});

// Tên gọi mặc định: tên (chữ cuối). Trùng tên thì thêm họ đệm cuối: "Hân" → "Lê Hân".
function tenGoiTuHoTen(hoTen) {
  const p = hoTen.trim().split(/\s+/);
  return p[p.length - 1];
}

// Một dòng dán vào → [họ tên, tên gọi]. Nhận cả kiểu gõ tay "1. Nguyễn Văn An | An"
// lẫn kiểu dán từ Excel "1⇥Nguyễn Văn An⇥12/03/2010" (bỏ cột STT, lấy ô đầu tiên có chữ).
function tachDong(d) {
  if (d.includes('|')) {
    const [a, b] = d.split('|');
    return [a.replace(/^\d+[.)]?\s+/, '').trim(), (b || '').trim()];
  }
  const o = d.split('\t').map(s => s.trim()).filter(Boolean);
  const coChu = o.filter(s => /\p{L}/u.test(s) && !/^\d+[.)]?$/.test(s));
  return [(coChu[0] || '').replace(/^\d+[.)]?\s+/, '').trim(), ''];
}

// Đọc danh sách dán vào → các dòng sẽ thêm, CHƯA ghi gì.
// Mỗi dòng: { ho_ten, ten_goi, trung } — trung = đã có bạn cùng họ tên trong lớp (sẽ bỏ qua).
// Tên gọi trùng nhau (trong lớp hoặc trong chính danh sách) → thêm họ để phân biệt: "Anh" → "Trần Anh".
function docDanhSach(vao) {
  const raw = Array.isArray(vao)
    ? vao.map(x => [String((x || {}).ho_ten || ''), String((x || {}).ten_goi || '')])
    : String(vao || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(tachDong);
  if (!raw.length) throw new HttpError(400, 'Danh sách trống');
  if (raw.length > 80) throw new HttpError(400, 'Tối đa 80 học sinh một lần');
  const lop = db.all('SELECT ho_ten, ten_goi FROM hocsinh WHERE active = 1');
  const daCo = new Set(lop.map(h => h.ho_ten.toLowerCase()));
  const dong = [];
  for (const [a, b] of raw) {
    const hoTen = a.replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!hoTen) continue;
    const trung = daCo.has(hoTen.toLowerCase());
    daCo.add(hoTen.toLowerCase());
    const tuDat = b.trim().slice(0, 50);
    dong.push({ ho_ten: hoTen, ten_goi: tuDat || tenGoiTuHoTen(hoTen), tu_dat: !!tuDat, trung });
  }
  const dem = {};
  for (const t of [...lop.map(h => h.ten_goi), ...dong.filter(d => !d.trung).map(d => d.ten_goi)]) dem[t] = (dem[t] || 0) + 1;
  for (const d of dong) {
    if (!d.trung && !d.tu_dat && dem[d.ten_goi] > 1) d.ten_goi = `${d.ho_ten.split(' ')[0]} ${d.ten_goi}`;
    delete d.tu_dat;
  }
  return dong;
}

// Xem trước khi thêm: cô kiểm tra họ tên, sửa tên gọi rồi mới bấm Thêm
router.post('/hocsinh/xem-truoc', chiGV, (req, res) => {
  res.json({ dong: docDanhSach((req.body || {}).danh_sach) });
});

// Thêm nhiều học sinh một lúc: danh_sach là chữ dán vào (mỗi dòng một bạn, tên gọi sau dấu "|")
// hoặc mảng [{ho_ten, ten_goi}] từ bước xem trước. Bạn đã có trong lớp thì bỏ qua.
router.post('/hocsinh', chiGV, (req, res) => {
  const dong = docDanhSach((req.body || {}).danh_sach);
  const kq = db.tx(() => {
    let stt = db.get('SELECT COALESCE(MAX(stt),0) AS n FROM hocsinh WHERE active = 1').n;
    const ids = [];
    for (const d of dong.filter(x => !x.trung)) {
      ids.push(Number(db.run('INSERT INTO hocsinh (stt, ho_ten, ten_goi) VALUES (?, ?, ?)', [++stt, d.ho_ten, d.ten_goi]).lastInsertRowid));
    }
    return { them: ids.length, ids, trung: dong.filter(x => x.trung).map(x => x.ho_ten) };
  });
  res.json(kq);
});

// Hoàn tác lần thêm vừa rồi: em chưa có dữ liệu gì (chưa tài khoản, ghi nhận, điểm…) thì xóa hẳn,
// em đã có dữ liệu thì chỉ ẩn để không mất gì.
router.post('/hocsinh/hoan-tac', chiGV, (req, res) => {
  const ids = idsHocSinh((req.body || {}).ids).slice(0, 200);
  const kq = db.tx(() => {
    let xoa = 0; let an = 0;
    for (const id of ids) {
      const coDuLieu = ['lienket', 'ghinhan_hs', 'baitap_xong', 'diem', 'nhanxet']
        .some(b => db.get(`SELECT 1 FROM ${b} WHERE hocsinh_id = ? LIMIT 1`, [id]));
      if (coDuLieu) { anHocSinh(id); an++; } else if (db.run('DELETE FROM hocsinh WHERE id = ?', [id]).changes) xoa++;
    }
    return { xoa, an };
  });
  res.json(kq);
});

// Chuyển lớp / thôi học nhiều em một lúc
router.post('/hocsinh/an-nhieu', chiGV, (req, res) => {
  const ids = idsHocSinh((req.body || {}).ids).slice(0, 200);
  if (!ids.length) throw new HttpError(400, 'Chưa chọn học sinh nào');
  const khoa = db.tx(() => ids.reduce((n, id) => n + anHocSinh(id), 0));
  res.json({ ok: true, an: ids.length, khoa_tai_khoan: khoa });
});

router.put('/hocsinh/:id', chiGV, (req, res) => {
  const v = lamSach(req.body, {
    ho_ten: { type: 'text', max: 100, label: 'họ tên' },
    ten_goi: { type: 'text', max: 50, label: 'tên gọi' },
    stt: { type: 'int' },
    ghi_chu: { type: 'text', max: 300 },
  }, { partial: true });
  const cu = db.get('SELECT * FROM hocsinh WHERE id = ?', [req.params.id]);
  if (!cu) throw new HttpError(404, 'Không tìm thấy học sinh');
  const h = { ...cu, ...v };
  if (!h.ho_ten || !h.ten_goi) throw new HttpError(400, 'Họ tên và tên gọi không được để trống');
  db.run('UPDATE hocsinh SET ho_ten = ?, ten_goi = ?, stt = ?, ghi_chu = ? WHERE id = ?', [h.ho_ten, h.ten_goi, h.stt, h.ghi_chu, cu.id]);
  res.json(db.get('SELECT * FROM hocsinh WHERE id = ?', [cu.id]));
});

// Chuyển lớp / thôi học: ẩn khỏi danh sách, dữ liệu cũ giữ nguyên
// Tài khoản phụ huynh / học sinh chỉ gắn với em này (không còn em nào khác đang học) thì khóa luôn.
function anHocSinh(id) {
  return db.tx(() => {
    db.run('UPDATE hocsinh SET active = 0 WHERE id = ?', [id]);
    const tk = db.all(`SELECT u.id FROM users u JOIN lienket l ON l.user_id = u.id
      WHERE l.hocsinh_id = ? AND u.vai_tro IN ('phuhuynh','hocsinh') AND u.active = 1
        AND NOT EXISTS (SELECT 1 FROM lienket l2 JOIN hocsinh h2 ON h2.id = l2.hocsinh_id
          WHERE l2.user_id = u.id AND h2.active = 1)`, [id]);
    for (const t of tk) {
      db.run('UPDATE users SET active = 0 WHERE id = ?', [t.id]);
      db.run('DELETE FROM sessions WHERE user_id = ?', [t.id]);
    }
    return tk.length;
  });
}
router.delete('/hocsinh/:id', chiGV, (req, res) => {
  res.json({ ok: true, khoa_tai_khoan: anHocSinh(Number(req.params.id)) });
});

// ---------- Tài khoản ----------
const BANG_CHU = 'abcdefghjkmnpqrstuvwxyz23456789';
function matKhauTam() {
  for (;;) {
    let s = '';
    for (let i = 0; i < 8; i++) s += BANG_CHU[crypto.randomInt(BANG_CHU.length)];
    if (/[a-z]/.test(s) && /\d/.test(s)) return s;
  }
}
function khongDau(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]/g, '');
}
function tenDangNhapMoi(goc) {
  let ten = goc;
  let i = 2;
  while (db.get('SELECT 1 FROM users WHERE username = ?', [ten])) ten = `${goc}${i++}`;
  return ten;
}

router.get('/taikhoan', chiGV, (req, res) => {
  const ds = db.all(`SELECT id, username, ho_ten, vai_tro, kiem_duyet, active, phai_doi_mk, tao_luc,
      (SELECT COUNT(*) FROM push_dangky p WHERE p.user_id = users.id) AS so_may FROM users ORDER BY vai_tro, ho_ten`);
  const lk = db.all('SELECT l.user_id, h.id, h.ten_goi, h.stt FROM lienket l JOIN hocsinh h ON h.id = l.hocsinh_id ORDER BY h.stt');
  for (const u of ds) u.hoc_sinh = lk.filter(x => x.user_id === u.id).map(x => ({ id: x.id, ten_goi: x.ten_goi, stt: x.stt }));
  // Cô → ban cán sự → phụ huynh → học sinh; trong mỗi nhóm theo số thứ tự của em (bố, mẹ cùng em đứng cạnh nhau)
  const THU_TU = { gvcn: 0, bcs: 1, phuhuynh: 2, hocsinh: 3 };
  const sttDau = (u) => (u.hoc_sinh[0] ? u.hoc_sinh[0].stt : 9999);
  ds.sort((a, b) => THU_TU[a.vai_tro] - THU_TU[b.vai_tro] || sttDau(a) - sttDau(b) || a.id - b.id);
  res.json(ds);
});

function datLienKet(userId, ids) {
  db.run('DELETE FROM lienket WHERE user_id = ?', [userId]);
  for (const hid of ids) {
    if (db.get('SELECT 1 FROM hocsinh WHERE id = ?', [hid])) db.run('INSERT OR IGNORE INTO lienket (user_id, hocsinh_id) VALUES (?, ?)', [userId, hid]);
  }
}
const idsHocSinh = (x) => (Array.isArray(x) ? x : []).map(Number).filter(Number.isInteger);

router.post('/taikhoan', chiGV, wrap(async (req, res) => {
  const v = lamSach(req.body, {
    username: { type: 'text', max: 40 },
    ho_ten: { type: 'text', required: true, max: 100, label: 'họ tên' },
    vai_tro: { type: 'enum', required: true, values: ['gvcn', 'bcs', 'phuhuynh', 'hocsinh'], label: 'vai trò' },
    kiem_duyet: { type: 'bool' },
  });
  let username = v.username;
  if (username && !/^[a-zA-Z0-9._-]{3,40}$/.test(username)) throw new HttpError(400, 'Tên đăng nhập 3–40 ký tự, chỉ chữ không dấu, số, dấu . _ -');
  if (!username) username = tenDangNhapMoi(khongDau(v.ho_ten).slice(0, 20) || 'tk');
  if (db.get('SELECT 1 FROM users WHERE username = ?', [username])) throw new HttpError(400, 'Tên đăng nhập đã có người dùng');
  const mk = matKhauTam();
  const hash = await password.hashAsync(mk);
  // Tài khoản học sinh chưa chọn em nào trong lớp: thêm luôn em vào danh sách lớp (nếu cô đồng ý)
  // — tài khoản và học sinh trong danh sách lớp là hai thứ khác nhau, dễ nhầm.
  let ids = idsHocSinh(req.body.hoc_sinh);
  const themVaoLop = v.vai_tro === 'hocsinh' && !ids.length && req.body.them_vao_lop === true;
  const id = db.tx(() => {
    if (themVaoLop) {
      const cung = db.get('SELECT id FROM hocsinh WHERE active = 1 AND ho_ten = ? COLLATE NOCASE', [v.ho_ten]);
      if (cung) ids = [cung.id];
      else {
        const [d] = docDanhSach([{ ho_ten: v.ho_ten }]);
        const stt = db.get('SELECT COALESCE(MAX(stt),0) AS n FROM hocsinh WHERE active = 1').n + 1;
        ids = [Number(db.run('INSERT INTO hocsinh (stt, ho_ten, ten_goi) VALUES (?, ?, ?)', [stt, d.ho_ten, d.ten_goi]).lastInsertRowid)];
      }
    }
    const r = db.run('INSERT INTO users (username, password_hash, ho_ten, vai_tro, kiem_duyet, phai_doi_mk) VALUES (?, ?, ?, ?, ?, 1)',
      [username, hash, v.ho_ten, v.vai_tro, v.vai_tro === 'bcs' ? v.kiem_duyet : 0]);
    datLienKet(r.lastInsertRowid, ids);
    return r.lastInsertRowid;
  });
  res.json({ id, username, mat_khau_tam: mk, them_vao_lop: themVaoLop });
}));

// Tài khoản phụ huynh thứ hai cho mỗi gia đình (bố và mẹ mỗi người một tài khoản).
// "Gia đình" = một tài khoản phụ huynh đang có cùng các em gắn với nó (anh chị em cùng lớp dùng
// chung một tài khoản thì chỉ tạo MỘT tài khoản thứ hai, gắn cả các em). Bỏ qua gia đình đã có từ
// hai tài khoản trở lên, và em chưa có tài khoản phụ huynh nào (dùng nút tạo tài khoản thứ nhất).
router.post('/taikhoan/thu-hai', chiGV, wrap(async (req, res) => {
  const soTk = (hid) => db.get(`SELECT COUNT(*) AS n FROM lienket l JOIN users u ON u.id = l.user_id
      WHERE l.hocsinh_id = ? AND u.vai_tro = 'phuhuynh'`, [hid]).n;
  const giaDinh = db.all("SELECT id FROM users WHERE vai_tro = 'phuhuynh' ORDER BY id");
  const ketQua = [];
  const daXet = new Set();
  for (const g of giaDinh) {
    const con = db.all(`SELECT h.* FROM lienket l JOIN hocsinh h ON h.id = l.hocsinh_id
        WHERE l.user_id = ? AND h.active = 1 ORDER BY h.stt, h.id`, [g.id]);
    if (!con.length || con.some(h => daXet.has(h.id) || soTk(h.id) !== 1)) continue;
    con.forEach(h => daXet.add(h.id));
    const mk = matKhauTam();
    const dau = con[0];
    const username = tenDangNhapMoi(`ph2.${khongDau(dau.ten_goi).slice(0, 16)}${String(dau.stt || dau.id).padStart(2, '0')}`);
    const tenCon = con.map(h => h.ho_ten).join(', ');
    const hash = await password.hashAsync(mk);
    db.tx(() => {
      const r = db.run("INSERT INTO users (username, password_hash, ho_ten, vai_tro, phai_doi_mk) VALUES (?, ?, ?, 'phuhuynh', 1)",
        [username, hash, `Phụ huynh thứ hai · ${tenCon}`]);
      for (const h of con) db.run('INSERT INTO lienket (user_id, hocsinh_id) VALUES (?, ?)', [r.lastInsertRowid, h.id]);
    });
    ketQua.push({ stt: dau.stt, hoc_sinh: tenCon, username, mat_khau_tam: mk });
  }
  const chuaCo = db.all(`SELECT COUNT(*) AS n FROM hocsinh h WHERE h.active = 1 AND NOT EXISTS (
      SELECT 1 FROM lienket l JOIN users u ON u.id = l.user_id WHERE l.hocsinh_id = h.id AND u.vai_tro = 'phuhuynh')`)[0].n;
  res.json({ tai_khoan: ketQua, chua_co_tai_khoan_nao: chuaCo });
}));

// Tạo tài khoản phụ huynh (hoặc học sinh) cho mọi bạn chưa có
router.post('/taikhoan/hang-loat', chiGV, wrap(async (req, res) => {
  const vaiTro = (req.body || {}).vai_tro === 'hocsinh' ? 'hocsinh' : 'phuhuynh';
  const chuaCo = db.all(`SELECT h.* FROM hocsinh h WHERE h.active = 1 AND NOT EXISTS (
      SELECT 1 FROM lienket l JOIN users u ON u.id = l.user_id WHERE l.hocsinh_id = h.id AND u.vai_tro = ?)
    ORDER BY h.stt`, [vaiTro]);
  const ketQua = [];
  for (const h of chuaCo) {
    const mk = matKhauTam();
    const goc = `${vaiTro === 'phuhuynh' ? 'ph' : 'hs'}.${khongDau(h.ten_goi).slice(0, 16)}${String(h.stt || h.id).padStart(2, '0')}`;
    const username = tenDangNhapMoi(goc);
    const hoTen = vaiTro === 'phuhuynh' ? `Phụ huynh ${h.ho_ten}` : h.ho_ten;
    const hash = await password.hashAsync(mk);
    db.tx(() => {
      const r = db.run('INSERT INTO users (username, password_hash, ho_ten, vai_tro, phai_doi_mk) VALUES (?, ?, ?, ?, 1)', [username, hash, hoTen, vaiTro]);
      db.run('INSERT INTO lienket (user_id, hocsinh_id) VALUES (?, ?)', [r.lastInsertRowid, h.id]);
    });
    ketQua.push({ stt: h.stt, hoc_sinh: h.ho_ten, username, mat_khau_tam: mk });
  }
  res.json({ vai_tro: vaiTro, tai_khoan: ketQua });
}));

router.put('/taikhoan/:id', chiGV, (req, res) => {
  const u = db.get('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!u) throw new HttpError(404, 'Không tìm thấy tài khoản');
  const v = lamSach(req.body, {
    ho_ten: { type: 'text', max: 100 },
    vai_tro: { type: 'enum', values: ['phuhuynh', 'hocsinh', 'bcs'], label: 'vai trò' },
    kiem_duyet: { type: 'bool' },
    active: { type: 'bool' },
  }, { partial: true });
  if (u.id === req.user.id && v.active === 0) throw new HttpError(400, 'Không thể tự khóa tài khoản của mình');
  // Đổi qua lại giữa phụ huynh / học sinh / ban cán sự; tài khoản giáo viên giữ nguyên vai trò
  if (v.vai_tro && v.vai_tro !== u.vai_tro && u.vai_tro === 'gvcn') throw new HttpError(400, 'Không đổi vai trò của tài khoản giáo viên');
  const m = { ...u, ...v };
  if (!m.ho_ten) throw new HttpError(400, 'Họ tên không được để trống');
  db.run('UPDATE users SET ho_ten = ?, vai_tro = ?, kiem_duyet = ?, active = ? WHERE id = ?',
    [m.ho_ten, m.vai_tro, m.vai_tro === 'bcs' ? m.kiem_duyet : 0, m.active, u.id]);
  if (Array.isArray(req.body.hoc_sinh)) datLienKet(u.id, idsHocSinh(req.body.hoc_sinh));
  if (!m.active) auth.destroyUserSessions(u.id);
  res.json({ ok: true });
});

router.post('/taikhoan/:id/cap-lai-mat-khau', chiGV, wrap(async (req, res) => {
  const u = db.get('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!u) throw new HttpError(404, 'Không tìm thấy tài khoản');
  if (u.id === req.user.id) throw new HttpError(400, 'Đổi mật khẩu của chính mình ở mục Tài khoản');
  const mk = matKhauTam();
  // Cô cấp lại mật khẩu nghĩa là muốn người này vào được: mở khóa luôn
  db.run('UPDATE users SET password_hash = ?, phai_doi_mk = 1, active = 1 WHERE id = ?', [await password.hashAsync(mk), u.id]);
  auth.destroyUserSessions(u.id);
  res.json({ username: u.username, mat_khau_tam: mk });
}));

module.exports = router;
