// Kiểm thử API: phân quyền, quyền riêng tư, luồng duyệt, tính điểm.
// Chạy: npm test   (mỗi lần chạy dùng một cơ sở dữ liệu tạm, có sẵn dữ liệu mẫu)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lop-test-'));
process.env.DATA_DIR = dir;
execFileSync(process.execPath, ['data/seed.js'], { env: { ...process.env, DATA_DIR: dir } });
const app = require('../server.js');
const { tinhTB } = require('../routes/ketqua.js');

let server;
let base;
before(async () => {
  await new Promise(r => { server = app.listen(0, '127.0.0.1', r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

async function dangNhap(username, mk = 'Demo1234') {
  const r = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, mat_khau: mk }) });
  assert.equal(r.status, 200, `đăng nhập ${username}`);
  const cookie = r.headers.get('set-cookie').split(';')[0];
  const goi = async (method, url, body) => {
    const res = await fetch(`${base}${url}`, {
      method, headers: { cookie, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    return { status: res.status, data };
  };
  return { cookie, get: (u) => goi('GET', u), post: (u, b = {}) => goi('POST', u, b), put: (u, b = {}) => goi('PUT', u, b), del: (u) => goi('DELETE', u, {}), me: (await r.json()) };
}

test('/healthz trả 200 không cần đăng nhập', async () => {
  const r = await fetch(base + '/healthz');
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'ok');
  // Bật FORCE_HTTPS: trang khác chuyển sang https, /healthz vẫn trả lời qua http trong máy
  process.env.FORCE_HTTPS = '1';
  try {
    assert.equal((await fetch(base + '/healthz', { redirect: 'manual' })).status, 200);
    assert.equal((await fetch(base + '/', { redirect: 'manual' })).status, 308);
    const qua = await fetch(base + '/healthz', { headers: { 'X-Forwarded-Proto': 'https' } });
    assert.match(qua.headers.get('strict-transport-security') || '', /max-age=\d+/);
  } finally { delete process.env.FORCE_HTTPS; }
});

test('chưa đăng nhập thì không đọc được dữ liệu', async () => {
  for (const u of ['/api/homnay', '/api/bangtin', '/api/ghinhan', '/api/ketqua/hocsinh/1', '/api/lop']) {
    assert.equal((await fetch(base + u)).status, 401, u);
  }
});

test('sai mật khẩu bị từ chối, đăng nhập đúng nhận cookie HttpOnly', async () => {
  const r = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'phuhuynh', mat_khau: 'sai' }) });
  assert.equal(r.status, 401);
  const r2 = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'phuhuynh', mat_khau: 'Demo1234' }) });
  assert.match(r2.headers.get('set-cookie'), /HttpOnly/);
});

