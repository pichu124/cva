// Xóa sạch dữ liệu chạy thử trước khi dùng thật.
//   node scripts/xoa-du-lieu-thu.js            → chỉ liệt kê sẽ xóa gì, chưa xóa
//   node scripts/xoa-du-lieu-thu.js --xoa      → xóa thật
//   thêm --giu-mon-hoc để giữ danh sách môn học
//
// GIỮ LẠI: tài khoản giáo viên chủ nhiệm (tên đăng nhập, mật khẩu, phiên đăng nhập, máy đã bật
// thông báo), phần Cài đặt của lớp, khóa gửi thông báo của máy chủ.
// XÓA: học sinh, mọi tài khoản khác, thông báo, tuyên dương / phê bình, bài tập, lịch thi,
// điểm, nhận xét, hàng đợi thông báo, môn học (trừ khi --giu-mon-hoc).
// Nên chạy scripts/backup.js trước.
const db = require('../lib/db');

const xoaThat = process.argv.includes('--xoa');
const giuMon = process.argv.includes('--giu-mon-hoc');

const gv = db.all("SELECT id, username, ho_ten FROM users WHERE vai_tro = 'gvcn'");
if (!gv.length) { console.log('Không thấy tài khoản giáo viên chủ nhiệm nào — dừng, không xóa gì.'); process.exit(1); }
const giu = gv.map(u => u.id).join(',');

// Thứ tự: bảng con trước, bảng cha sau
const BANG = [
  ['bangtin_daxem', 'lượt đã xem thông báo'],
  ['ghinhan_hs', 'tên học sinh trong tuyên dương / phê bình'],
  ['baitap_xong', 'lượt đánh dấu làm xong bài'],
  ['diem', 'điểm'],
  ['nhanxet', 'nhận xét'],
  ['lienket', 'liên kết tài khoản – học sinh'],
  ['bangtin', 'thông báo'],
  ['ghinhan', 'tuyên dương / phê bình'],
  ['baitap', 'bài tập'],
  ['lichthi', 'lịch kiểm tra'],
  ['hocsinh', 'học sinh'],
  ...(giuMon ? [] : [['monhoc', 'môn học']]),
  ['push_hangdoi', 'thông báo đang chờ gửi'],
  ['push_dabao', 'dấu "đã báo" (để bài mới vẫn được báo)'],
];
const KHAC = [
  ['push_dangky', `máy bật thông báo của tài khoản khác`, `user_id NOT IN (${giu})`],
  ['sessions', 'phiên đăng nhập của tài khoản khác', `user_id NOT IN (${giu})`],
  ['users', 'tài khoản không phải giáo viên chủ nhiệm', `id NOT IN (${giu})`],
];

console.log(`Giữ lại tài khoản: ${gv.map(u => `${u.username} (${u.ho_ten})`).join(', ')}`);
console.log(`Giữ lại: phần Cài đặt của lớp${giuMon ? ', môn học' : ''}.\n`);
for (const [b, ten] of BANG) console.log(`  ${String(db.get(`SELECT COUNT(*) AS n FROM ${b}`).n).padStart(5)}  ${ten}`);
for (const [b, ten, dk] of KHAC) console.log(`  ${String(db.get(`SELECT COUNT(*) AS n FROM ${b} WHERE ${dk}`).n).padStart(5)}  ${ten}`);

if (!xoaThat) {
  console.log('\nChưa xóa gì. Kiểm tra lại rồi chạy thêm --xoa để xóa thật.');
  process.exit(0);
}
db.tx(() => {
  for (const [b] of BANG) db.run(`DELETE FROM ${b}`);
  for (const [b, , dk] of KHAC) db.run(`DELETE FROM ${b} WHERE ${dk}`);
});
db.run('VACUUM');   // dọn hẳn dữ liệu đã xóa khỏi tệp
console.log('\nĐã xóa xong.');
