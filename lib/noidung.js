// Phần chung của 4 loại nội dung: bảng tin, ghi nhận, bài tập, lịch thi.
const db = require('./db');
const { laBanBienTap, coTheDuyet, laGV, HttpError } = require('./quyen');
const day = require('./day');

const BANG = new Set(['bangtin', 'ghinhan', 'baitap', 'lichthi']);

// Phụ huynh / học sinh chỉ thấy bài đã đăng
function locTrangThai(u, alias = '') {
  const a = alias ? `${alias}.` : '';
  return laBanBienTap(u) ? '1=1' : `${a}trang_thai = 'da_dang'`;
}

function layHoac404(bang, id) {
  if (!BANG.has(bang)) throw new Error('bảng không hợp lệ');
  const row = db.get(`SELECT * FROM ${bang} WHERE id = ?`, [id]);
  if (!row) throw new HttpError(404, 'Không tìm thấy nội dung');
  return row;
}

// Ai được sửa / xóa:
// - GVCN: mọi bài.
// - Bạn kiểm duyệt: bài của mình và bài của ban cán sự khác (để sửa trước khi duyệt),
//   KHÔNG đụng được bài cô chủ nhiệm đăng (bài vẫn đứng tên cô).
// - Ban cán sự khác: bài của mình.
function kiemQuyenSua(u, row) {
  if (laGV(u)) return;
  if (laBanBienTap(u) && row.nguoi_tao === u.id) return;
  if (coTheDuyet(u)) {
    const tg = db.get('SELECT vai_tro FROM users WHERE id = ?', [row.nguoi_tao]);
    if (!tg || tg.vai_tro !== 'gvcn') return;
    throw new HttpError(403, 'Bài của cô chủ nhiệm chỉ cô sửa / xóa được');
  }
  throw new HttpError(403, 'Bạn chỉ sửa được bài do mình đăng');
}

function ganRoutesChung(router, bang) {
  router.post(`/${bang}/:id/duyet`, (req, res) => {
    if (!coTheDuyet(req.user)) throw new HttpError(403, 'Bạn không có quyền duyệt');
    const cu = layHoac404(bang, req.params.id);
    db.run(`UPDATE ${bang} SET trang_thai = 'da_dang', nguoi_duyet = ? WHERE id = ?`, [req.user.id, req.params.id]);
    day.sauKhiLuu(bang, cu.id, cu, 'da_dang', req.user.id);
    res.json({ ok: true });
  });
  router.delete(`/${bang}/:id`, (req, res) => {
    const row = layHoac404(bang, req.params.id);
    kiemQuyenSua(req.user, row);
    db.run(`DELETE FROM ${bang} WHERE id = ?`, [row.id]);
    res.json({ ok: true });
  });
}

// Tên người đăng để hiện "Đỗ Khánh Linh đăng lúc..."
const COT_NGUOI_TAO = '(SELECT ho_ten FROM users WHERE id = nguoi_tao) AS ten_nguoi_tao, (SELECT vai_tro FROM users WHERE id = nguoi_tao) AS vai_tro_nguoi_tao';

module.exports = { locTrangThai, layHoac404, kiemQuyenSua, ganRoutesChung, COT_NGUOI_TAO };
