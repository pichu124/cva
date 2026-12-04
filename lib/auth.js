// Phiên đăng nhập bằng cookie HttpOnly. Bảng sessions chỉ giữ mã băm của token.
const crypto = require('crypto');
const db = require('./db');

const SESSION_TTL = 1000 * 60 * 60 * 24 * 30; // 30 ngày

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

const timer = setInterval(() => {
  try { db.run('DELETE FROM sessions WHERE created_at < ?', [Date.now() - SESSION_TTL]); } catch (_) { /* lần sau */ }
}, 60 * 60 * 1000);
timer.unref();

function attachUser(req, res, next) {
  const token = parseCookies(req).session;
  if (token) {
    const s = db.get('SELECT * FROM sessions WHERE token = ?', [bam(token)]);
    if (s && Date.now() - s.created_at < SESSION_TTL) {
      const u = db.get('SELECT * FROM users WHERE id = ?', [s.user_id]);
      if (u && u.active) {
        req.user = u;
        req.sessionToken = token;
        // Gia hạn trượt: còn mở app thì không bao giờ bị đăng xuất giữa chừng.
        // Mỗi ngày làm mới một lần (created_at = lần gia hạn gần nhất), 30 ngày không mở mới phải đăng nhập lại.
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
  const p = [`session=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${SESSION_TTL / 1000}`];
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
  sessionCookie, clearCookie, isSecure, SESSION_TTL, bam,
};
