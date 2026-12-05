// Kiểm thử thông báo đẩy: ai nhận, ai không, giờ yên lặng, nhắc tối, quyền riêng tư.
// Không gửi ra Internet: hàm gửi thật được thay bằng hàm ghi lại.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lop-push-'));
process.env.DATA_DIR = dir;
execFileSync(process.execPath, ['data/seed.js'], { env: { ...process.env, DATA_DIR: dir } });
const app = require('../server.js');
const db = require('../lib/db');
const day = require('../lib/day');

// Hộp thư giả: endpoint → danh sách gói đã nhận
const hop = new Map();
let traLoi = () => Promise.resolve({ statusCode: 201 });
day._datBoGui((sub, than) => {
  if (!hop.has(sub.endpoint)) hop.set(sub.endpoint, []);
  hop.get(sub.endpoint).push(JSON.parse(than));
  return traLoi(sub);
});
const nhan = (ten) => hop.get(`https://fcm.googleapis.com/fcm/send/${ten}`) || [];

let server, base;
before(async () => {
  await new Promise(r => { server = app.listen(0, '127.0.0.1', r); });
  base = `http://127.0.0.1:${server.address().port}`;
  db.datCaiDat('push_yen_tu', '');   // tắt giờ yên lặng để kết quả không phụ thuộc giờ chạy kiểm thử
  db.datCaiDat('push_yen_den', '');
  await chuanBi();
});
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });
beforeEach(() => { hop.clear(); traLoi = () => Promise.resolve({ statusCode: 201 }); });

async function dangNhap(username, mk = 'Demo1234') {
  const r = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, mat_khau: mk }) });
  assert.equal(r.status, 200, `đăng nhập ${username}`);
  const cookie = r.headers.get('set-cookie').split(';')[0];
  const goi = async (method, url, body) => {
    const res = await fetch(`${base}${url}`, { method, headers: { cookie, 'Content-Type': 'application/json' }, body: body !== undefined ? JSON.stringify(body) : undefined });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { cookie, get: (u) => goi('GET', u), post: (u, b = {}) => goi('POST', u, b), put: (u, b = {}) => goi('PUT', u, b) };
}
const sub = (ten) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${ten}`, keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } });
async function batThongBao(tk, ten) {
  const r = await tk.post('/api/thongbao/dang-ky', sub(ten));
  assert.equal(r.status, 200, JSON.stringify(r.data));
}
// Chờ các việc chạy nền (setImmediate) rồi gửi hết hàng đợi
async function doi() {
  await new Promise(r => setTimeout(r, 30));
  await day.xuLy();
}
const idHs = (ten) => db.get('SELECT id FROM hocsinh WHERE ho_ten = ?', [ten]).id;

let gv, ph, ph2, hs, pt, kd;
async function chuanBi() {
  [gv, ph, ph2, hs, pt, kd] = await Promise.all(['cochunhiem', 'phuhuynh', 'phuhuynh2', 'hocsinh', 'phutrach', 'kiemduyet'].map(u => dangNhap(u)));
  await batThongBao(gv, 'gv');
  await batThongBao(ph, 'ph');
  await batThongBao(ph2, 'ph2');
  await batThongBao(hs, 'hs');
  await batThongBao(pt, 'pt');
  await batThongBao(kd, 'kd');
}

test('chỉ nhận đăng ký từ dịch vụ đẩy thật của trình duyệt', async () => {
  const st = await ph.get('/api/thongbao/trang-thai');
  assert.equal(st.data.ho_tro, true);
  assert.ok(st.data.khoa_cong_khai.length > 60);
  for (const endpoint of ['http://127.0.0.1:3000/api', 'https://169.254.169.254/latest', 'https://evil.example.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x']) {
    const r = await ph.post('/api/thongbao/dang-ky', { ...sub('x'), endpoint });
    assert.equal(r.status, 400, endpoint);
  }
  assert.equal((await ph.post('/api/thongbao/dang-ky', { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } })).status, 200);
  await ph.post('/api/thongbao/huy', { endpoint: 'https://web.push.apple.com/abc' });
});

test('cô đăng bảng tin: cả lớp nhận, người đăng không nhận', async () => {
  const r = await gv.post('/api/bangtin', { tieu_de: 'Họp phụ huynh cuối kỳ', noi_dung: 'Kính mời phụ huynh', thoi_gian: '8h00 Chủ nhật' });
  assert.equal(r.status, 200);
  await doi();
  for (const ai of ['ph', 'ph2', 'hs', 'pt', 'kd']) {
    assert.equal(nhan(ai).length, 1, ai);
    assert.match(nhan(ai)[0].tieuDe, /Họp phụ huynh cuối kỳ/);
    assert.equal(nhan(ai)[0].hash, `#/bangtin/${r.data.id}`);
  }
  assert.equal(nhan('gv').length, 0);
});