test('yêu cầu thay đổi dữ liệu không phải JSON bị chặn (chống CSRF)', async () => {
  const gv = await dangNhap('cochunhiem');
  const r = await fetch(`${base}/api/bangtin`, { method: 'POST', headers: { cookie: gv.cookie, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'tieu_de=x' });
  assert.equal(r.status, 415);
});

test('phụ huynh không đăng được tin, không xem được bài chờ duyệt', async () => {
  const ph = await dangNhap('phuhuynh');
  assert.equal((await ph.post('/api/bangtin', { tieu_de: 'x' })).status, 403);
  assert.equal((await ph.post('/api/ghinhan', { loai: 'tuyen_duong', ly_do: 'x', hoc_sinh: [1] })).status, 403);
  const ds = (await ph.get('/api/bangtin')).data;
  assert.ok(ds.length > 0);
  assert.ok(ds.every(b => b.trang_thai === 'da_dang'), 'không lộ bài chờ duyệt');
  assert.equal((await ph.get('/api/duyet')).status, 403);
  assert.equal((await ph.get('/api/hocsinh')).status, 403);
});

test('phê bình: phụ huynh chỉ thấy lượt có con mình, tên bạn khác bị ẩn', async () => {
  const ph = await dangNhap('phuhuynh');
  const con = ph.me.hoc_sinh[0].id;
  const pb = (await ph.get('/api/ghinhan?loai=phe_binh')).data;
  assert.ok(pb.length > 0);
  for (const g of pb) {
    assert.deepEqual(g.hoc_sinh.map(h => h.id), [con], 'chỉ còn tên con mình');
  }
  assert.ok(pb.some(g => g.so_ban_khac > 0), 'có báo số bạn khác bị ẩn');
  // Tuyên dương mặc định công khai
  const td = (await ph.get('/api/ghinhan?loai=tuyen_duong')).data;
  assert.ok(td.some(g => !g.hoc_sinh.some(h => h.id === con)));
  // Không lọc theo học sinh khác được
  assert.equal((await ph.get(`/api/ghinhan?hocsinh=${con + 1}`)).status, 403);
});

test('GVCN bật "phê bình công khai" thì phụ huynh thấy đủ', async () => {
  const gv = await dangNhap('cochunhiem');
  const ph = await dangNhap('phuhuynh');
  assert.equal((await gv.put('/api/lop/cai-dat', { phe_binh_cong_khai: '1' })).status, 200);
  const pb = (await ph.get('/api/ghinhan?loai=phe_binh')).data;
  assert.ok(pb.some(g => g.hoc_sinh.length > 1));
  await gv.put('/api/lop/cai-dat', { phe_binh_cong_khai: '0' });
  assert.equal((await ph.put('/api/lop/cai-dat', { phe_binh_cong_khai: '1' })).status, 403);
});

test('kết quả học tập: chỉ GVCN và đúng phụ huynh / học sinh xem được', async () => {
  const gv = await dangNhap('cochunhiem');
  const ph = await dangNhap('phuhuynh');
  const bcs = await dangNhap('phutrach');
  const hs = await dangNhap('hocsinh');
  const con = ph.me.hoc_sinh[0].id;
  const banKhac = (await gv.get('/api/hocsinh')).data.find(h => h.id !== con).id;
  assert.equal((await ph.get(`/api/ketqua/hocsinh/${con}`)).status, 200);
  assert.equal((await hs.get(`/api/ketqua/hocsinh/${con}`)).status, 200);
  assert.equal((await ph.get(`/api/ketqua/hocsinh/${banKhac}`)).status, 403);
  assert.equal((await bcs.get(`/api/ketqua/hocsinh/${con}`)).status, 403, 'ban cán sự không xem điểm bạn khác');
  assert.equal((await gv.get(`/api/ketqua/hocsinh/${banKhac}`)).status, 200);
  assert.equal((await bcs.get('/api/ketqua/bang?mon=1&hk=1')).status, 403);
  assert.equal((await ph.put('/api/ketqua/bang', { mon: 1, hk: 1, diem: [] })).status, 403);
});

test('nhập điểm và tính ĐTB môn theo Thông tư 22', async () => {
  assert.equal(tinhTB([8, 9, 10], 7, 8), Math.round((27 + 14 + 24) / 8 * 10) / 10);
  assert.equal(tinhTB([8], null, 8), null, 'thiếu giữa kỳ thì chưa có ĐTB');
  const gv = await dangNhap('cochunhiem');
  const ph = await dangNhap('phuhuynh');
  const con = ph.me.hoc_sinh[0].id;
  const mon = (await gv.get('/api/monhoc')).data.find(m => m.kieu === 'diem');
  const r = await gv.put('/api/ketqua/bang', { mon: mon.id, hk: 2, diem: [
    { hocsinh_id: con, loai: 'tx', cot: 1, gia_tri: '8' }, { hocsinh_id: con, loai: 'tx', cot: 2, gia_tri: '9,5' },
    { hocsinh_id: con, loai: 'gk', cot: 1, gia_tri: '7.5' }, { hocsinh_id: con, loai: 'ck', cot: 1, gia_tri: '9' },
  ] });
  assert.equal(r.status, 200);
  const kq = (await ph.get(`/api/ketqua/hocsinh/${con}`)).data.mon.find(m => m.id === mon.id);
  assert.deepEqual(kq.hk[2].tx, [8, 9.5]);
  assert.equal(kq.hk[2].tb, Math.round((8 + 9.5 + 15 + 27) / 7 * 10) / 10);
  // điểm sai bị từ chối, xóa ô thì mất điểm
  assert.equal((await gv.put('/api/ketqua/bang', { mon: mon.id, hk: 2, diem: [{ hocsinh_id: con, loai: 'ck', cot: 1, gia_tri: '11' }] })).status, 400);
  await gv.put('/api/ketqua/bang', { mon: mon.id, hk: 2, diem: [{ hocsinh_id: con, loai: 'ck', cot: 1, gia_tri: '' }] });
  const kq2 = (await ph.get(`/api/ketqua/hocsinh/${con}`)).data.mon.find(m => m.id === mon.id);
  assert.equal(kq2.hk[2].ck, null);
  assert.equal(kq2.hk[2].tb, null);
});

test('luồng duyệt: bài của ban cán sự chờ duyệt, người kiểm duyệt duyệt xong phụ huynh mới thấy', async () => {
  const bcs = await dangNhap('phutrach');
  const kd = await dangNhap('kiemduyet');
  const ph = await dangNhap('phuhuynh');
  const con = ph.me.hoc_sinh[0].id;
  const r = await bcs.post('/api/ghinhan', { loai: 'tuyen_duong', ly_do: 'Bài kiểm thử duyệt', hoc_sinh: [con] });
  assert.equal(r.status, 200);
  assert.equal(r.data.trang_thai, 'cho_duyet');
  const thay = async () => (await ph.get('/api/ghinhan?loai=tuyen_duong')).data.some(g => g.id === r.data.id);
  assert.equal(await thay(), false);
  assert.equal((await bcs.post(`/api/ghinhan/${r.data.id}/duyet`)).status, 403, 'không tự duyệt bài mình');
  assert.equal((await kd.post(`/api/ghinhan/${r.data.id}/duyet`)).status, 200);
  assert.equal(await thay(), true);
});

test('ban cán sự chỉ sửa / xóa được bài của mình', async () => {
  const bcs = await dangNhap('phutrach');
  const gv = await dangNhap('cochunhiem');
  const bai = (await gv.post('/api/bangtin', { tieu_de: 'Tin của cô' })).data;
  assert.equal(bai.trang_thai, 'da_dang');
  assert.equal((await bcs.put(`/api/bangtin/${bai.id}`, { tieu_de: 'sửa trộm' })).status, 403);
  assert.equal((await bcs.del(`/api/bangtin/${bai.id}`)).status, 403);
  const cua = (await bcs.post('/api/bangtin', { tieu_de: 'Tin của bạn' })).data;
  assert.equal((await bcs.put(`/api/bangtin/${cua.id}`, { tieu_de: 'Đã sửa' })).status, 200);
  assert.equal((await bcs.del(`/api/bangtin/${cua.id}`)).status, 200);
});

test('đánh dấu bài tập xong: chỉ cho con mình', async () => {
  const ph = await dangNhap('phuhuynh');
  const con = ph.me.hoc_sinh[0].id;
  const bt = (await ph.get('/api/baitap?pham_vi=sap_toi')).data[0];
  assert.equal((await ph.post(`/api/baitap/${bt.id}/xong`, { hocsinh_id: con, xong: true })).status, 200);
  assert.ok((await ph.get('/api/baitap?pham_vi=sap_toi')).data.find(b => b.id === bt.id).xong_cua_toi.includes(con));
  assert.equal((await ph.post(`/api/baitap/${bt.id}/xong`, { hocsinh_id: con + 1, xong: true })).status, 403);
});

test('thông báo: mở xem thì ghi nhận đã đọc', async () => {
  const ph = await dangNhap('phuhuynh2');
  const gv = await dangNhap('cochunhiem');
  const truoc = (await ph.get('/api/bangtin/chua-doc')).data.chua_doc;
  const b = (await ph.get('/api/bangtin')).data.find(x => !x.da_xem);
  await ph.get(`/api/bangtin/${b.id}`);
  assert.equal((await ph.get('/api/bangtin/chua-doc')).data.chua_doc, truoc - 1);
  const dx = (await gv.get(`/api/bangtin/${b.id}/da-xem`)).data;
  assert.ok(dx.da_xem.some(x => x.id === ph.me.id));
});

test('tạo tài khoản hàng loạt: mật khẩu tạm, bắt đổi mật khẩu lần đầu', async () => {
  const gv = await dangNhap('cochunhiem');
  const r = await gv.post('/api/taikhoan/hang-loat', { vai_tro: 'phuhuynh' });
  assert.equal(r.status, 200);
  assert.ok(r.data.tai_khoan.length >= 25);
  const t = r.data.tai_khoan[0];
  const moi = await dangNhap(t.username, t.mat_khau_tam);
  assert.equal(moi.me.phai_doi_mk, true);
  const bi = await moi.get('/api/homnay');
  assert.equal(bi.status, 403);
  assert.equal(bi.data.phaiDoiMatKhau, true);
  assert.equal((await moi.post('/api/auth/doi-mat-khau', { mat_khau_cu: t.mat_khau_tam, mat_khau_moi: 'MatKhauMoi9' })).status, 200);
  assert.equal((await moi.get('/api/homnay')).status, 200);
  // chạy lại không tạo trùng
  assert.equal((await gv.post('/api/taikhoan/hang-loat', { vai_tro: 'phuhuynh' })).data.tai_khoan.length, 0);
});

test('thiết lập lần đầu bị khóa khi đã có tài khoản', async () => {
  const r = await fetch(`${base}/api/auth/thiet-lap`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'hack', mat_khau: 'Abcdefg1', ho_ten: 'x' }) });
  assert.equal(r.status, 403);
});

