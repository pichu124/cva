// THÔNG BÁO ĐẨY (Web Push): hiện tin của lớp lên màn hình điện thoại phụ huynh.
//
// Ai nhận gì:
//   - Bảng tin, bài tập, lịch thi vừa ĐƯỢC ĐĂNG (đã duyệt)  → mọi người trong lớp, trừ người đăng / người duyệt
//   - Tuyên dương / phê bình có tên một em                   → CHỈ gia đình em đó (tài khoản gắn với em)
//   - Bài mới chờ duyệt                                      → cô chủ nhiệm và người kiểm duyệt
//   - Buổi tối: bài phải nộp / bài kiểm tra ngày mai         → phụ huynh, học sinh (bỏ bài con đã làm xong)
// Bài còn chờ duyệt KHÔNG báo cho phụ huynh. Một bài chỉ báo một lần, kể cả khi sửa rồi duyệt lại.
//
// Quyền riêng tư: thông báo phê bình chỉ ghi "có ghi nhận mới về em X", không hiện lý do trên
// màn hình khóa. Máy mà phiên đăng nhập đã hết (30 ngày, đổi mật khẩu) không nhận nội dung nữa,
// chỉ nhận một lời nhắc đăng nhập lại. Tài khoản bị khóa không nhận gì.
//
// Đẩy là việc phụ: mọi hàm ở đây nuốt lỗi, không bao giờ làm hỏng việc lưu bài của cô.
// (Cách làm kế thừa lib/day.js của CASA Mầm non: trần số lượt gửi đồng thời, hạn chờ mỗi lượt,
// gói tin không gộp nhầm nhau trên màn hình khóa.)
const db = require('./db');
const { SESSION_TTL } = require('./auth');
const { homNay, bayGio, congNgay } = require('./ngay');

let webpush = null;
try { webpush = require('web-push'); } catch (_) { webpush = null; }

const TRAN_DONG_THOI = 8;        // số lượt gửi chạy cùng lúc
const HAN_CHO = 15000;           // ms — dịch vụ đẩy im lặng quá lâu thì bỏ lượt đó
const TTL = 24 * 3600;           // giây — điện thoại tắt máy cả ngày vẫn nhận được khi bật lại

