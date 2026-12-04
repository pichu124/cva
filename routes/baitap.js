// 4. NHẮC VÀ GIAO BÀI
const express = require('express');
const db = require('../lib/db');
const { homNay } = require('../lib/ngay');
const { laBanBienTap, chiBanBienTap, trangThaiMoi, hocSinhCuaToi, HttpError } = require('../lib/quyen');
const { lamSach } = require('../lib/kiemtra');
const { locTrangThai, layHoac404, kiemQuyenSua, ganRoutesChung, COT_NGUOI_TAO } = require('../lib/noidung');

const day = require('../lib/day');
const router = express.Router();

const TRUONG = {
  ngay: { type: 'date', label: 'ngày giao' },
  mon_id: { type: 'int' },
  boi_canh: { type: 'text', max: 100 },
  noi_dung: { type: 'longtext', required: true, max: 4000, label: 'nội dung' },
  han_nop: { type: 'date', label: 'hạn nộp' },
  gio_han: { type: 'time', label: 'giờ hạn' },
  ghi_chu: { type: 'text', max: 500 },
};

function layDanhSach(u, where, params, order = 'b.ngay DESC, b.id DESC', limit = 200) {
  const rows = db.all(`
    SELECT b.*, m.ten AS ten_mon, ${COT_NGUOI_TAO},
      (SELECT COUNT(*) FROM baitap_xong x WHERE x.baitap_id = b.id) AS so_xong
    FROM baitap b LEFT JOIN monhoc m ON m.id = b.mon_id
    WHERE ${locTrangThai(u, 'b')} AND ${where}
    ORDER BY ${order} LIMIT ?`, [...params, limit]);
  // Phụ huynh / học sinh: đánh dấu con mình đã làm xong chưa
  const con = hocSinhCuaToi(u);
  if (rows.length && con.length) {
    const xong = db.all(`SELECT baitap_id, hocsinh_id FROM baitap_xong WHERE hocsinh_id IN (${con.map(() => '?').join(',')})
      AND baitap_id IN (${rows.map(() => '?').join(',')})`, [...con, ...rows.map(r => r.id)]);
    for (const r of rows) r.xong_cua_toi = xong.filter(x => x.baitap_id === r.id).map(x => x.hocsinh_id);
  }
  return rows;
}

router.get('/baitap', (req, res) => {
  const { pham_vi, ngay, mon } = req.query;
  const hn = homNay();
  const where = [];
  const params = [];
  let order = 'b.ngay DESC, b.id DESC';
  if (ngay) { where.push('b.ngay = ?'); params.push(String(ngay)); }
  if (mon) { where.push('b.mon_id = ?'); params.push(Number(mon)); }
  if (pham_vi === 'sap_toi') {
    // Còn hạn, hoặc không ghi hạn nhưng mới giao trong 7 ngày
    where.push("((b.han_nop <> '' AND b.han_nop >= ?) OR (b.han_nop = '' AND b.ngay >= date(?, '-7 day')))");
    params.push(hn, hn);
    order = "CASE WHEN b.han_nop = '' THEN 1 ELSE 0 END, b.han_nop, b.gio_han, b.ngay DESC";
  } else if (pham_vi === 'da_qua') {
    where.push("((b.han_nop <> '' AND b.han_nop < ?) OR (b.han_nop = '' AND b.ngay < date(?, '-7 day')))");
    params.push(hn, hn);
  }
  res.json(layDanhSach(req.user, where.length ? where.join(' AND ') : '1=1', params, order));
});

router.post('/baitap', chiBanBienTap, (req, res) => {
  const v = lamSach(req.body, TRUONG);
  if (!v.mon_id && !v.boi_canh) throw new HttpError(400, 'Chọn môn học hoặc ghi bối cảnh (ví dụ: Sinh hoạt)');
  const r = db.run(`INSERT INTO baitap (ngay, mon_id, boi_canh, noi_dung, han_nop, gio_han, ghi_chu, trang_thai, nguoi_tao)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [v.ngay || homNay(), v.mon_id, v.boi_canh, v.noi_dung, v.han_nop, v.gio_han, v.ghi_chu, trangThaiMoi(req.user), req.user.id]);
  day.sauKhiLuu('baitap', r.lastInsertRowid, null, trangThaiMoi(req.user), req.user.id);
  res.json(layDanhSach(req.user, 'b.id = ?', [r.lastInsertRowid])[0]);
});

router.put('/baitap/:id', chiBanBienTap, (req, res) => {
  const cu = layHoac404('baitap', req.params.id);
  kiemQuyenSua(req.user, cu);
  const v = { ...cu, ...lamSach(req.body, TRUONG, { partial: true }) };
  if (!v.ngay) v.ngay = cu.ngay;
  db.run(`UPDATE baitap SET ngay=?, mon_id=?, boi_canh=?, noi_dung=?, han_nop=?, gio_han=?, ghi_chu=?, trang_thai=?, sua_luc=datetime('now') WHERE id=?`,
    [v.ngay, v.mon_id, v.boi_canh, v.noi_dung, v.han_nop, v.gio_han, v.ghi_chu, trangThaiMoi(req.user), cu.id]);
  day.sauKhiLuu('baitap', cu.id, cu, trangThaiMoi(req.user), req.user.id);
  res.json(layDanhSach(req.user, 'b.id = ?', [cu.id])[0]);
});

// Phụ huynh / học sinh đánh dấu "con đã làm xong"
router.post('/baitap/:id/xong', (req, res) => {
  const bt = layHoac404('baitap', req.params.id);
  if (bt.trang_thai !== 'da_dang') throw new HttpError(400, 'Bài chưa được đăng');
  const hid = Number((req.body || {}).hocsinh_id);
  if (!hocSinhCuaToi(req.user).includes(hid)) throw new HttpError(403, 'Chỉ đánh dấu được cho con mình');
  if (req.body.xong) db.run('INSERT OR IGNORE INTO baitap_xong (baitap_id, hocsinh_id, user_id) VALUES (?, ?, ?)', [bt.id, hid, req.user.id]);
  else db.run('DELETE FROM baitap_xong WHERE baitap_id = ? AND hocsinh_id = ?', [bt.id, hid]);
  res.json({ ok: true });
});

// Ai đã làm xong (ban biên tập)
router.get('/baitap/:id/tien-do', (req, res) => {
  if (!laBanBienTap(req.user)) throw new HttpError(403, 'Không có quyền');
  layHoac404('baitap', req.params.id);
  res.json(db.all(`SELECT h.id, h.stt, h.ten_goi, x.luc FROM hocsinh h
    LEFT JOIN baitap_xong x ON x.hocsinh_id = h.id AND x.baitap_id = ?
    WHERE h.active = 1 ORDER BY x.luc IS NULL, h.stt`, [req.params.id]));
});

ganRoutesChung(router, 'baitap');

module.exports = router;
module.exports.layDanhSach = layDanhSach;