test('trang Hôm nay trả đủ các mục', async () => {
  const ph = await dangNhap('phuhuynh');
  const d = (await ph.get('/api/homnay')).data;
  for (const k of ['bang_tin', 'tuyen_duong', 'phe_binh', 'bai_tap', 'han_nop_sap_toi', 'lich_thi_sap_toi', 'tom_tat_con']) assert.ok(Array.isArray(d[k]), k);
  assert.equal((await ph.get('/api/homnay?ngay=2026-13-40')).status, 400);
});

test('tài khoản phụ huynh thứ hai: mỗi gia đình một tài khoản, anh chị em dùng chung, không tạo trùng', async () => {
  const gv = await dangNhap('cochunhiem');
  await gv.post('/api/hocsinh', { danh_sach: 'Vương Gia An\nVương Gia Bảo\nTạ Thu Cúc\nLâm Đức Duy' });
  const ds = (await gv.get('/api/hocsinh')).data;
  const id = (ten) => ds.find(h => h.ho_ten === ten).id;
  // Hai anh em An – Bảo dùng chung một tài khoản phụ huynh; Cúc có một tài khoản; Duy chưa có
  assert.equal((await gv.post('/api/taikhoan', { ho_ten: 'Mẹ An Bảo', vai_tro: 'phuhuynh', hoc_sinh: [id('Vương Gia An'), id('Vương Gia Bảo')] })).status, 200);
  assert.equal((await gv.post('/api/taikhoan', { ho_ten: 'Bố Cúc', vai_tro: 'phuhuynh', hoc_sinh: [id('Tạ Thu Cúc')] })).status, 200);

  const r = await gv.post('/api/taikhoan/thu-hai');
  assert.equal(r.status, 200);
  const anBao = r.data.tai_khoan.filter(t => /Vương Gia/.test(t.hoc_sinh));
  assert.equal(anBao.length, 1, 'hai anh em chỉ có một tài khoản thứ hai');
  assert.match(anBao[0].hoc_sinh, /Vương Gia An, Vương Gia Bảo/);
  assert.equal(r.data.tai_khoan.filter(t => /Tạ Thu Cúc/.test(t.hoc_sinh)).length, 1);
  assert.equal(r.data.tai_khoan.filter(t => /Lâm Đức Duy/.test(t.hoc_sinh)).length, 0, 'em chưa có tài khoản nào thì không tạo');
  assert.ok(r.data.chua_co_tai_khoan_nao >= 1);

  // Tài khoản thứ hai gắn đúng cả hai em, đăng nhập được, buộc đổi mật khẩu
  const tk2 = await dangNhap(anBao[0].username, anBao[0].mat_khau_tam);
  assert.equal(tk2.me.phai_doi_mk, true);
  assert.deepEqual(tk2.me.hoc_sinh.map(h => h.id).sort(), [id('Vương Gia An'), id('Vương Gia Bảo')].sort());

  // Chạy lại: các gia đình đã đủ hai tài khoản thì không tạo thêm
  const lai = await gv.post('/api/taikhoan/thu-hai');
  assert.equal(lai.data.tai_khoan.filter(t => /Vương Gia|Tạ Thu Cúc/.test(t.hoc_sinh)).length, 0);
  // Phụ huynh không gọi được
  assert.equal((await (await dangNhap('phuhuynh')).post('/api/taikhoan/thu-hai')).status, 403);
});

