// Phiên đăng nhập bằng cookie HttpOnly. Bảng sessions chỉ giữ mã băm của token.
const crypto = require('crypto');
const db = require('./db');

// Thời hạn phiên đăng nhập. Mặc định KHÔNG hết hạn: phụ huynh đăng nhập một lần là dùng
// và nhận thông báo mãi, kể cả khi lâu không mở app. Phiên chỉ mất khi đăng xuất, đổi mật khẩu,
// cô cấp lại mật khẩu hoặc khóa tài khoản. SESSION_DAYS=30 (chẳng hạn) để bắt đăng nhập lại
// khi 30 ngày không mở app.
const SESSION_DAYS = Number(process.env.SESSION_DAYS) || 0;
const SESSION_TTL = SESSION_DAYS > 0 ? SESSION_DAYS * 24 * 60 * 60 * 1000 : Infinity;
// Mốc thời gian: phiên tạo / gia hạn trước mốc này là hết hạn (0 = không bao giờ)
const mocHetHan = () => (SESSION_TTL === Infinity ? 0 : Date.now() - SESSION_TTL);
// Trình duyệt giữ cookie tối đa khoảng 400 ngày; mỗi lần mở app cookie được gia hạn lại.
const COOKIE_MAX_AGE = Math.min(SESSION_TTL, 400 * 24 * 60 * 60 * 1000) / 1000;

const bam = (token) => 'sha256$' + crypto.createHash('sha256').update(String(token)).digest('hex');

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) {
      try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch (_) { /* bỏ qua */ }
    }
  }
  return out;
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.run('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)', [bam(token), userId, Date.now()]);
  return token;
}
function destroySession(token) {
  if (token) db.run('DELETE FROM sessions WHERE token = ?', [bam(token)]);
}
function destroyUserSessions(userId, exceptToken) {
  db.run('DELETE FROM sessions WHERE user_id = ? AND token IS NOT ?', [userId, exceptToken ? bam(exceptToken) : null]);
}

if (SESSION_TTL !== Infinity) {
  const timer = setInterval(() => {
    try { db.run('DELETE FROM sessions WHERE created_at < ?', [mocHetHan()]); } catch (_) { /* lần sau */ }
  }, 60 * 60 * 1000);
  timer.unref();
}

function attachUser(req, res, next) {
  const token = parseCookies(req).session;
  if (token) {
    const s = db.get('SELECT * FROM sessions WHERE token = ?', [bam(token)]);
    if (s && s.created_at > mocHetHan()) {
      const u = db.get('SELECT * FROM users WHERE id = ?', [s.user_id]);
      if (u && u.active) {
        req.user = u;
        req.sessionToken = token;
        // Gia hạn trượt: còn mở app thì không bao giờ bị đăng xuất giữa chừng.
        // Mỗi ngày làm mới một lần (created_at = lần gia hạn gần nhất) để cookie trong trình duyệt không hết hạn.
        if (Date.now() - s.created_at > 24 * 60 * 60 * 1000) {
          db.run('UPDATE sessions SET created_at = ? WHERE token = ?', [Date.now(), s.token]);
          res.append('Set-Cookie', sessionCookie(req, token));
        }
      } else destroySession(token);
    } else if (s) destroySession(token);
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Chưa đăng nhập' });
  // Tài khoản được cấp mật khẩu tạm phải đổi trước khi dùng
  if (req.user.phai_doi_mk && !req.path.startsWith('/auth/')) {
    return res.status(403).json({ error: 'Vui lòng đổi mật khẩu trước khi tiếp tục', phaiDoiMatKhau: true });
  }
  next();
}

const isSecure = (req) => req.secure || req.headers['x-forwarded-proto'] === 'https';

function sessionCookie(req, token) {
  const p = [`session=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${COOKIE_MAX_AGE}`];
  if (isSecure(req)) p.push('Secure');
  return p.join('; ');
}
function clearCookie(req) {
  const p = ['session=', 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isSecure(req)) p.push('Secure');
  return p.join('; ');
}

module.exports = {
  attachUser, requireAuth, createSession, destroySession, destroyUserSessions,
  sessionCookie, clearCookie, isSecure, SESSION_TTL, mocHetHan, bam,
};
