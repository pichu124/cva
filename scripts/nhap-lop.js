// Nhập cả lớp một lần từ tệp văn bản (mỗi dòng một em, các cột cách nhau bằng dấu Tab hoặc |):
//   STT | Họ tên học sinh | Tên gọi (để trống = tự đặt) | Họ tên bố | Họ tên mẹ
// Tạo học sinh trong danh sách lớp, tài khoản cho em, cho bố, cho mẹ (bỏ qua nếu để trống tên),
// gắn cả ba với em. Mọi tài khoản dùng chung một mật khẩu ban đầu, lần đầu đăng nhập phải đổi.
// Tên đăng nhập: tên của em (không dấu) + STT hai chữ số, ví dụ an01; bố an01.bo; mẹ an01.me.
//
//   node scripts/nhap-lop.js lop.txt --mat-khau <mật khẩu>          → xem trước, chưa ghi gì
//   node scripts/nhap-lop.js lop.txt --mat-khau <mật khẩu> --ghi    → ghi thật
//
// Chạy lại không tạo trùng: em đã có trong lớp (cùng họ tên) và tên đăng nhập đã có thì bỏ qua.
// Tệp dữ liệu có tên thật của học sinh: KHÔNG đưa vào kho mã nguồn, xóa sau khi nhập.
const fs = require('fs');
const db = require('../lib/db');
const password = require('../lib/password');

const args = process.argv.slice(2);
const tep = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--mat-khau');
const mk = args.includes('--mat-khau') ? args[args.indexOf('--mat-khau') + 1] : '';
const ghi = args.includes('--ghi');
if (!tep || !mk) { console.log('Cách dùng: node scripts/nhap-lop.js <tệp> --mat-khau <mật khẩu> [--ghi]'); process.exit(1); }
const yeu = password.checkStrength(mk);
if (yeu) { console.log(yeu); process.exit(1); }

const khongDau = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .toLowerCase().replace(/[^a-z0-9]/g, '');
// "NGUYỄN BẢO KHÁNH AN" → "Nguyễn Bảo Khánh An"
const chuanTen = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase()
  .split(' ').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

const dong = fs.readFileSync(tep, 'utf8').split(/\r?\n/).filter(l => l.trim()).map((l, i) => {
  const c = l.split(/\t|\|/);
  const stt = Number(c[0]);
  const hoTen = chuanTen(c[1]);
  if (!Number.isInteger(stt) || stt < 1 || !hoTen) throw new Error(`Dòng ${i + 1} không đọc được: ${l}`);
  return { stt, ho_ten: hoTen, ten_goi: (c[2] || '').trim() || hoTen.split(' ').pop(), bo: chuanTen(c[3]), me: chuanTen(c[4]) };
});
const dem = {};
for (const d of dong) dem[d.ten_goi] = (dem[d.ten_goi] || 0) + 1;
const trungTen = Object.keys(dem).filter(t => dem[t] > 1);
if (trungTen.length) console.log(`Lưu ý: tên gọi trùng nhau (${trungTen.join(', ')}) — nên ghi tên gọi riêng ở cột 3.\n`);

const coHs = (hoTen) => db.get('SELECT id FROM hocsinh WHERE active = 1 AND ho_ten = ? COLLATE NOCASE', [hoTen]);
const coTk = (u) => db.get('SELECT 1 FROM users WHERE username = ? COLLATE NOCASE', [u]);

const viec = dong.map(d => {
  const goc = khongDau(d.ho_ten.split(' ').pop()) + String(d.stt).padStart(2, '0');
  const tk = [
    { username: goc, ho_ten: d.ho_ten, vai_tro: 'hocsinh' },
    d.bo && { username: `${goc}.bo`, ho_ten: `${d.bo} (bố)`, vai_tro: 'phuhuynh' },
    d.me && { username: `${goc}.me`, ho_ten: `${d.me} (mẹ)`, vai_tro: 'phuhuynh' },
  ].filter(Boolean).map(t => ({ ...t, bo_qua: !!coTk(t.username) }));
  return { ...d, da_co: !!coHs(d.ho_ten), tk };
});

console.log('STT  Học sinh (tên gọi)                         Tài khoản');
for (const v of viec) {
  console.log(`${String(v.stt).padStart(3)}  ${(v.ho_ten + ' (' + v.ten_goi + ')').padEnd(42)} ${v.tk.map(t => t.username + (t.bo_qua ? ' [đã có, bỏ qua]' : '')).join(', ')}${v.da_co ? '   [em đã có trong lớp]' : ''}`);
}
const soTk = viec.reduce((s, v) => s + v.tk.filter(t => !t.bo_qua).length, 0);
console.log(`\n${viec.filter(v => !v.da_co).length} học sinh mới, ${soTk} tài khoản mới. Mật khẩu ban đầu: ${mk}`);

if (!ghi) { console.log('Chưa ghi gì. Kiểm tra lại rồi chạy thêm --ghi.'); process.exit(0); }

const hash = password.hash(mk);   // cùng một mật khẩu: băm một lần
db.tx(() => {
  for (const v of viec) {
    const hs = coHs(v.ho_ten);
    const hsId = hs ? hs.id
      : Number(db.run('INSERT INTO hocsinh (stt, ho_ten, ten_goi) VALUES (?, ?, ?)', [v.stt, v.ho_ten, v.ten_goi]).lastInsertRowid);
    for (const t of v.tk.filter(x => !x.bo_qua)) {
      const uid = db.run('INSERT INTO users (username, password_hash, ho_ten, vai_tro, kiem_duyet, phai_doi_mk) VALUES (?, ?, ?, ?, 0, 1)',
        [t.username, hash, t.ho_ten, t.vai_tro]).lastInsertRowid;
      db.run('INSERT OR IGNORE INTO lienket (user_id, hocsinh_id) VALUES (?, ?)', [uid, hsId]);
    }
  }
});
console.log('Đã ghi xong.');