test('bạn kiểm duyệt sửa được bài ban cán sự, không đụng được bài của cô', async () => {
  const gv = await dangNhap('cochunhiem');
  const kd = await dangNhap('kiemduyet');
  const bcs = await dangNhap('phutrach');
  const cuaCo = (await gv.post('/api/bangtin', { tieu_de: 'Họp phụ huynh' })).data;
  assert.equal((await kd.put(`/api/bangtin/${cuaCo.id}`, { tieu_de: 'HỦY họp' })).status, 403);
  assert.equal((await kd.del(`/api/bangtin/${cuaCo.id}`)).status, 403);
  const hs = (await gv.get('/api/hocsinh')).data;
  const pb = (await gv.post('/api/ghinhan', { loai: 'phe_binh', ly_do: 'x', hoc_sinh: [hs[0].id] })).data;
  assert.equal((await kd.put(`/api/ghinhan/${pb.id}`, { hoc_sinh: [hs[1].id] })).status, 403, 'không đổi tên em trong phê bình của cô');
  const cuaBan = (await bcs.post('/api/bangtin', { tieu_de: 'Tin của bạn phụ trách' })).data;
  assert.equal(cuaBan.vai_tro_nguoi_tao, 'bcs');
  assert.equal((await kd.put(`/api/bangtin/${cuaBan.id}`, { tieu_de: 'Đã sửa chính tả' })).status, 200);
  // Chỉ cô ghim được bài
  assert.equal((await bcs.post('/api/bangtin', { tieu_de: 'Ghim thử', ghim: true })).data.ghim, 0);
});