test('bài chờ duyệt: phụ huynh không nhận, người duyệt nhận; duyệt xong chỉ gia đình em được khen nhận', async () => {
  const r = await pt.post('/api/ghinhan', { loai: 'tuyen_duong', ly_do: 'Giải nhất Olympic Tin', hoc_sinh: [idHs('Lý Minh Nhật')] });
  assert.equal(r.data.trang_thai, 'cho_duyet');
  await doi();
  assert.equal(nhan('ph').length, 0);
  assert.equal(nhan('hs').length, 0);
  assert.equal(nhan('pt').length, 0, 'người đăng không tự nhận');
  assert.match(nhan('gv')[0].tieuDe, /chờ duyệt/);
  assert.match(nhan('kd')[0].tieuDe, /chờ duyệt/);
  hop.clear();

  assert.equal((await kd.post(`/api/ghinhan/${r.data.id}/duyet`)).status, 200);
  await doi();
  assert.equal(nhan('ph').length, 1);
  assert.match(nhan('ph')[0].tieuDe, /Em .*Nhật.* được tuyên dương/);
  assert.match(nhan('ph')[0].noiDung, /Olympic Tin/);
  assert.match(nhan('hs')[0].tieuDe, /^🌟 Bạn được tuyên dương/);
  for (const ai of ['ph2', 'gv', 'kd', 'pt']) assert.equal(nhan(ai).length, 0, ai);

  // Ban cán sự sửa lại → chờ duyệt → duyệt lại: không báo lần hai
  hop.clear();
  await pt.put(`/api/ghinhan/${r.data.id}`, { ly_do: 'Giải nhất Olympic Tin học cấp thành phố' });
  await kd.post(`/api/ghinhan/${r.data.id}/duyet`);
  await doi();
  assert.equal(nhan('ph').length, 0);
});

test('phê bình: chỉ gia đình em đó nhận, không lộ lý do trên màn hình khóa', async () => {
  await gv.post('/api/ghinhan', { loai: 'phe_binh', ly_do: 'Dùng điện thoại trong giờ', muc_do: 'nhac_nho', hoc_sinh: [idHs('Mai Kim Ngân')] });
  await doi();
  assert.equal(nhan('ph2').length, 1);
  assert.doesNotMatch(JSON.stringify(nhan('ph2')[0]), /điện thoại/);
  assert.match(nhan('ph2')[0].tieuDe, /Ngân/);
  for (const ai of ['ph', 'hs', 'pt', 'kd']) assert.equal(nhan(ai).length, 0, ai);
});

test('dịch vụ đẩy báo máy đã gỡ (410) thì xóa đăng ký', async () => {
  await batThongBao(ph2, 'ph2-cu');
  traLoi = (s) => (s.endpoint.endsWith('ph2-cu') ? Promise.reject(Object.assign(new Error('Gone'), { statusCode: 410 })) : Promise.resolve({}));
  await day.guiChoNguoi(db.get("SELECT id FROM users WHERE username = 'phuhuynh2'").id, { tieuDe: 'x' });
  assert.equal(db.get("SELECT COUNT(*) AS n FROM push_dangky WHERE endpoint LIKE '%ph2-cu'").n, 0);
  assert.equal(nhan('ph2').length, 1, 'máy còn lại vẫn nhận');
});

test('gửi thử chỉ tới máy của chính mình', async () => {
  const r = await ph.post('/api/thongbao/thu');
  assert.equal(r.data.gui_duoc, 1);
  assert.equal(nhan('ph').length, 1);
  assert.equal(nhan('hs').length, 0);
});

test('nhắc tối: bài nộp ngày mai và bài kiểm tra; bỏ bài con đã làm xong; mỗi ngày một lần', async () => {
  const { homNay, congNgay } = require('../lib/ngay');
  // 19:45 giờ Việt Nam của một ngày đã qua giờ đó — chạy test lúc nửa đêm thì lấy hôm qua,
  // nếu không tin xếp hàng lúc 19:45 hôm nay còn ở tương lai, chưa được gửi.
  let ngay = homNay();
  if (Date.parse(`${ngay}T12:45:00Z`) > Date.now()) ngay = congNgay(ngay, -1);
  const moc = Date.parse(`${ngay}T12:45:00Z`);
  const mai = congNgay(homNay(moc), 1);
  db.run("DELETE FROM push_dabao WHERE khoa LIKE 'nhac:%'");
  db.run("UPDATE baitap SET han_nop = '' WHERE han_nop = ?", [mai]);
  db.run('DELETE FROM lichthi WHERE ngay = ?', [mai]);
  const mon = db.get('SELECT id, ten FROM monhoc ORDER BY id LIMIT 1');
  const bt = await gv.post('/api/baitap', { mon_id: mon.id, noi_dung: 'Làm bài 1–5 trang 40', han_nop: mai });
  await gv.post('/api/lichthi', { ngay: mai, mon_id: mon.id, loai: 'giua_ky', gio: 'Tiết 2' });
  await ph.post(`/api/baitap/${bt.data.id}/xong`, { hocsinh_id: idHs('Lý Minh Nhật'), xong: true });
  await doi();
  hop.clear();

  assert.equal(day.nhacToi(Date.parse(`${ngay}T10:00:00Z`)), 0, '17:00 chưa tới giờ nhắc');
  assert.ok(day.nhacToi(moc) > 0);
  assert.equal(day.nhacToi(moc), 0, 'không nhắc lần hai');
  await doi();
  const p1 = nhan('ph')[0];
  assert.match(p1.noiDung, /Kiểm tra giữa kỳ/);
  assert.doesNotMatch(p1.noiDung, /Hạn nộp/, 'con đã làm xong thì không nhắc bài đó');
  assert.match(nhan('ph2')[0].noiDung, new RegExp(`Hạn nộp: ${mon.ten}`));
  assert.equal(nhan('gv').length, 0);
});

