// 1. BẢNG TIN — thông báo của cô và hoạt động chung của lớp.
const express = require('express');
const db = require('../lib/db');
const { homNay, congNgay } = require('../lib/ngay');
const { chiBanBienTap, trangThaiMoi, laGV, HttpError } = require('../lib/quyen');
const { lamSach } = require('../lib/kiemtra');
const { locTrangThai, layHoac404, kiemQuyenSua, ganRoutesChung, COT_NGUOI_TAO } = require('../lib/noidung');

const day = require('../lib/day');
const router = express.Router();

const TRUONG = {
  ngay: { type: 'date', label: 'ngày' },
  tieu_de: { type: 'text', required: true, max: 200, label: 'tiêu đề' },
  boi_canh: { type: 'text', max: 100 },
  noi_dung: { type: 'longtext', max: 8000 },
  thoi_gian: { type: 'text', max: 200 },
  dia_diem: { type: 'text', max: 200 },
  trang_phuc: { type: 'text', max: 300 },
  luu_y: { type: 'longtext', max: 2000 },
  quan_trong: { type: 'bool' },
  ghim: { type: 'bool' },
};

function danhSach(u, where, params, limit = 50, offset = 0) {
  return db.all(`
    SELECT b.*, ${COT_NGUOI_TAO},
      EXISTS (SELECT 1 FROM bangtin_daxem d WHERE d.bangtin_id = b.id AND d.user_id = ?) AS da_xem,
      (SELECT COUNT(*) FROM bangtin_daxem d JOIN users u ON u.id = d.user_id
        WHERE d.bangtin_id = b.id AND u.vai_tro IN ('phuhuynh','hocsinh')) AS so_da_xem
    FROM bangtin b
    WHERE ${locTrangThai(u, 'b')} AND ${where}
    ORDER BY b.ghim DESC, b.ngay DESC, b.id DESC
    LIMIT ? OFFSET ?`, [u.id, ...params, limit, offset]);
}

router.get('/bangtin', (req, res) => {
  const { ngay, q } = req.query;
  const trang = Math.min(1000, Math.max(0, Math.floor(Number(req.query.trang)) || 0));
  const where = [];
  const params = [];
  if (ngay) { where.push('b.ngay = ?'); params.push(String(ngay)); }
  if (q) {
    where.push("(b.tieu_de LIKE ? OR b.noi_dung LIKE ? OR b.boi_canh LIKE ?)");
    const k = `%${String(q).slice(0, 100)}%`;
    params.push(k, k, k);
  }
  res.json(danhSach(req.user, where.length ? where.join(' AND ') : '1=1', params, 30, trang * 30));
});

router.get('/bangtin/chua-doc', (req, res) => {
  const n = db.get(`SELECT COUNT(*) AS n FROM bangtin b WHERE ${locTrangThai(req.user, 'b')}
    AND NOT EXISTS (SELECT 1 FROM bangtin_daxem d WHERE d.bangtin_id = b.id AND d.user_id = ?)
    AND b.ngay >= ?`, [req.user.id, congNgay(homNay(), -30)]).n;
  res.json({ chua_doc: n });
});

// Đánh dấu đã đọc mọi thông báo đã đăng (phụ huynh đọc lướt trên danh sách, không mở từng bài)
router.post('/bangtin/da-doc-het', (req, res) => {
  const r = db.run(`INSERT OR IGNORE INTO bangtin_daxem (bangtin_id, user_id)
    SELECT b.id, ? FROM bangtin b WHERE b.trang_thai = 'da_dang'`, [req.user.id]);
  res.json({ ok: true, so: r.changes });
});

router.get('/bangtin/:id', (req, res) => {
  const row = danhSach(req.user, 'b.id = ?', [req.params.id], 1)[0];
  if (!row) throw new HttpError(404, 'Không tìm thấy thông báo');
  if (row.trang_thai === 'da_dang') {
    db.run('INSERT OR IGNORE INTO bangtin_daxem (bangtin_id, user_id) VALUES (?, ?)', [row.id, req.user.id]);
  }
  res.json(row);
});

// Ai đã đọc / chưa đọc (cho ban biên tập)
router.get('/bangtin/:id/da-xem', chiBanBienTap, (req, res) => {
  layHoac404('bangtin', req.params.id);
  const ds = db.all(`
    SELECT u.id, u.ho_ten, u.vai_tro, d.luc,
      (SELECT GROUP_CONCAT(h.ten_goi, ', ') FROM lienket l JOIN hocsinh h ON h.id = l.hocsinh_id WHERE l.user_id = u.id) AS hoc_sinh
    FROM users u LEFT JOIN bangtin_daxem d ON d.user_id = u.id AND d.bangtin_id = ?
    WHERE u.active = 1 AND u.vai_tro IN ('phuhuynh','hocsinh')
    ORDER BY d.luc IS NULL, u.vai_tro, hoc_sinh`, [req.params.id]);
  res.json({ da_xem: ds.filter(x => x.luc), chua_xem: ds.filter(x => !x.luc) });
});

router.post('/bangtin', chiBanBienTap, (req, res) => {
  const v = lamSach(req.body, TRUONG);
  if (!laGV(req.user)) v.ghim = 0; // chỉ cô ghim bài lên đầu trang
  const r = db.run(`INSERT INTO bangtin (ngay, tieu_de, boi_canh, noi_dung, thoi_gian, dia_diem, trang_phuc, luu_y, quan_trong, ghim, trang_thai, nguoi_tao)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [v.ngay || homNay(), v.tieu_de, v.boi_canh, v.noi_dung, v.thoi_gian, v.dia_diem, v.trang_phuc, v.luu_y, v.quan_trong, v.ghim, trangThaiMoi(req.user), req.user.id]);
  day.sauKhiLuu('bangtin', r.lastInsertRowid, null, trangThaiMoi(req.user), req.user.id);
  res.json(danhSach(req.user, 'b.id = ?', [r.lastInsertRowid], 1)[0]);
});

router.put('/bangtin/:id', chiBanBienTap, (req, res) => {
  const cu = layHoac404('bangtin', req.params.id);
  kiemQuyenSua(req.user, cu);
  const v = { ...cu, ...lamSach(req.body, TRUONG, { partial: true }) };
  if (!v.ngay) v.ngay = cu.ngay;
  if (!laGV(req.user)) v.ghim = cu.ghim;
  db.run(`UPDATE bangtin SET ngay=?, tieu_de=?, boi_canh=?, noi_dung=?, thoi_gian=?, dia_diem=?, trang_phuc=?, luu_y=?, quan_trong=?, ghim=?, trang_thai=?, sua_luc=datetime('now') WHERE id=?`,
    [v.ngay, v.tieu_de, v.boi_canh, v.noi_dung, v.thoi_gian, v.dia_diem, v.trang_phuc, v.luu_y, v.quan_trong, v.ghim,
      trangThaiMoi(req.user), cu.id]);
  day.sauKhiLuu('bangtin', cu.id, cu, trangThaiMoi(req.user), req.user.id);
  res.json(danhSach(req.user, 'b.id = ?', [cu.id], 1)[0]);
});

ganRoutesChung(router, 'bangtin');

module.exports = router;
module.exports.danhSach = danhSach;
