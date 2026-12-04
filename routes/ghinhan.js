// 2 + 3. TUYÊN DƯƠNG và PHÊ BÌNH / KỶ LUẬT.
//
// Quyền riêng tư: mặc định phụ huynh chỉ thấy phê bình của CON MÌNH, và trong một
// lượt phê bình nhiều bạn thì tên các bạn khác được ẩn đi. Tuyên dương mặc định
// cả lớp cùng thấy. GVCN đổi hai điều này trong Quản lý → Cài đặt.
const express = require('express');
const db = require('../lib/db');
const { homNay } = require('../lib/ngay');
const { laBanBienTap, chiBanBienTap, trangThaiMoi, hocSinhCuaToi, HttpError } = require('../lib/quyen');
const { lamSach } = require('../lib/kiemtra');
const { locTrangThai, layHoac404, kiemQuyenSua, ganRoutesChung, COT_NGUOI_TAO } = require('../lib/noidung');

const day = require('../lib/day');
const router = express.Router();

const MUC_DO = ['', 'nhac_nho', 'phe_binh', 'so_dau_bai', 'ky_luat'];
const TRUONG = {
  loai: { type: 'enum', required: true, values: ['tuyen_duong', 'phe_binh'], label: 'loại' },
  ngay: { type: 'date', label: 'ngày' },
  ly_do: { type: 'text', required: true, max: 300, label: 'lý do' },
  boi_canh: { type: 'text', max: 200 },
  nguoi_ghi: { type: 'text', max: 100 },
  muc_do: { type: 'enum', values: MUC_DO },
  ghi_chu: { type: 'text', max: 500 },
};

function congKhai(loai) {
  const cd = db.caiDat();
  return loai === 'tuyen_duong' ? cd.tuyen_duong_cong_khai === '1' : cd.phe_binh_cong_khai === '1';
}

// Điều kiện SQL "người này được thấy lượt ghi nhận g": lọc NGAY TRONG CÂU TRUY VẤN,
// trước LIMIT, để lượt của cả lớp không đẩy mất lịch sử của con mình, và để
// nút lật ngày không để lộ ngày có phê bình riêng của bạn khác.
function dieuKienXem(u, a = 'g') {
  if (laBanBienTap(u)) return { sql: '1=1', params: [] };
  const cd = db.caiDat();
  const con = hocSinhCuaToi(u);
  const phan = [];
  if (cd.tuyen_duong_cong_khai === '1') phan.push(`${a}.loai = 'tuyen_duong'`);
  if (cd.phe_binh_cong_khai === '1') phan.push(`${a}.loai = 'phe_binh'`);
  if (con.length) phan.push(`EXISTS (SELECT 1 FROM ghinhan_hs x WHERE x.ghinhan_id = ${a}.id AND x.hocsinh_id IN (${con.map(() => '?').join(',')}))`);
  return { sql: phan.length ? `(${phan.join(' OR ')})` : '0', params: con };
}

// Lấy danh sách và áp quy tắc riêng tư cho người xem
function layDanhSach(u, { where = [], params = [], limit = 200 } = {}) {
  const xem = dieuKienXem(u, 'g');
  const w = [locTrangThai(u, 'g'), xem.sql, ...where];
  const rows = db.all(`SELECT g.*, ${COT_NGUOI_TAO} FROM ghinhan g WHERE ${w.join(' AND ')}
    ORDER BY g.ngay DESC, g.id DESC LIMIT ?`, [...xem.params, ...params, limit]);
  if (!rows.length) return rows;
  const hs = db.all(`SELECT gh.ghinhan_id, h.id, h.ten_goi, h.stt FROM ghinhan_hs gh JOIN hocsinh h ON h.id = gh.hocsinh_id
    WHERE gh.ghinhan_id IN (${rows.map(() => '?').join(',')}) ORDER BY h.stt, h.ten_goi`, rows.map(r => r.id));
  const nhom = new Map();
  for (const h of hs) {
    if (!nhom.has(h.ghinhan_id)) nhom.set(h.ghinhan_id, []);
    nhom.get(h.ghinhan_id).push({ id: h.id, ten_goi: h.ten_goi });
  }
  const noiBo = laBanBienTap(u);
  const cuaToi = noiBo ? [] : hocSinhCuaToi(u);
  const out = [];
  for (const r of rows) {
    const ds = nhom.get(r.id) || [];
    if (noiBo) { out.push({ ...r, hoc_sinh: ds, so_ban_khac: 0 }); continue; }
    // Ghi chú là ghi chú nội bộ của cô / ban cán sự: không gửi cho phụ huynh, học sinh
    if (congKhai(r.loai)) {
      out.push({ ...r, ghi_chu: '', hoc_sinh: ds, so_ban_khac: 0 });
      continue;
    }
    const cuaMinh = ds.filter(h => cuaToi.includes(h.id));
    if (!cuaMinh.length) continue;
    out.push({ ...r, ghi_chu: '', hoc_sinh: cuaMinh, so_ban_khac: ds.length - cuaMinh.length });
  }
  return out;
}

router.get('/ghinhan', (req, res) => {
  const { loai, ngay, tu, den, hocsinh } = req.query;
  const where = [];
  const params = [];
  if (loai) { where.push('g.loai = ?'); params.push(String(loai)); }
  if (ngay) { where.push('g.ngay = ?'); params.push(String(ngay)); }
  if (tu) { where.push('g.ngay >= ?'); params.push(String(tu)); }
  if (den) { where.push('g.ngay <= ?'); params.push(String(den)); }
  if (hocsinh) {
    if (!laBanBienTap(req.user) && !hocSinhCuaToi(req.user).includes(Number(hocsinh))) throw new HttpError(403, 'Không có quyền');
    where.push('EXISTS (SELECT 1 FROM ghinhan_hs x WHERE x.ghinhan_id = g.id AND x.hocsinh_id = ?)');
    params.push(Number(hocsinh));
  }
  res.json(layDanhSach(req.user, { where, params }));
});