test('giờ yên lặng: tin đăng lúc khuya được giữ tới 6:00 sáng', () => {
  db.datCaiDat('push_yen_tu', '22:00');
  db.datCaiDat('push_yen_den', '06:00');
  try {
    const vn = (ngay, gio) => Date.parse(`${ngay}T${gio}:00+07:00`);
    assert.equal(day.guiLuc(vn('2026-12-04', '12:00')), vn('2026-12-04', '12:00'));
    assert.equal(day.guiLuc(vn('2026-12-04', '23:10')), vn('2026-12-05', '06:00'));
    assert.equal(day.guiLuc(vn('2026-12-31', '22:00')), vn('2027-01-01', '06:00'));
    assert.equal(day.guiLuc(vn('2026-12-05', '03:00')), vn('2026-12-05', '06:00'));
    assert.equal(day.guiLuc(vn('2026-12-05', '06:00')), vn('2026-12-05', '06:00'));
  } finally {
    db.datCaiDat('push_yen_tu', '');
    db.datCaiDat('push_yen_den', '');
  }
});

test('nhiều tin dồn lại trong hàng đợi được gộp thành một thông báo', async () => {
  const uid = db.get("SELECT id FROM users WHERE username = 'phuhuynh'").id;
  for (const t of ['Tin A', 'Tin B', 'Tin C']) db.run('INSERT INTO push_hangdoi (user_id, goi, gui_sau) VALUES (?, ?, ?)', [uid, JSON.stringify({ tieuDe: t }), Date.now() - 1000]);
  await day.xuLy();
  assert.equal(nhan('ph').length, 1);
  assert.match(nhan('ph')[0].tieuDe, /3 tin mới/);
  assert.match(nhan('ph')[0].noiDung, /Tin A[\s\S]*Tin C/);
});

test('phiên đăng nhập mất (đổi / cấp lại mật khẩu) thì máy chỉ nhận một lời nhắc chung, không nhận nội dung', async () => {
  const hs2 = await dangNhap('hocsinh');
  await batThongBao(hs2, 'hs-may2');
  db.run("DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE username = 'hocsinh')");
  await gv.post('/api/bangtin', { tieu_de: 'Lịch nghỉ Tết', noi_dung: 'Chi tiết' });
  await gv.post('/api/bangtin', { tieu_de: 'Thu quỹ lớp', noi_dung: 'Chi tiết' });
  await doi();
  const tin = nhan('hs-may2');
  assert.equal(tin.length, 1);
  assert.match(tin[0].noiDung, /đăng nhập lại/);
  assert.doesNotMatch(JSON.stringify(tin), /Tết|quỹ/);
  // Đăng nhập lại và mở app → nối lại phiên → nhận tiếp bình thường
  const hs3 = await dangNhap('hocsinh');
  assert.equal((await hs3.post('/api/thongbao/dong-bo', { endpoint: sub('hs-may2').endpoint })).data.con_dang_ky, true);
  hop.clear();
  await gv.post('/api/bangtin', { tieu_de: 'Lịch học bù', noi_dung: '' });
  await doi();
  assert.match(nhan('hs-may2')[0].tieuDe, /Lịch học bù/);
});

test('đăng xuất thì máy thôi nhận; người khác không nối được máy của mình', async () => {
  const ph2b = await dangNhap('phuhuynh2');
  await batThongBao(ph2b, 'ph2-maymuon');
  assert.equal((await ph.post('/api/thongbao/dong-bo', { endpoint: sub('ph2-maymuon').endpoint })).data.con_dang_ky, false);
  await ph2b.post('/api/auth/logout');
  assert.equal(db.get("SELECT COUNT(*) AS n FROM push_dangky WHERE endpoint LIKE '%ph2-maymuon'").n, 0);
});

test('tài khoản bị khóa không nhận thông báo', async () => {
  const id = db.get("SELECT id FROM users WHERE username = 'phuhuynh2'").id;
  await gv.put(`/api/taikhoan/${id}`, { active: false });
  await gv.post('/api/bangtin', { tieu_de: 'Tin sau khi khóa', noi_dung: '' });
  await doi();
  assert.equal(nhan('ph2').length, 0);
  await gv.put(`/api/taikhoan/${id}`, { active: true });
});