test('ghi chú riêng của cô về học sinh không gửi cho ban cán sự', async () => {
  const gv = await dangNhap('cochunhiem');
  const bcs = await dangNhap('phutrach');
  const h = (await gv.get('/api/hocsinh')).data[0];
  await gv.put(`/api/hocsinh/${h.id}`, { ghi_chu: 'Hoàn cảnh riêng' });
  assert.equal((await gv.get('/api/hocsinh')).data[0].ghi_chu, 'Hoàn cảnh riêng');
  assert.equal('ghi_chu' in (await bcs.get('/api/hocsinh')).data[0], false);
  await gv.put(`/api/hocsinh/${h.id}`, { ghi_chu: '' });
});

test('dán danh sách từ Excel (có cột STT, ngày sinh) và dán lại không nhân đôi', async () => {
  const gv = await dangNhap('cochunhiem');
  const r = await gv.post('/api/hocsinh', { danh_sach: '1\tHồ Thị Excel\t12/03/2010\r\n2\tPhan Văn Bảng\r\n' });
  assert.equal(r.data.them, 2);
  const ds = (await gv.get('/api/hocsinh')).data;
  const e = ds.find(h => h.ho_ten === 'Hồ Thị Excel');
  assert.ok(e, 'họ tên không dính số thứ tự / ngày sinh');
  assert.equal(e.ten_goi, 'Excel');
  const lai = await gv.post('/api/hocsinh', { danh_sach: 'Hồ Thị Excel\nPhan Văn Bảng' });
  assert.equal(lai.data.them, 0);
  assert.deepEqual(lai.data.trung, ['Hồ Thị Excel', 'Phan Văn Bảng']);
});

