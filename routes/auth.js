const express = require('express');
const db = require('../lib/db');
const auth = require('../lib/auth');
const password = require('../lib/password');
const { hocSinhCuaToi, coTheDuyet } = require('../lib/quyen');
const { wrap } = require('../lib/kiemtra');

const router = express.Router();

// Chống dò mật khẩu: tối đa 10 lần sai / 15 phút cho mỗi IP + tên đăng nhập.
const lanSai = new Map();
const CUA_SO = 15 * 60 * 1000;
function biKhoa(key) {
  const r = lanSai.get(key);
  if (!r) return false;
  if (Date.now() - r.dau > CUA_SO) { lanSai.delete(key); return false; }
  return r.so >= 10;
}
function ghiSai(key) {
  const r = lanSai.get(key);
  if (!r || Date.now() - r.dau > CUA_SO) lanSai.set(key, { so: 1, dau: Date.now() });
  else r.so++;
}
setInterval(() => {
  for (const [k, r] of lanSai) if (Date.now() - r.dau > CUA_SO) lanSai.delete(k);
}, CUA_SO).unref();

function thongTinToi(u) {
  const hs = hocSinhCuaToi(u);
  const conCuaToi = hs.length
    ? db.all(`SELECT id, stt, ho_ten, ten_goi FROM hocsinh WHERE id IN (${hs.map(() => '?').join(',')}) ORDER BY stt, ho_ten`, hs)
    : [];
  return {
    id: u.id, username: u.username, ho_ten: u.ho_ten, vai_tro: u.vai_tro,
    kiem_duyet: !!u.kiem_duyet, co_the_duyet: coTheDuyet(u), phai_doi_mk: !!u.phai_doi_mk,
    hoc_sinh: conCuaToi,
  };
}

router.get('/trang-thai', (req, res) => {
  const soTk = db.get('SELECT COUNT(*) AS n FROM users').n;
  const cd = db.caiDat();
  // Tên lớp / trường hiện ở màn đăng nhập để phụ huynh biết mình mở đúng trang
  res.json({ canThietLap: soTk === 0, ten_lop: cd.ten_lop || '', truong: cd.truong || '' });
});

// Lần chạy đầu: chưa có tài khoản nào thì cho tạo tài khoản giáo viên chủ nhiệm.
router.post('/thiet-lap', wrap(async (req, res) => {
  if (db.get('SELECT COUNT(*) AS n FROM users').n > 0) return res.status(403).json({ error: 'Đã thiết lập rồi' });
  const { username, mat_khau, ho_ten, ten_lop } = req.body || {};
  const ten = String(username || '').trim();
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(ten)) return res.status(400).json({ error: 'Tên đăng nhập 3–40 ký tự, chỉ chữ không dấu, số, dấu . _ -' });
  const yeu = password.checkStrength(mat_khau);
  if (yeu) return res.status(400).json({ error: yeu });
  const hoTen = String(ho_ten || '').trim();
  if (!hoTen) return res.status(400).json({ error: 'Vui lòng nhập họ tên' });
  const hash = await password.hashAsync(mat_khau);
  const r = db.run("INSERT INTO users (username, password_hash, ho_ten, vai_tro) VALUES (?, ?, ?, 'gvcn')", [ten, hash, hoTen]);
  db.datCaiDat('gvcn', hoTen);
  if (String(ten_lop || '').trim()) db.datCaiDat('ten_lop', String(ten_lop).trim().slice(0, 100));
  const token = auth.createSession(r.lastInsertRowid);
  res.setHeader('Set-Cookie', auth.sessionCookie(req, token));
  res.json(thongTinToi(db.get('SELECT * FROM users WHERE id = ?', [r.lastInsertRowid])));
}));

router.post('/login', wrap(async (req, res) => {
  const username = String((req.body || {}).username || '').trim();
  const matKhau = String((req.body || {}).mat_khau || '');
  const key = `${req.ip}|${username.toLowerCase()}`;
  if (biKhoa(key)) return res.status(429).json({ error: 'Sai quá nhiều lần. Vui lòng thử lại sau 15 phút.' });
  // Tên đăng nhập không phân biệt hoa thường (điện thoại hay tự viết hoa chữ đầu)
  const u = db.get('SELECT * FROM users WHERE username = ? COLLATE NOCASE ORDER BY username = ? DESC LIMIT 1', [username, username]);
  const dungMk = u && await password.verifyAsync(matKhau, u.password_hash);
  if (!dungMk) {
    ghiSai(key);
    return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu. Mật khẩu phân biệt chữ hoa, chữ thường.' });
  }
  // Chỉ nói "bị khóa" khi đã đúng mật khẩu, để không ai dò được tài khoản nào tồn tại
  if (!u.active) return res.status(403).json({ error: 'Tài khoản này đã bị khóa. Vui lòng liên hệ cô chủ nhiệm.' });
  lanSai.delete(key);
  const token = auth.createSession(u.id);
  res.setHeader('Set-Cookie', auth.sessionCookie(req, token));
  res.json(thongTinToi(u));
}));

router.post('/logout', (req, res) => {
  // Máy này thôi nhận thông báo của tài khoản vừa đăng xuất
  if (req.sessionToken) require('../lib/day').huyTheoPhien(auth.bam(req.sessionToken));
  auth.destroySession(req.sessionToken);
  res.setHeader('Set-Cookie', auth.clearCookie(req));
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Chưa đăng nhập' });
  res.json(thongTinToi(req.user));
});

router.post('/doi-mat-khau', wrap(async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Chưa đăng nhập' });
  const { mat_khau_cu, mat_khau_moi } = req.body || {};
  if (!await password.verifyAsync(String(mat_khau_cu || ''), req.user.password_hash)) {
    return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng' });
  }
  const yeu = password.checkStrength(mat_khau_moi);
  if (yeu) return res.status(400).json({ error: yeu });
  if (mat_khau_moi === mat_khau_cu) return res.status(400).json({ error: 'Mật khẩu mới phải khác mật khẩu cũ' });
  db.run('UPDATE users SET password_hash = ?, phai_doi_mk = 0 WHERE id = ?', [await password.hashAsync(mat_khau_moi), req.user.id]);
  auth.destroyUserSessions(req.user.id, req.sessionToken);
  res.json(thongTinToi(db.get('SELECT * FROM users WHERE id = ?', [req.user.id])));
}));

module.exports = router;
