// Tạo (hoặc đặt lại mật khẩu) tài khoản giáo viên chủ nhiệm từ dòng lệnh.
//   npm run tao-gvcn -- <tên đăng nhập> "<Họ tên>"
// Mật khẩu tạm được in ra màn hình; lần đầu đăng nhập phải đổi.
const crypto = require('crypto');
const db = require('../lib/db');
const password = require('../lib/password');

const [username, hoTen] = process.argv.slice(2);
if (!username || !/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
  console.log('Cách dùng: npm run tao-gvcn -- <tên đăng nhập> "<Họ tên>"');
  process.exit(1);
}
const mk = 'Gv' + crypto.randomBytes(5).toString('hex');
const cu = db.get('SELECT * FROM users WHERE username = ?', [username]);
if (cu) {
  db.run("UPDATE users SET password_hash = ?, phai_doi_mk = 1, active = 1, vai_tro = 'gvcn' WHERE id = ?", [password.hash(mk), cu.id]);
  db.run('DELETE FROM sessions WHERE user_id = ?', [cu.id]);
  console.log(`Đã đặt lại mật khẩu cho ${username}.`);
} else {
  db.run("INSERT INTO users (username, password_hash, ho_ten, vai_tro, phai_doi_mk) VALUES (?, ?, ?, 'gvcn', 1)", [username, password.hash(mk), hoTen || username]);
  console.log(`Đã tạo tài khoản giáo viên chủ nhiệm ${username}.`);
}
console.log(`Mật khẩu tạm: ${mk}`);