test('học sinh thôi học: khóa tài khoản chỉ gắn với em; tài khoản khóa được báo rõ; cấp lại mật khẩu mở khóa', async () => {
  const gv = await dangNhap('cochunhiem');
  await gv.post('/api/hocsinh', { danh_sach: 'Kiều Văn Chuyển' });
  const h = (await gv.get('/api/hocsinh')).data.find(x => x.ho_ten === 'Kiều Văn Chuyển');
  const tk = (await gv.post('/api/taikhoan', { ho_ten: 'Mẹ Chuyển', vai_tro: 'phuhuynh', hoc_sinh: [h.id] })).data;
  const ph = await dangNhap(tk.username, tk.mat_khau_tam);
  const r = await gv.del(`/api/hocsinh/${h.id}`);
  assert.equal(r.data.khoa_tai_khoan, 1);
  assert.equal((await ph.get('/api/auth/me')).status, 401, 'phiên cũ hết hiệu lực');
  const dn = (mk) => fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: tk.username, mat_khau: mk }) });
  assert.equal((await dn(tk.mat_khau_tam)).status, 403, 'đúng mật khẩu nhưng bị khóa: báo khóa');
  assert.equal((await dn('sai-mat-khau')).status, 401, 'sai mật khẩu vẫn chỉ báo sai, không lộ tình trạng khóa');
  const moi = (await gv.post(`/api/taikhoan/${tk.id}/cap-lai-mat-khau`)).data;
  assert.equal((await dn(moi.mat_khau_tam)).status, 200);
  // Tên đăng nhập không phân biệt hoa thường
  assert.equal((await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: tk.username.toUpperCase(), mat_khau: moi.mat_khau_tam }) })).status, 200);
});

test('phê bình riêng tư: lượt của cả lớp không đẩy mất lịch sử của con, lật ngày không lộ ngày của bạn khác', async () => {
  const gv = await dangNhap('cochunhiem');
  const ph = await dangNhap('phuhuynh');
  await gv.put('/api/lop/cai-dat', { phe_binh_cong_khai: '0' });
  const con = ph.me.hoc_sinh[0].id;
  const ban = (await gv.get('/api/hocsinh')).data.find(h => h.id !== con).id;
  const cua = (await gv.post('/api/ghinhan', { loai: 'phe_binh', ly_do: 'Của con', ngay: '2020-01-05', hoc_sinh: [con] })).data;
  for (let i = 0; i < 205; i++) await gv.post('/api/ghinhan', { loai: 'phe_binh', ly_do: `Bạn khác ${i}`, ngay: '2020-02-01', hoc_sinh: [ban] });
  assert.ok((await ph.get('/api/ghinhan?loai=phe_binh')).data.some(g => g.id === cua.id));
  // Ngày 2020-02-01 chỉ có phê bình của bạn khác: phụ huynh lật từ ngày sau không thấy ngày đó
  const hn = (await ph.get('/api/homnay?ngay=2020-02-02')).data;
  assert.notEqual(hn.ngay_truoc, '2020-02-01');
});

test('lỗi dữ liệu trả 400 thay vì 500; đánh dấu đã đọc tất cả', async () => {
  const gv = await dangNhap('cochunhiem');
  assert.equal((await gv.post('/api/baitap', { noi_dung: 'x', mon_id: 99999 })).status, 400);
  assert.equal((await gv.get('/api/bangtin?trang=1e309')).status, 200);
  const ph = await dangNhap('phuhuynh2');
  assert.equal((await ph.post('/api/bangtin/da-doc-het')).status, 200);
  assert.equal((await ph.get('/api/bangtin/chua-doc')).data.chua_doc, 0);
});

