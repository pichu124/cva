// Trang theo ngày — giống cách cổng thông tin đang làm trên Google Docs:
// mỗi ngày một trang gồm Thông báo, Tuyên dương, Phê bình, Bài tập.
const express = require('express');
const db = require('../lib/db');
const { homNay, congNgay, laNgay, dauTuan } = require('../lib/ngay');
const { laBanBienTap, coTheDuyet, hocSinhCuaToi, HttpError } = require('../lib/quyen');
const { locTrangThai } = require('../lib/noidung');
const bangtin = require('./bangtin');
const ghinhan = require('./ghinhan');
const baitap = require('./baitap');
const lichthi = require('./lichthi');

const router = express.Router();

// Ngày gần nhất trước / sau có nội dung, để lật trang nhanh
function ngayLanCan(u, ngay, huong) {
  const ss = huong < 0 ? '<' : '>';
  const ord = huong < 0 ? 'DESC' : 'ASC';
  const loc = locTrangThai(u);
  const xem = ghinhan.dieuKienXem(u, 'g');
  const r = db.get(`SELECT ngay FROM (
      SELECT ngay FROM bangtin WHERE ${loc} UNION SELECT g.ngay FROM ghinhan g WHERE ${locTrangThai(u, 'g')} AND ${xem.sql} UNION SELECT ngay FROM baitap WHERE ${loc}
    ) WHERE ngay ${ss} ? ORDER BY ngay ${ord} LIMIT 1`, [...xem.params, ngay]);
  return r ? r.ngay : null;
}

router.get('/homnay', (req, res) => {
  const hn = homNay();
  const ngay = req.query.ngay ? String(req.query.ngay) : hn;
  if (!laNgay(ngay)) throw new HttpError(400, 'Ngày không hợp lệ');
  const u = req.user;
  const gn = ghinhan.layDanhSach(u, { where: ['g.ngay = ?'], params: [ngay] });
  const out = {
    ngay,
    hom_nay: hn,
    ngay_truoc: ngayLanCan(u, ngay, -1),
    ngay_sau: ngayLanCan(u, ngay, 1),
    bang_tin: bangtin.danhSach(u, 'b.ngay = ?', [ngay]),
    tuyen_duong: gn.filter(g => g.loai === 'tuyen_duong'),
    phe_binh: gn.filter(g => g.loai === 'phe_binh'),
    bai_tap: baitap.layDanhSach(u, 'b.ngay = ?', [ngay], 'b.id'),
    // Sắp tới (luôn tính từ hôm nay)
    han_nop_sap_toi: baitap.layDanhSach(u, "b.han_nop BETWEEN ? AND ? AND b.ngay <> ?", [hn, congNgay(hn, 7), ngay], 'b.han_nop, b.gio_han', 20),
    lich_thi_sap_toi: lichthi.layDanhSach(u, 'l.ngay BETWEEN ? AND ?', [hn, congNgay(hn, 21)], 'l.ngay', 20),
    ghim: bangtin.danhSach(u, 'b.ghim = 1 AND b.ngay <> ?', [ngay], 5),
  };
  // Phụ huynh / học sinh: tóm tắt tuần này của con
  const con = hocSinhCuaToi(u);
  if (con.length) {
    const tu = dauTuan(hn);
    out.tom_tat_con = con.map(id => {
      const h = db.get('SELECT id, ho_ten, ten_goi FROM hocsinh WHERE id = ?', [id]);
      const dem = (loai) => db.get(`SELECT COUNT(*) AS n FROM ghinhan g JOIN ghinhan_hs x ON x.ghinhan_id = g.id
        WHERE x.hocsinh_id = ? AND g.loai = ? AND g.trang_thai = 'da_dang' AND g.ngay BETWEEN ? AND ?`, [id, loai, tu, hn]).n;
      const chuaXong = db.get(`SELECT COUNT(*) AS n FROM baitap b WHERE b.trang_thai = 'da_dang' AND b.han_nop >= ?
        AND NOT EXISTS (SELECT 1 FROM baitap_xong x WHERE x.baitap_id = b.id AND x.hocsinh_id = ?)`, [hn, id]).n;
      return { ...h, tuyen_duong_tuan: dem('tuyen_duong'), phe_binh_tuan: dem('phe_binh'), bai_chua_xong: chuaXong };
    });
  }
  if (laBanBienTap(u)) {
    out.cho_duyet = ['bangtin', 'ghinhan', 'baitap', 'lichthi']
      .reduce((s, b) => s + db.get(`SELECT COUNT(*) AS n FROM ${b} WHERE trang_thai = 'cho_duyet'`).n, 0);
  }
  res.json(out);
});

// Hàng chờ duyệt
router.get('/duyet', (req, res) => {
  if (!laBanBienTap(req.user)) throw new HttpError(403, 'Không có quyền');
  const u = req.user;
  // Người không có quyền duyệt chỉ thấy bài chờ duyệt của chính mình
  const cua = (a) => `${a}.trang_thai = 'cho_duyet'` + (coTheDuyet(u) ? '' : ` AND ${a}.nguoi_tao = ${Number(u.id)}`);
  res.json({
    bang_tin: bangtin.danhSach(u, cua('b'), [], 100),
    ghi_nhan: ghinhan.layDanhSach(u, { where: [cua('g')] }),
    bai_tap: baitap.layDanhSach(u, cua('b'), []),
    lich_thi: lichthi.layDanhSach(u, cua('l'), []),
  });
});

module.exports = router;