// Chỉ đẩy tới dịch vụ đẩy thật của trình duyệt — không để ai đăng ký một địa chỉ nội bộ
// rồi mượn máy chủ gọi vào đó.
const DICH_VU_HOP_LE = ['fcm.googleapis.com', 'android.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];
function laDiaChiDayHopLe(endpoint) {
  try {
    const u = new URL(endpoint);
    if (u.protocol !== 'https:' || (u.port && u.port !== '443') || u.username || u.password) return false;
    return DICH_VU_HOP_LE.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch (_) { return false; }
}

// Kiểm thử thay hàm gửi thật bằng hàm ghi lại.
let boGui = (sub, than, opts) => webpush.sendNotification(sub, than, opts);
function _datBoGui(fn) { boGui = fn; }

const coGoiDay = () => !!webpush;

// ---------- Khóa VAPID: sinh một lần, cất trong bảng bimat ----------
function khoa() {
  if (!webpush) return null;
  const row = db.get("SELECT gia_tri FROM bimat WHERE khoa = 'vapid'");
  if (row) { try { return JSON.parse(row.gia_tri); } catch (_) { /* hỏng thì sinh lại */ } }
  const k = webpush.generateVAPIDKeys();
  db.run("INSERT OR REPLACE INTO bimat (khoa, gia_tri) VALUES ('vapid', ?)", [JSON.stringify(k)]);
  return k;
}
const khoaCongKhai = () => { const k = khoa(); return k ? k.publicKey : ''; };

// Dịch vụ đẩy (nhất là Apple) đòi một địa chỉ liên hệ thật: VAPID_SUBJECT, hoặc địa chỉ web của app.
function chuDe() {
  const s = process.env.VAPID_SUBJECT || process.env.PUBLIC_URL || (db.get("SELECT gia_tri FROM bimat WHERE khoa = 'dia_chi_web'") || {}).gia_tri;
  if (s && /^(mailto:|https:\/\/)/.test(s)) return s;
  return 'mailto:lop@example.com';
}
function nhoDiaChiWeb(origin) {
  if (/^https:\/\/[^/]+$/.test(String(origin || ''))) db.run("INSERT OR REPLACE INTO bimat (khoa, gia_tri) VALUES ('dia_chi_web', ?)", [origin]);
}

// ---------- Đăng ký của từng máy ----------
function tenThietBi(ua) {
  ua = String(ua || '');
  if (/iPhone|iPad|iPod/.test(ua)) return 'iPhone / iPad';
  if (/Android/.test(ua)) return 'Android';
  if (/Macintosh/.test(ua)) return 'Máy Mac';
  if (/Windows/.test(ua)) return 'Máy tính Windows';
  return 'Thiết bị khác';
}

function dangKy(userId, sub, phien, ua) {
  const endpoint = String((sub && sub.endpoint) || '').trim();
  const keys = (sub && sub.keys) || {};
  const p256dh = String(keys.p256dh || '').trim();
  const auth = String(keys.auth || '').trim();
  if (!laDiaChiDayHopLe(endpoint) || endpoint.length > 2000 || !/^[A-Za-z0-9_-]{20,200}$/.test(p256dh) || !/^[A-Za-z0-9_-]{8,100}$/.test(auth)) {
    return { ok: false, loi: 'Thông tin đăng ký từ trình duyệt không hợp lệ' };
  }
  // Cùng một máy mà người khác đăng nhập rồi bật: máy chuyển sang người mới, người cũ thôi nhận trên máy đó.
  db.run(`INSERT INTO push_dangky (endpoint, user_id, p256dh, auth, phien, da_nhac, thiet_bi, loi_cuoi) VALUES (?, ?, ?, ?, ?, 0, ?, '')
          ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
            phien = excluded.phien, da_nhac = 0, thiet_bi = excluded.thiet_bi, loi_cuoi = ''`,
  [endpoint, userId, p256dh, auth, phien || '', tenThietBi(ua)]);
  return { ok: true };
}

// App gọi mỗi lần mở: nối máy với phiên đăng nhập hiện tại. Chỉ nối khi máy đã thuộc đúng người này —
// người khác đăng nhập trên máy đó thì phải tự bấm "Bật thông báo".
function dongBo(userId, endpoint, phien) {
  const r = db.run('UPDATE push_dangky SET phien = ?, da_nhac = 0 WHERE endpoint = ? AND user_id = ?', [phien || '', String(endpoint || ''), userId]);
  return { con_dang_ky: r.changes === 1 };
}

function huy(userId, endpoint) {
  return db.run('DELETE FROM push_dangky WHERE endpoint = ? AND user_id = ?', [String(endpoint || ''), userId]).changes;
}
// Đăng xuất: máy đó thôi nhận ngay.
function huyTheoPhien(phien) {
  if (phien) db.run('DELETE FROM push_dangky WHERE phien = ?', [phien]);
}
const soMay = (userId) => db.get('SELECT COUNT(*) AS n FROM push_dangky WHERE user_id = ?', [userId]).n;

// ---------- Gửi ----------
let dangChay = 0;
const cho = [];
function xepLuot(fn) {
  return new Promise((xong, hong) => {
    cho.push({ fn, xong, hong });
    chayTiep();
  });
}
function chayTiep() {
  while (dangChay < TRAN_DONG_THOI && cho.length) {
    const v = cho.shift();
    dangChay += 1;
    Promise.resolve().then(v.fn).then(v.xong, v.hong).then(() => { dangChay -= 1; chayTiep(); });
  }
}

const cat = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
let demGop = 0;
function dongGoi(goi) {
  return {
    tieuDe: cat(goi.tieuDe || tenLop(), 120),
    noiDung: String(goi.noiDung || '').slice(0, 400),
    hash: /^#\//.test(goi.hash || '') ? goi.hash : '#/homnay',
    // Cùng "gop" thì tin sau thay tin trước trên màn hình khóa. Không khai thì mỗi tin một chỗ riêng,
    // để không tin nào của cô bị ăn mất.
    gop: goi.gop ? String(goi.gop).slice(0, 80) : `rieng-${Date.now().toString(36)}-${++demGop}`,
  };
}
const tenLop = () => db.caiDat().ten_lop || 'Lớp học';

// Gửi tới mọi máy của một người. Trả về số máy nhận được nội dung thật.
async function guiChoNguoi(userId, goi) {
  if (!webpush) return { gui_duoc: 0, hong: 0 };
  const k = khoa();
  const ds = db.all(`SELECT p.*, EXISTS (SELECT 1 FROM sessions s WHERE s.token = p.phien AND s.user_id = p.user_id AND s.created_at > ?) AS con_phien
      FROM push_dangky p JOIN users u ON u.id = p.user_id WHERE p.user_id = ? AND u.active = 1`, [Date.now() - SESSION_TTL, userId]);
  const than = JSON.stringify(dongGoi(goi));
  const nhac = JSON.stringify(dongGoi({
    tieuDe: tenLop(), noiDung: 'Có tin mới từ lớp. Mở app và đăng nhập lại để xem và tiếp tục nhận thông báo.', hash: '#/', gop: 'dang-nhap-lai',
  }));
  const viec = [];
  for (const d of ds) {
    if (d.con_phien) viec.push({ d, laNhac: false });
    // Phiên đã hết: nhắc đúng một lần, không gửi nội dung (máy có thể đã sang tay người khác)
    else if (!d.da_nhac && db.run('UPDATE push_dangky SET da_nhac = 1 WHERE endpoint = ? AND da_nhac = 0', [d.endpoint]).changes) viec.push({ d, laNhac: true });
  }
  let guiDuoc = 0, hong = 0;
  const opts = { vapidDetails: { subject: chuDe(), publicKey: k.publicKey, privateKey: k.privateKey }, TTL, timeout: HAN_CHO };
  await Promise.all(viec.map(({ d, laNhac }) => xepLuot(() => boGui({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, laNhac ? nhac : than, opts))
    .then(() => {
      if (!laNhac) guiDuoc += 1;
      if (d.loi_cuoi) db.run("UPDATE push_dangky SET loi_cuoi = '' WHERE endpoint = ?", [d.endpoint]);
    })
    .catch((err) => {
      hong += 1;
      const ma = err && err.statusCode;
      try {
        // 404 / 410: trình duyệt đã gỡ đăng ký (gỡ app, xóa dữ liệu) — xóa luôn
        if (ma === 404 || ma === 410) db.run('DELETE FROM push_dangky WHERE endpoint = ?', [d.endpoint]);
        else {
          db.run('UPDATE push_dangky SET loi_cuoi = ? WHERE endpoint = ?', [String(ma || (err && err.message) || 'lỗi').slice(0, 200), d.endpoint]);
          if (laNhac) db.run('UPDATE push_dangky SET da_nhac = 0 WHERE endpoint = ?', [d.endpoint]);
        }
      } catch (_) { /* bỏ qua */ }
    })));
  return { gui_duoc: guiDuoc, hong };
}

// ---------- Hàng đợi và giờ yên lặng ----------
const LECH_VN = 7 * 3600 * 1000;
function phut(hhmm) { const m = /^(\d{2}):(\d{2})$/.exec(hhmm || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }

// Tin tạo lúc `moc` được gửi lúc nào: ngay, hoặc lúc hết giờ yên lặng.
function guiLuc(moc = Date.now()) {
  const cd = db.caiDat();
  const tu = phut(cd.push_yen_tu), den = phut(cd.push_yen_den);
  if (tu === null || den === null || tu === den) return moc;
  const bayGioPhut = phut(bayGio(moc));
  const trongYenLang = tu < den ? (bayGioPhut >= tu && bayGioPhut < den) : (bayGioPhut >= tu || bayGioPhut < den);
  if (!trongYenLang) return moc;
  let ngay = homNay(moc);
  if (bayGioPhut >= den) ngay = congNgay(ngay, 1);
  return Date.parse(`${ngay}T00:00:00Z`) - LECH_VN + den * 60000;
}

function xepHang(userIds, goi, moc = Date.now()) {
  const ds = [...new Set((userIds || []).map(Number).filter(Boolean))];
  if (!ds.length || !webpush) return 0;
  // Chỉ xếp hàng cho người có máy đã bật — đỡ đầy hàng đợi vô ích
  const coMay = new Set(db.all('SELECT DISTINCT user_id FROM push_dangky').map(r => r.user_id));
  const nhan = ds.filter(id => coMay.has(id));
  const luc = guiLuc(moc);
  const than = JSON.stringify(goi);
  db.tx(() => { for (const id of nhan) db.run('INSERT INTO push_hangdoi (user_id, goi, gui_sau) VALUES (?, ?, ?)', [id, than, luc]); });
  if (nhan.length) henXuLy();
  return nhan.length;
}

let dangXuLy = false, xuLyLai = false, henSan = false;
function henXuLy() {
  if (henSan) return;
  henSan = true;
  setImmediate(() => { henSan = false; xuLy().catch(() => {}); });
}

// Gửi các tin đã tới giờ. Một người có nhiều tin dồn lại (sau giờ yên lặng) thì gộp thành một thông báo.
async function xuLy(moc = Date.now()) {
  if (dangXuLy) { xuLyLai = true; return; }
  dangXuLy = true;
  try {
    do {
      xuLyLai = false;
      const rows = db.all('SELECT * FROM push_hangdoi WHERE gui_sau <= ? ORDER BY id LIMIT 1000', [moc]);
      if (!rows.length) break;
      db.tx(() => { for (const r of rows) db.run('DELETE FROM push_hangdoi WHERE id = ?', [r.id]); });
      const theoNguoi = new Map();
      for (const r of rows) {
        let g; try { g = JSON.parse(r.goi); } catch (_) { continue; }
        if (!theoNguoi.has(r.user_id)) theoNguoi.set(r.user_id, []);
        theoNguoi.get(r.user_id).push(g);
      }
      await Promise.all([...theoNguoi].map(([uid, goi]) => guiChoNguoi(uid, goi.length === 1 ? goi[0] : {
        tieuDe: `${tenLop()}: ${goi.length} tin mới`,
        noiDung: goi.map(g => '• ' + cat(g.tieuDe, 70)).join('\n'),
        hash: '#/homnay',
        gop: 'gop-tin',
      }).catch(() => {})));
    } while (xuLyLai);
  } finally { dangXuLy = false; }
}

// ---------- Khi nào báo, báo cho ai ----------
const ngayNgan = (ngay) => { const [, m, d] = String(ngay).split('-'); return `${d}/${m}`; };
const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const thu = (ngay) => THU[new Date(`${ngay}T00:00:00Z`).getUTCDay()];
const LOAI_THI = { kt_thuong_xuyen: 'Kiểm tra thường xuyên', giua_ky: 'Kiểm tra giữa kỳ', cuoi_ky: 'Kiểm tra cuối kỳ', thi_thu: 'Thi thử', khac: 'Kiểm tra' };

function caLop(tru) {
  const bo = new Set(tru.filter(Boolean).map(Number));
  return db.all('SELECT id FROM users WHERE active = 1').map(r => r.id).filter(id => !bo.has(id));
}
function nguoiDuyet(tru) {
  return db.all("SELECT id FROM users WHERE active = 1 AND (vai_tro = 'gvcn' OR (vai_tro = 'bcs' AND kiem_duyet = 1))")
    .map(r => r.id).filter(id => id !== Number(tru));
}

// Một bài vừa chuyển sang "đã đăng" (đăng thẳng, hoặc được duyệt)
function baoBaiMoi(bang, id, nguoiLam) {
  if (!db.run('INSERT OR IGNORE INTO push_dabao (khoa) VALUES (?)', [`dang:${bang}:${id}`]).changes) return;
  const row = db.get(`SELECT * FROM ${bang} WHERE id = ?`, [id]);
  if (!row || row.trang_thai !== 'da_dang') return;
  const tru = [row.nguoi_tao, nguoiLam];
  const mon = row.mon_id ? (db.get('SELECT ten FROM monhoc WHERE id = ?', [row.mon_id]) || {}).ten : '';

  if (bang === 'bangtin') {
    const chiTiet = [row.thoi_gian && `🕒 ${row.thoi_gian}`, row.dia_diem && `📍 ${row.dia_diem}`, row.trang_phuc && `👕 ${row.trang_phuc}`].filter(Boolean).join(' · ');
    xepHang(caLop(tru), {
      tieuDe: `${row.quan_trong ? '❗ ' : '📢 '}${row.tieu_de}`,
      noiDung: cat([chiTiet, row.noi_dung].filter(Boolean).join('\n'), 220),
      hash: `#/bangtin/${row.id}`, gop: `bangtin-${row.id}`,
    });
  } else if (bang === 'baitap') {
    xepHang(caLop(tru), {
      tieuDe: `📚 Bài tập ${mon || row.boi_canh || 'mới'}`,
      noiDung: cat(`${row.han_nop ? `Hạn nộp ${thu(row.han_nop)} ${ngayNgan(row.han_nop)}${row.gio_han ? ' ' + row.gio_han : ''}. ` : ''}${row.noi_dung}`, 220),
      hash: '#/baitap', gop: `baitap-${row.id}`,
    });
  } else if (bang === 'lichthi') {
    xepHang(caLop(tru), {
      tieuDe: `📝 ${LOAI_THI[row.loai] || 'Kiểm tra'}${mon ? ' ' + mon : ''}`,
      noiDung: cat([`${thu(row.ngay)} ${ngayNgan(row.ngay)}`, row.gio, row.phong && `phòng ${row.phong}`].filter(Boolean).join(' · ') + (row.noi_dung ? `\nÔn tập: ${row.noi_dung}` : ''), 220),
      hash: '#/lichthi', gop: `lichthi-${row.id}`,
    });
  } else if (bang === 'ghinhan') {
    // Chỉ gia đình của các em có tên trong lượt này
    const ds = db.all(`SELECT l.user_id, u.vai_tro, h.ten_goi FROM ghinhan_hs gh
        JOIN lienket l ON l.hocsinh_id = gh.hocsinh_id JOIN users u ON u.id = l.user_id JOIN hocsinh h ON h.id = gh.hocsinh_id
        WHERE gh.ghinhan_id = ? AND u.active = 1`, [row.id]);
    const theoNguoi = new Map();
    for (const r of ds) {
      if (tru.map(Number).includes(r.user_id)) continue;
      if (!theoNguoi.has(r.user_id)) theoNguoi.set(r.user_id, { vai_tro: r.vai_tro, ten: [] });
      theoNguoi.get(r.user_id).ten.push(r.ten_goi);
    }
    for (const [uid, x] of theoNguoi) {
      const ai = x.vai_tro === 'hocsinh' ? 'Bạn' : `Em ${x.ten.join(', ')}`;
      const goi = row.loai === 'tuyen_duong'
        ? { tieuDe: `🌟 ${ai} được tuyên dương`, noiDung: cat(row.ly_do + (row.boi_canh ? ` (${row.boi_canh})` : ''), 200) }
        // Phê bình: không đưa lý do lên màn hình khóa
        : { tieuDe: `Ghi nhận nề nếp mới về ${x.vai_tro === 'hocsinh' ? 'bạn' : `em ${x.ten.join(', ')}`}`, noiDung: 'Chạm để xem chi tiết trong app.' };
      xepHang([uid], { ...goi, hash: `#/homnay?ngay=${row.ngay}`, gop: `ghinhan-${row.id}` });
    }
  }
}

const TEN_BANG = { bangtin: 'thông báo', ghinhan: 'ghi nhận nề nếp', baitap: 'bài tập', lichthi: 'lịch kiểm tra' };
function baoChoDuyet(bang, nguoiTao) {
  const n = ['bangtin', 'ghinhan', 'baitap', 'lichthi'].reduce((s, b) => s + db.get(`SELECT COUNT(*) AS n FROM ${b} WHERE trang_thai = 'cho_duyet'`).n, 0);
  if (!n) return;
  const ai = (db.get('SELECT ho_ten FROM users WHERE id = ?', [nguoiTao]) || {}).ho_ten || 'Ban cán sự';
  xepHang(nguoiDuyet(nguoiTao), {
    tieuDe: `🛡️ ${n} bài đang chờ duyệt`,
    noiDung: `Mới nhất: ${TEN_BANG[bang]} của ${ai}.`,
    hash: '#/duyet', gop: 'cho-duyet',
  });
}

// Gọi sau khi lưu một bài. `cu` là bản trước khi lưu (null nếu bài mới).
function sauKhiLuu(bang, id, cu, trangThaiMoi, nguoiLam) {
  setImmediate(() => {
    try {
      if (trangThaiMoi === 'da_dang' && (!cu || cu.trang_thai !== 'da_dang')) baoBaiMoi(bang, id, nguoiLam);
      if (trangThaiMoi === 'cho_duyet') baoChoDuyet(bang, nguoiLam);
    } catch (e) { console.error('[thông báo]', e.message); }
  });
}

// ---------- Nhắc việc buổi tối ----------
// Chạy một lần mỗi ngày, từ giờ nhắc (mặc định 19:30) tới trước giờ yên lặng.
function nhacToi(moc = Date.now()) {
  const cd = db.caiDat();
  if (cd.push_nhac_toi !== '1' || !webpush) return 0;
  const gio = phut(cd.push_gio_nhac), bayGioPhut = phut(bayGio(moc));
  const yen = phut(cd.push_yen_tu);
  const het = yen !== null && yen > gio ? yen : 24 * 60;   // nhắc tới trước giờ yên lặng
  if (gio === null || bayGioPhut < gio || bayGioPhut >= het) return 0;
  const hn = homNay(moc);
  if (!db.run('INSERT OR IGNORE INTO push_dabao (khoa) VALUES (?)', [`nhac:${hn}`]).changes) return 0;
  const mai = congNgay(hn, 1);
  const bt = db.all(`SELECT b.id, COALESCE(m.ten, NULLIF(b.boi_canh, ''), 'Bài tập') AS ten FROM baitap b LEFT JOIN monhoc m ON m.id = b.mon_id
      WHERE b.trang_thai = 'da_dang' AND b.han_nop = ? ORDER BY b.id`, [mai]);
  const lt = db.all(`SELECT l.*, m.ten AS ten_mon FROM lichthi l LEFT JOIN monhoc m ON m.id = l.mon_id
      WHERE l.trang_thai = 'da_dang' AND l.ngay = ? ORDER BY l.gio, l.id`, [mai]);
  if (!bt.length && !lt.length) return 0;
  const xong = new Set(db.all(`SELECT baitap_id || ':' || hocsinh_id AS k FROM baitap_xong WHERE baitap_id IN (${bt.map(b => b.id).join(',') || 0})`).map(r => r.k));
  const lk = db.all('SELECT user_id, hocsinh_id FROM lienket');
  let dem = 0;
  for (const u of db.all("SELECT id FROM users WHERE active = 1 AND vai_tro <> 'gvcn'")) {
    const con = lk.filter(x => x.user_id === u.id).map(x => x.hocsinh_id);
    // Bỏ bài mà mọi con của tài khoản này đã đánh dấu làm xong
    const btU = con.length ? bt.filter(b => con.some(c => !xong.has(`${b.id}:${c}`))) : bt;
    if (!btU.length && !lt.length) continue;
    const dong = [];
    if (btU.length) dong.push(`📚 Hạn nộp: ${[...new Set(btU.map(b => b.ten))].join(', ')}`);
    for (const l of lt) dong.push(`📝 ${LOAI_THI[l.loai] || 'Kiểm tra'}${l.ten_mon ? ' ' + l.ten_mon : ''}${l.gio ? ` (${l.gio})` : ''}`);
    dem += xepHang([u.id], { tieuDe: `🔔 Ngày mai, ${thu(mai)} ${ngayNgan(mai)}`, noiDung: dong.join('\n'), hash: btU.length ? '#/baitap' : '#/lichthi', gop: `nhac-${mai}` }, moc);
  }
  return dem;
}

// ---------- Đồng hồ chạy nền ----------
let dongHo = null;
function batDau() {
  if (dongHo || !webpush) return;
  khoa();
  dongHo = setInterval(() => {
    try { nhacToi(); } catch (e) { console.error('[nhắc tối]', e.message); }
    xuLy().catch(() => {});
    // Dọn dấu "đã báo" quá 120 ngày
    try { db.run("DELETE FROM push_dabao WHERE luc < datetime('now', '-120 day')"); } catch (_) { /* lần sau */ }
  }, 20000);
  dongHo.unref();
}

module.exports = {
  coGoiDay, khoaCongKhai, nhoDiaChiWeb, dangKy, dongBo, huy, huyTheoPhien, soMay,
  guiChoNguoi, xepHang, xuLy, guiLuc, sauKhiLuu, nhacToi, batDau, laDiaChiDayHopLe, _datBoGui,
};
