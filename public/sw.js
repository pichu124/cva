// Service worker: mở app nhanh, xem lại được giao diện khi mạng chập chờn.
// Dữ liệu (API) luôn lấy mới từ máy chủ — không lưu thông tin học sinh vào bộ nhớ đệm.
const VERSION = 'v1';
const CACHE = `lop-${VERSION}`;
const VO = [
  '/', '/index.html', '/css/app.css', '/manifest.json', '/icons/icon.svg',
  '/js/api.js', '/js/ui.js', '/js/app.js', '/js/shared.js',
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