test('thêm học sinh: xem trước, sửa tên gọi, hoàn tác, ẩn nhiều em', async () => {
  const gv = await dangNhap('cochunhiem');
  const xt = (await gv.post('/api/hocsinh/xem-truoc', { danh_sach: '1\tĐinh Minh Anh\n2\tLưu Minh Anh\n3\tĐinh Minh Anh' })).data.dong;
  assert.equal(xt.length, 3);
  assert.equal(xt[2].trung, true, 'trùng ngay trong danh sách dán');
  assert.deepEqual(xt.slice(0, 2).map(d => d.ten_goi), ['Đinh Anh', 'Lưu Anh'], 'tên gọi trùng tự thêm họ');
  const truoc = (await gv.get('/api/hocsinh')).data.length;
  assert.equal((await gv.get('/api/hocsinh')).data.length, truoc, 'xem trước không ghi gì');
  const r = (await gv.post('/api/hocsinh', { danh_sach: [{ ho_ten: 'Đinh Minh Anh', ten_goi: 'Minh Anh Đ.' }, { ho_ten: 'Lưu Minh Anh', ten_goi: 'Minh Anh L.' }] })).data;
  assert.equal(r.them, 2);
  const ds = (await gv.get('/api/hocsinh')).data;
  assert.ok(ds.some(h => h.ten_goi === 'Minh Anh Đ.'));
  // Một em đã có dữ liệu (được gắn tài khoản) → hoàn tác chỉ ẩn, em còn lại xóa hẳn
  await gv.post('/api/taikhoan', { ho_ten: 'PH thử', vai_tro: 'phuhuynh', hoc_sinh: [r.ids[0]] });
  const ht = (await gv.post('/api/hocsinh/hoan-tac', { ids: r.ids })).data;
  assert.deepEqual(ht, { xoa: 1, an: 1 });
  assert.equal((await gv.get('/api/hocsinh')).data.length, truoc);
  // Ẩn nhiều em
  const r2 = (await gv.post('/api/hocsinh', { danh_sach: 'Ẩn Một\nẨn Hai' })).data;
  const an = (await gv.post('/api/hocsinh/an-nhieu', { ids: r2.ids })).data;
  assert.equal(an.an, 2);
  assert.equal((await gv.get('/api/hocsinh')).data.length, truoc);
  assert.equal((await (await dangNhap('phuhuynh')).post('/api/hocsinh/an-nhieu', { ids: [1] })).status, 403);
});

test('đổi thứ tự môn bằng lên / xuống', async () => {
  const gv = await dangNhap('cochunhiem');
  const ds = (await gv.get('/api/monhoc')).data;
  const sau = (await gv.post(`/api/monhoc/${ds[1].id}/doi-cho`, { huong: -1 })).data;
  assert.equal(sau[0].id, ds[1].id);
  assert.equal(sau[1].id, ds[0].id);
  assert.deepEqual(sau.map(m => m.thu_tu), sau.map((_, i) => i + 1));
  await gv.post(`/api/monhoc/${ds[1].id}/doi-cho`, { huong: 1 });
  assert.deepEqual((await gv.get('/api/monhoc')).data.map(m => m.id), ds.map(m => m.id));
});

test('nhận xét cả lớp trên một trang; phụ huynh chỉ thấy của con mình', async () => {
  const gv = await dangNhap('cochunhiem');
  const ph = await dangNhap('phuhuynh');
  const con = ph.me.hoc_sinh[0].id;
  const ds = (await gv.get('/api/ketqua/nhanxet-lop?hk=2')).data;
  const ban = ds.find(h => h.id !== con).id;
  assert.equal((await gv.put('/api/ketqua/nhanxet-lop', { hk: 2, ds: [{ hocsinh_id: con, noi_dung: 'Con chăm ngoan' }, { hocsinh_id: ban, noi_dung: 'Bạn khác' }] })).data.luu, 2);
  const lai = (await gv.get('/api/ketqua/nhanxet-lop?hk=2')).data;
  assert.equal(lai.find(h => h.id === con).noi_dung, 'Con chăm ngoan');
  assert.equal((await ph.get(`/api/ketqua/hocsinh/${con}`)).data.nhan_xet[2].noi_dung, 'Con chăm ngoan');
  assert.equal((await ph.get('/api/ketqua/nhanxet-lop?hk=2')).status, 403);
  assert.equal((await ph.get(`/api/ketqua/hocsinh/${ban}`)).status, 403);
});

test('phiên đăng nhập không hết hạn dù lâu không mở app (mặc định)', async () => {
  const ph = await dangNhap('phuhuynh2');
  const db = require('../lib/db.js');
  db.run("UPDATE sessions SET created_at = 1 WHERE user_id = ?", [ph.me.id]); // như thể đăng nhập từ năm 1970
  assert.equal((await ph.get('/api/auth/me')).status, 200);
  const r = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'phuhuynh2', mat_khau: 'Demo1234' }) });
  assert.match(r.headers.get('set-cookie'), /Max-Age=34560000/);
});

