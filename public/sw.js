// Service worker: mở app nhanh, xem lại được giao diện khi mạng chập chờn.
// Dữ liệu (API) luôn lấy mới từ máy chủ — không lưu thông tin học sinh vào bộ nhớ đệm.
const VERSION = 'v2';
const CACHE = `lop-${VERSION}`;
const VO = [
  '/', '/index.html', '/css/app.css', '/manifest.json', '/icons/icon.svg',
  '/js/api.js', '/js/ui.js', '/js/app.js', '/js/shared.js', '/js/thongbao.js',
  '/js/views/login.js', '/js/views/homnay.js', '/js/views/bangtin.js', '/js/views/nenep.js', '/js/views/baitap.js',
  '/js/views/lichthi.js', '/js/views/ketqua.js', '/js/views/hocsinh.js', '/js/views/duyet.js', '/js/views/quanly.js', '/js/views/taikhoan.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(VO)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // Mạng trước, hỏng mạng mới dùng bản đã lưu
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('/index.html')))
  );
});

// ---------- Thông báo đẩy ----------
// Máy chủ gửi gói { tieuDe, noiDung, hash, gop } (xem lib/day.js).
self.addEventListener('push', (e) => {
  let g = {};
  try { g = e.data ? e.data.json() : {}; } catch (_) { g = { noiDung: e.data ? e.data.text() : '' }; }
  const hash = typeof g.hash === 'string' && g.hash.startsWith('#/') ? g.hash : '#/homnay';
  e.waitUntil(Promise.all([
    self.registration.showNotification(g.tieuDe || 'Lớp học', {
      body: g.noiDung || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { hash },
      // Cùng "gop" thì tin mới thay tin cũ; không có thì mỗi tin một chỗ, không tin nào bị mất
      tag: typeof g.gop === 'string' && g.gop ? g.gop : `tin-${Date.now()}`,
      renotify: true,
    }),
    // App đang mở thì cập nhật số tin chưa đọc
    self.clients.matchAll({ type: 'window' }).then(ds => ds.forEach(c => c.postMessage({ loai: 'tin-moi' }))),
  ]));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const hash = (e.notification.data && e.notification.data.hash) || '#/homnay';
  e.waitUntil(moMan(hash));
});

// Đưa cửa sổ app lên trước rồi nhờ app tự đổi màn (không nạp lại trang); app chưa mở thì mở mới.
async function moMan(hash) {
  const dich = new URL('/' + hash, self.location.origin).href;
  const ds = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const c = ds.find(x => x.focused) || ds.find(x => x.visibilityState === 'visible') || ds[0];
  if (!c) return self.clients.openWindow(dich);
  try { await c.focus(); } catch (_) { /* vẫn đổi màn */ }
  const daNhan = await new Promise((xong) => {
    const kenh = new MessageChannel();
    const hen = setTimeout(() => xong(false), 1500);
    kenh.port1.onmessage = () => { clearTimeout(hen); xong(true); };
    c.postMessage({ loai: 'mo', hash }, [kenh.port2]);
  });
  if (daNhan) return c;
  try { return await c.navigate(dich); } catch (_) { return c; }
}
