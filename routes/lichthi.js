// 5. LỊCH THI VÀ KIỂM TRA
const express = require('express');
const db = require('../lib/db');
const { homNay } = require('../lib/ngay');
const { chiBanBienTap, trangThaiMoi, HttpError } = require('../lib/quyen');
const { lamSach } = require('../lib/kiemtra');
const { locTrangThai, layHoac404, kiemQuyenSua, ganRoutesChung, COT_NGUOI_TAO } = require('../lib/noidung');

const day = require('../lib/day');
const router = express.Router();

const LOAI = ['kt_thuong_xuyen', 'giua_ky', 'cuoi_ky', 'thi_thu', 'khac'];
const TRUONG = {
  ngay: { type: 'date', required: true, label: 'ngày thi' },
  mon_id: { type: 'int' },
  loai: { type: 'enum', values: LOAI, label: 'loại bài' },
  gio: { type: 'text', max: 100 },
  phong: { type: 'text', max: 100 },
  noi_dung: { type: 'longtext', max: 4000 },
  ghi_chu: { type: 'text', max: 500 },
};

function layDanhSach(u, where, params, order = 'l.ngay, l.id', limit = 200) {
  return db.all(`SELECT l.*, m.ten AS ten_mon, ${COT_NGUOI_TAO}
    FROM lichthi l LEFT JOIN monhoc m ON m.id = l.mon_id
    WHERE ${locTrangThai(u, 'l')} AND ${where} ORDER BY ${order} LIMIT ?`, [...params, limit]);
}

router.get('/lichthi', (req, res) => {
  const hn = homNay();
  const { pham_vi } = req.query;
  if (pham_vi === 'da_qua') return res.json(layDanhSach(req.user, 'l.ngay < ?', [hn], 'l.ngay DESC, l.id DESC'));
  if (pham_vi === 'tat_ca') return res.json(layDanhSach(req.user, '1=1', [], 'l.ngay DESC'));
  res.json(layDanhSach(req.user, 'l.ngay >= ?', [hn]));
});

router.post('/lichthi', chiBanBienTap, (req, res) => {
  const v = lamSach(req.body, TRUONG);
  if (!v.mon_id && !v.noi_dung) throw new HttpError(400, 'Chọn môn học hoặc ghi nội dung');
  const r = db.run(`INSERT INTO lichthi (ngay, mon_id, loai, gio, phong, noi_dung, ghi_chu, trang_thai, nguoi_tao)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [v.ngay, v.mon_id, v.loai || 'kt_thuong_xuyen', v.gio, v.phong, v.noi_dung, v.ghi_chu, trangThaiMoi(req.user), req.user.id]);
  day.sauKhiLuu('lichthi', r.lastInsertRowid, null, trangThaiMoi(req.user), req.user.id);
  res.json(layDanhSach(req.user, 'l.id = ?', [r.lastInsertRowid])[0]);
});

router.put('/lichthi/:id', chiBanBienTap, (req, res) => {
  const cu = layHoac404('lichthi', req.params.id);
  kiemQuyenSua(req.user, cu);
  const v = { ...cu, ...lamSach(req.body, TRUONG, { partial: true }) };
  db.run(`UPDATE lichthi SET ngay=?, mon_id=?, loai=?, gio=?, phong=?, noi_dung=?, ghi_chu=?, trang_thai=?, sua_luc=datetime('now') WHERE id=?`,
    [v.ngay, v.mon_id, v.loai, v.gio, v.phong, v.noi_dung, v.ghi_chu, trangThaiMoi(req.user), cu.id]);
  day.sauKhiLuu('lichthi', cu.id, cu, trangThaiMoi(req.user), req.user.id);
  res.json(layDanhSach(req.user, 'l.id = ?', [cu.id])[0]);
});

ganRoutesChung(router, 'lichthi');

module.exports = router;
module.exports.layDanhSach = layDanhSach;
