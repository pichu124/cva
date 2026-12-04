// Bật / tắt thông báo đẩy trên từng máy.
const express = require('express');
const day = require('../lib/day');
const { bam } = require('../lib/auth');
const { HttpError } = require('../lib/quyen');
const { wrap } = require('../lib/kiemtra');

const router = express.Router();
const phienCua = (req) => (req.sessionToken ? bam(req.sessionToken) : '');

router.get('/thongbao/trang-thai', (req, res) => {
  res.json({ ho_tro: day.coGoiDay(), khoa_cong_khai: day.khoaCongKhai(), so_may: day.soMay(req.user.id) });
});

router.post('/thongbao/dang-ky', (req, res) => {
  if (!day.coGoiDay()) throw new HttpError(503, 'Máy chủ chưa cài phần gửi thông báo');
  const kq = day.dangKy(req.user.id, req.body, phienCua(req), req.headers['user-agent']);
  if (!kq.ok) throw new HttpError(400, kq.loi);
  // Nhớ địa chỉ web của app để khai với dịch vụ đẩy (Apple đòi địa chỉ liên hệ thật)
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') day.nhoDiaChiWeb(`https://${req.get('host')}`);
  res.json({ ok: true, so_may: day.soMay(req.user.id) });
});

router.post('/thongbao/dong-bo', (req, res) => {
  res.json(day.dongBo(req.user.id, (req.body || {}).endpoint, phienCua(req)));
});

router.post('/thongbao/huy', (req, res) => {
  day.huy(req.user.id, (req.body || {}).endpoint);
  res.json({ ok: true, so_may: day.soMay(req.user.id) });
});

// Gửi thử ngay tới mọi máy của mình (không chờ giờ yên lặng)
router.post('/thongbao/thu', wrap(async (req, res) => {
  const kq = await day.guiChoNguoi(req.user.id, {
    tieuDe: '✅ Thông báo đã hoạt động',
    noiDung: 'Từ giờ máy này sẽ nhận tin mới của lớp: bảng tin, bài tập, lịch kiểm tra và ghi nhận về con.',
    hash: '#/taikhoan', gop: 'gui-thu',
  });
  res.json(kq);
}));

module.exports = router;
