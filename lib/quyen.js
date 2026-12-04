// Phân quyền: ai được đăng, ai được duyệt, ai được xem gì.
const db = require('./db');

const laGV = (u) => !!u && u.vai_tro === 'gvcn';
const laBanBienTap = (u) => !!u && (u.vai_tro === 'gvcn' || u.vai_tro === 'bcs');
const coTheDuyet = (u) => laGV(u) || (!!u && u.vai_tro === 'bcs' && !!u.kiem_duyet);

// Bài mới của người này ở trạng thái nào
function trangThaiMoi(u) {
  if (coTheDuyet(u)) return 'da_dang';
  return db.caiDat().can_duyet === '1' ? 'cho_duyet' : 'da_dang';
}

// Các học sinh mà tài khoản này được xem thông tin riêng (con mình / chính mình)
function hocSinhCuaToi(u) {
  if (!u) return [];
  return db.all('SELECT hocsinh_id FROM lienket WHERE user_id = ?', [u.id]).map(r => r.hocsinh_id);
}

function duocXemHocSinh(u, hocsinhId) {
  if (laBanBienTap(u)) return true;
  return hocSinhCuaToi(u).includes(Number(hocsinhId));
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function chiGV(req, res, next) {
  if (!laGV(req.user)) return res.status(403).json({ error: 'Chỉ giáo viên chủ nhiệm được làm việc này' });
  next();
}
function chiBanBienTap(req, res, next) {
  if (!laBanBienTap(req.user)) return res.status(403).json({ error: 'Bạn không có quyền đăng tin' });
  next();
}

module.exports = { laGV, laBanBienTap, coTheDuyet, trangThaiMoi, hocSinhCuaToi, duocXemHocSinh, HttpError, chiGV, chiBanBienTap };