test('tạo tài khoản học sinh chưa có trong lớp: thêm em vào danh sách lớp và gắn luôn', async () => {
  const gv = await dangNhap('cochunhiem');
  const truoc = (await gv.get('/api/hocsinh')).data.length;
  // Không đồng ý thêm vào lớp → tài khoản không gắn em nào, danh sách lớp giữ nguyên
  const k = (await gv.post('/api/taikhoan', { ho_ten: 'Tài khoản lẻ', vai_tro: 'hocsinh', hoc_sinh: [] })).data;
  assert.equal(k.them_vao_lop, false);
  assert.equal((await gv.get('/api/hocsinh')).data.length, truoc);
  const r = (await gv.post('/api/taikhoan', { ho_ten: 'Hồ Mới Vào', vai_tro: 'hocsinh', hoc_sinh: [], them_vao_lop: true })).data;
  assert.equal(r.them_vao_lop, true);
  const ds = (await gv.get('/api/hocsinh')).data;
  assert.equal(ds.length, truoc + 1);
  const em = ds.find(h => h.ho_ten === 'Hồ Mới Vào');
  const tk = (await gv.get('/api/taikhoan')).data.find(u => u.id === r.id);
  assert.deepEqual(tk.hoc_sinh.map(h => h.id), [em.id]);
  // Tên đã có trong lớp → gắn với em đó, không thêm trùng
  const r2 = (await gv.post('/api/taikhoan', { ho_ten: 'hồ mới vào', vai_tro: 'hocsinh', hoc_sinh: [], them_vao_lop: true })).data;
  assert.equal((await gv.get('/api/hocsinh')).data.length, truoc + 1);
  assert.deepEqual((await gv.get('/api/taikhoan')).data.find(u => u.id === r2.id).hoc_sinh.map(h => h.id), [em.id]);
  // Phụ huynh không bao giờ tự thêm học sinh
  await gv.post('/api/taikhoan', { ho_ten: 'Phụ huynh lẻ', vai_tro: 'phuhuynh', hoc_sinh: [], them_vao_lop: true });
  assert.equal((await gv.get('/api/hocsinh')).data.length, truoc + 1);
});

test('đổi vai trò tài khoản giữa học sinh và ban cán sự', async () => {
  const gv = await dangNhap('cochunhiem');
  const hs = (await gv.get('/api/hocsinh')).data[0];
  const tk = (await gv.post('/api/taikhoan', { ho_ten: 'Em đổi vai', vai_tro: 'hocsinh', hoc_sinh: [hs.id] })).data;
  const tim = async () => (await gv.get('/api/taikhoan')).data.find(u => u.id === tk.id);
  assert.equal((await gv.put(`/api/taikhoan/${tk.id}`, { vai_tro: 'bcs', kiem_duyet: true })).status, 200);
  let u = await tim();
  assert.equal(u.vai_tro, 'bcs'); assert.equal(u.kiem_duyet, 1);
  assert.deepEqual(u.hoc_sinh.map(h => h.id), [hs.id], 'giữ liên kết với em');
  assert.equal((await gv.put(`/api/taikhoan/${tk.id}`, { vai_tro: 'hocsinh', kiem_duyet: true })).status, 200);
  u = await tim();
  assert.equal(u.vai_tro, 'hocsinh'); assert.equal(u.kiem_duyet, 0, 'hết là ban cán sự thì bỏ quyền kiểm duyệt');
  assert.equal((await gv.put(`/api/taikhoan/${tk.id}`, { vai_tro: 'gvcn' })).status, 400, 'không nâng thành giáo viên');
  const gvId = (await gv.get('/api/taikhoan')).data.find(x => x.vai_tro === 'gvcn').id;
  assert.equal((await gv.put(`/api/taikhoan/${gvId}`, { vai_tro: 'bcs' })).status, 400, 'không hạ tài khoản giáo viên');
});