// Thống kê theo học sinh trong một khoảng ngày (cho GVCN và ban cán sự)
router.get('/ghinhan/thong-ke', chiBanBienTap, (req, res) => {
  const tu = String(req.query.tu || '0000-01-01');
  const den = String(req.query.den || '9999-12-31');
  const ds = db.all(`
    SELECT h.id, h.stt, h.ho_ten, h.ten_goi,
      SUM(CASE WHEN g.loai = 'tuyen_duong' THEN 1 ELSE 0 END) AS tuyen_duong,
      SUM(CASE WHEN g.loai = 'phe_binh' THEN 1 ELSE 0 END) AS phe_binh,
      SUM(CASE WHEN g.loai = 'phe_binh' AND g.muc_do IN ('so_dau_bai','ky_luat') THEN 1 ELSE 0 END) AS nghiem_trong
    FROM hocsinh h
    LEFT JOIN ghinhan_hs gh ON gh.hocsinh_id = h.id
    LEFT JOIN ghinhan g ON g.id = gh.ghinhan_id AND g.trang_thai = 'da_dang' AND g.ngay BETWEEN ? AND ?
    WHERE h.active = 1
    GROUP BY h.id ORDER BY h.stt, h.ho_ten`, [tu, den]);
  res.json(ds);
});

// Gợi ý lý do / bối cảnh / người ghi đã dùng nhiều nhất, để ghi nhanh trên điện thoại
router.get('/ghinhan/goi-y', chiBanBienTap, (req, res) => {
  const top = (cot, loai) => db.all(`SELECT ${cot} AS v, COUNT(*) AS n FROM ghinhan WHERE ${cot} <> '' ${loai ? 'AND loai = ?' : ''}
    GROUP BY ${cot} ORDER BY n DESC, MAX(id) DESC LIMIT 12`, loai ? [loai] : []).map(r => r.v);
  res.json({
    ly_do_tuyen_duong: top('ly_do', 'tuyen_duong'),
    ly_do_phe_binh: top('ly_do', 'phe_binh'),
    boi_canh: top('boi_canh'),
    nguoi_ghi: top('nguoi_ghi'),
  });
});

function datHocSinh(id, ds) {
  const ids = [...new Set((Array.isArray(ds) ? ds : []).map(Number).filter(Number.isInteger))];
  if (!ids.length) throw new HttpError(400, 'Vui lòng chọn ít nhất một học sinh');
  const coThat = db.all(`SELECT id FROM hocsinh WHERE id IN (${ids.map(() => '?').join(',')})`, ids).map(r => r.id);
  if (coThat.length !== ids.length) throw new HttpError(400, 'Có học sinh không tồn tại');
  db.run('DELETE FROM ghinhan_hs WHERE ghinhan_id = ?', [id]);
  for (const hid of ids) db.run('INSERT INTO ghinhan_hs (ghinhan_id, hocsinh_id) VALUES (?, ?)', [id, hid]);
}

router.post('/ghinhan', chiBanBienTap, (req, res) => {
  const v = lamSach(req.body, TRUONG);
  const id = db.tx(() => {
    const r = db.run(`INSERT INTO ghinhan (loai, ngay, ly_do, boi_canh, nguoi_ghi, muc_do, ghi_chu, trang_thai, nguoi_tao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [v.loai, v.ngay || homNay(), v.ly_do, v.boi_canh, v.nguoi_ghi, v.loai === 'phe_binh' ? v.muc_do : '', v.ghi_chu, trangThaiMoi(req.user), req.user.id]);
    datHocSinh(r.lastInsertRowid, req.body.hoc_sinh);
    return r.lastInsertRowid;
  });
  day.sauKhiLuu('ghinhan', id, null, trangThaiMoi(req.user), req.user.id);
  res.json(layDanhSach(req.user, { where: ['g.id = ?'], params: [id] })[0]);
});

router.put('/ghinhan/:id', chiBanBienTap, (req, res) => {
  const cu = layHoac404('ghinhan', req.params.id);
  kiemQuyenSua(req.user, cu);
  const v = { ...cu, ...lamSach(req.body, TRUONG, { partial: true }) };
  if (!v.ngay) v.ngay = cu.ngay;
  db.tx(() => {
    db.run(`UPDATE ghinhan SET loai=?, ngay=?, ly_do=?, boi_canh=?, nguoi_ghi=?, muc_do=?, ghi_chu=?, trang_thai=?, sua_luc=datetime('now') WHERE id=?`,
      [v.loai, v.ngay, v.ly_do, v.boi_canh, v.nguoi_ghi, v.loai === 'phe_binh' ? v.muc_do : '', v.ghi_chu, trangThaiMoi(req.user), cu.id]);
    if (req.body.hoc_sinh !== undefined) datHocSinh(cu.id, req.body.hoc_sinh);
  });
  day.sauKhiLuu('ghinhan', cu.id, cu, trangThaiMoi(req.user), req.user.id);
  res.json(layDanhSach(req.user, { where: ['g.id = ?'], params: [cu.id] })[0]);
});

ganRoutesChung(router, 'ghinhan');

module.exports = router;
module.exports.layDanhSach = layDanhSach;
module.exports.dieuKienXem = dieuKienXem;
