// Cổng thông tin lớp học — cô chủ nhiệm thông báo, cung cấp thông tin cho phụ huynh và học sinh.
const path = require('path');
const express = require('express');
const db = require('./lib/db');
const auth = require('./lib/auth');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// Chỉ tin X-Forwarded-For từ proxy chạy cùng máy (Caddy / nginx): mở cổng thẳng ra
// Internet thì không ai giả được IP để né giới hạn đăng nhập sai.
// TRUST_PROXY=1 khi proxy ở máy / container khác; TRUST_PROXY=0 để tắt hẳn.
{
  const tp = process.env.TRUST_PROXY;
  if (tp !== '0') app.set('trust proxy', !tp ? 'loopback' : (/^\d+$/.test(tp) ? Number(tp) : tp));
}
app.disable('x-powered-by');

app.use((req, res, next) => {
  // /healthz được hỏi thẳng trong máy bằng http (sau khi cài / cập nhật) nên không chuyển sang https
  if (process.env.FORCE_HTTPS === '1' && !auth.isSecure(req) && req.path !== '/healthz') {
    return res.redirect(308, `https://${req.headers.host}${req.originalUrl}`);
  }
  // Đã vào bằng https thì dặn trình duyệt lần sau luôn dùng https (180 ngày)
  if (auth.isSecure(req)) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  next();
});

// Kiểm tra máy chủ còn sống (dùng sau khi cài / cập nhật): trả 200 khi đọc được cơ sở dữ liệu
app.get('/healthz', (req, res) => {
  try { db.get('SELECT 1 AS ok'); res.type('text').send('ok'); } catch (_) { res.status(503).type('text').send('db'); }
});

app.use('/api', express.json({ limit: '1mb' }));

// Chống giả mạo yêu cầu từ trang khác (CSRF): mọi yêu cầu thay đổi dữ liệu phải là JSON.
// Trình duyệt không cho trang lạ gửi JSON sang đây mà không qua kiểm tra CORS.
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !req.is('application/json')) {
    return res.status(415).json({ error: 'Yêu cầu phải gửi dạng JSON' });
  }
  next();
});

app.use('/api', auth.attachUser);
app.use('/api/auth', require('./routes/auth'));
app.use('/api', auth.requireAuth);
app.use('/api', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
app.use('/api', require('./routes/lop'));
app.use('/api', require('./routes/homnay'));
app.use('/api', require('./routes/bangtin'));
app.use('/api', require('./routes/ghinhan'));
app.use('/api', require('./routes/baitap'));
app.use('/api', require('./routes/lichthi'));
app.use('/api', require('./routes/ketqua'));
app.use('/api', require('./routes/thongbao'));

app.use('/api', (req, res) => res.status(404).json({ error: 'Không có đường dẫn này' }));

app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders(res, file) {
    // sw.js và index.html luôn lấy bản mới nhất
    if (/(sw\.js|index\.html)$/.test(file)) res.setHeader('Cache-Control', 'no-cache');
  },
}));
app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// Lỗi tập trung một chỗ — người dùng nhận câu tiếng Việt, chi tiết kỹ thuật vào nhật ký
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Dữ liệu gửi lên không hợp lệ' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Dữ liệu quá lớn' });
  // Id tham chiếu không tồn tại (ví dụ môn học đã xóa): báo lỗi dễ hiểu thay vì 500
  if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') return res.status(400).json({ error: 'Môn học / học sinh được chọn không còn tồn tại. Tải lại trang rồi thử lại.' });
  const status = err.status && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(`[loi] ${req.method} ${req.originalUrl}`, err);
  res.status(status).json({ error: status === 500 ? 'Có lỗi xảy ra, vui lòng thử lại' : err.message });
});

if (require.main === module) {
  require('./lib/day').batDau();   // đồng hồ gửi thông báo: hàng đợi + nhắc việc buổi tối
  app.listen(PORT, HOST, () => {
    const n = db.get('SELECT COUNT(*) AS n FROM users').n;
    console.log(`Cổng thông tin lớp đang chạy: http://localhost:${PORT}`);
    console.log(`Dữ liệu: ${db.DB_FILE}`);
    if (!n) console.log('Chưa có tài khoản nào — mở trình duyệt để thiết lập tài khoản giáo viên chủ nhiệm.');
  });
}

module.exports = app;
