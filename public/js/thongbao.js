// Thông báo đẩy phía trình duyệt: bật / tắt trên máy này, hướng dẫn iPhone, nhận lệnh từ service worker.
window.TB = {
  daBat: false,          // máy chủ xác nhận máy này đang nhận thông báo của tài khoản hiện tại
  _dongBo: null,

  // Trình duyệt nhúng trong Zalo: không cài app, không nhận thông báo được
  laTrongZalo() { return /Zalo/i.test(navigator.userAgent); },
  laIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  laAppDaCai() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; },
  coHoTro() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; },

  async dangKyCuaMay() {
    if (!this.coHoTro()) return null;
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 4000))]);
    return reg ? reg.pushManager.getSubscription() : null;
  },

  // Gọi mỗi lần mở app: nối máy với phiên đăng nhập hiện tại
  dongBo() {
    this._dongBo = (async () => {
      this.daBat = false;
      try {
        if (!this.coHoTro() || Notification.permission !== 'granted') return;
        const sub = await this.dangKyCuaMay();
        if (!sub) return;
        this.daBat = (await API.post('/api/thongbao/dong-bo', { endpoint: sub.endpoint })).con_dang_ky;
      } catch (_) { /* thử lại lần mở sau */ }
    })();
    return this._dongBo;
  },

  // khong_ho_tro | can_https | ios_can_cai | bi_chan | chua_bat | da_bat
  async trangThai() {
    if (this.laIOS() && !this.laAppDaCai()) return 'ios_can_cai';
    if (!window.isSecureContext) return 'can_https';
    if (!this.coHoTro()) return 'khong_ho_tro';
    if (Notification.permission === 'denied') return 'bi_chan';
    if (this._dongBo) await this._dongBo;
    return this.daBat ? 'da_bat' : 'chua_bat';
  },

  async bat() {
    if (Notification.permission !== 'granted') {
      const p = await Notification.requestPermission();
      if (p !== 'granted') {
        const e = new Error(p === 'denied' ? 'Máy đã chặn thông báo của trang này.' : 'Chưa cho phép thông báo.');
        e.biChan = p === 'denied';
        throw e;
      }
    }
    const { ho_tro, khoa_cong_khai } = await API.get('/api/thongbao/trang-thai');
    if (!ho_tro) throw new Error('Máy chủ chưa sẵn sàng gửi thông báo.');
    const khoa = this.giaiMa(khoa_cong_khai);
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // Máy chủ đổi khóa thì đăng ký cũ không dùng được nữa
    if (sub && sub.options && sub.options.applicationServerKey && !this.giongNhau(new Uint8Array(sub.options.applicationServerKey), khoa)) {
      await sub.unsubscribe(); sub = null;
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: khoa });
    await API.post('/api/thongbao/dang-ky', sub.toJSON());
    this.daBat = true;
  },

  async tat() {
    const sub = await this.dangKyCuaMay();
    if (sub) {
      try { await API.post('/api/thongbao/huy', { endpoint: sub.endpoint }); } catch (_) { /* vẫn gỡ trên máy */ }
      try { await sub.unsubscribe(); } catch (_) { /* bỏ qua */ }
    }
    this.daBat = false;
  },

  // Đăng xuất: người sau dùng máy này không nhận tin của mình (máy chủ cũng tự gỡ theo phiên)
  async truocKhiDangXuat() {
    try { const sub = await this.dangKyCuaMay(); if (sub) await sub.unsubscribe(); } catch (_) { /* bỏ qua */ }
    this.daBat = false;
  },

  giaiMa(b64) {
    const s = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
    return Uint8Array.from(atob(s), c => c.charCodeAt(0));
  },
  giongNhau(a, b) { return a.length === b.length && a.every((x, i) => x === b[i]); },

  // ---------- Giao diện ----------
  async bamBat(nut) {
    if (nut) nut.disabled = true;
    try {
      await this.bat();
      UI.toast('Đã bật thông báo trên máy này');
      try { await API.post('/api/thongbao/thu'); } catch (_) { /* không sao */ }
    } catch (e) {
      if (e.biChan) this.huongDanBiChan(); else UI.loi(e);
    } finally {
      if (nut) nut.disabled = false;
      App.taiLai();
    }
  },

  // Thẻ trong trang Tài khoản
  async veThe(el) {
    const tt = await this.trangThai();
    const nd = {
      da_bat: { ico: 'good', tieuDe: 'Đang bật trên máy này', moTa: 'Máy này sẽ báo khi lớp có thông báo, bài tập, lịch kiểm tra mới và khi có ghi nhận về con. Tin đăng lúc khuya được giữ lại tới sáng.',
        nut: '<button class="btn" data-thu>Gửi thử</button><button class="btn ghost" data-tat>Tắt trên máy này</button>' },
      chua_bat: { ico: 'info', tieuDe: 'Chưa bật trên máy này', moTa: 'Bật để điện thoại báo ngay khi lớp có tin mới — không cần mở app hay chờ tin nhắn Zalo.',
        nut: '<button class="btn primary" data-bat>Bật thông báo</button>' },
      ios_can_cai: { ico: 'warn', tieuDe: 'iPhone: cần cài app trước', moTa: 'Trên iPhone, thông báo chỉ hoạt động khi app được thêm vào màn hình chính và mở từ biểu tượng đó (iOS 16.4 trở lên).',
        nut: '<button class="btn primary" data-ios>Xem hướng dẫn</button>' },
      bi_chan: { ico: 'bad', tieuDe: 'Thông báo đang bị chặn', moTa: 'Trước đó máy đã chọn “Chặn”. Cần mở lại quyền thông báo trong cài đặt của máy.',
        nut: '<button class="btn primary" data-chan>Cách mở lại</button>' },
      can_https: { ico: 'warn', tieuDe: 'Chưa dùng được', moTa: 'Thông báo chỉ hoạt động khi app chạy trên địa chỉ https:// (có tên miền). Hãy nhờ người quản trị cài đặt.', nut: '' },
      khong_ho_tro: { ico: 'warn', tieuDe: 'Trình duyệt này chưa hỗ trợ', moTa: 'Hãy mở app bằng Chrome (Android) hoặc Safari (iPhone, iOS 16.4 trở lên).', nut: '' },
    }[tt];
    el.innerHTML = `<div class="card-title" style="font-size:.95rem"><span class="chip-ico ${nd.ico}">${UI.icon('bell', 16)}</span>Thông báo trên điện thoại</div>
      <div style="font-weight:700">${nd.tieuDe}</div><p class="small muted" style="margin-top:4px">${nd.moTa}</p>
      ${nd.nut ? `<div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px">${nd.nut}</div>` : ''}`;
    const q = (s) => el.querySelector(s);
    if (q('[data-bat]')) q('[data-bat]').onclick = (e) => this.bamBat(e.currentTarget);
    if (q('[data-ios]')) q('[data-ios]').onclick = () => this.huongDanIOS();
    if (q('[data-chan]')) q('[data-chan]').onclick = () => this.huongDanBiChan();
    if (q('[data-tat]')) q('[data-tat]').onclick = async () => { await this.tat(); UI.toast('Đã tắt thông báo trên máy này'); App.taiLai(); };
    if (q('[data-thu]')) q('[data-thu]').onclick = async () => {
      try {
        const r = await API.post('/api/thongbao/thu');
        UI.toast(r.gui_duoc ? 'Đã gửi — máy sẽ báo trong giây lát' : 'Chưa gửi được, hãy tắt rồi bật lại thông báo');
      } catch (e) { UI.loi(e); }
    };
  },

  // Dải mời bật thông báo ở đầu trang Hôm nay (ẩn 14 ngày nếu bấm "Để sau")
  async veMoi(root) {
    const an = Number(localStorage.getItem('tb-an-den') || 0);
    if (Date.now() < an) return;
    const tt = await this.trangThai();
    if (tt !== 'chua_bat' && tt !== 'ios_can_cai') return;
    if (!root.isConnected || root.querySelector('.tb-moi')) return;
    const div = document.createElement('div');
    div.className = 'notice-bar tb-moi';
    div.innerHTML = `${UI.icon('bell', 20)}<div style="flex:1;min-width:0"><b>Nhận thông báo của lớp</b>
        <div class="small muted">${tt === 'ios_can_cai' ? 'iPhone cần thêm app vào màn hình chính trước.' : 'Điện thoại báo ngay khi có tin mới, bài tập, lịch kiểm tra.'}</div></div>
      <button class="btn sm primary" data-bat>${tt === 'ios_can_cai' ? 'Hướng dẫn' : 'Bật'}</button>
      <button class="icon-btn" data-an aria-label="Để sau" title="Để sau">${UI.icon('x', 16)}</button>`;
    root.prepend(div);
    div.querySelector('[data-bat]').onclick = (e) => (tt === 'ios_can_cai' ? this.huongDanIOS() : this.bamBat(e.currentTarget));
    div.querySelector('[data-an]').onclick = () => { localStorage.setItem('tb-an-den', String(Date.now() + 14 * 864e5)); div.remove(); };
  },

  huongDanIOS() {
    const buoc = (so, hinh, noiDung) => `<div class="tb-buoc"><div class="tb-so">${so}</div><div class="tb-hinh">${hinh}</div><div>${noiDung}</div></div>`;
    const oSafari = `<svg viewBox="0 0 120 60" width="120" height="60" aria-hidden="true"><rect x="2" y="8" width="116" height="44" rx="10" fill="var(--surface-2)" stroke="var(--line-strong)"/>
      <g transform="translate(51 16)" fill="none" stroke="var(--primary)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3v14"/><path d="M4.5 7.5L9 3l4.5 4.5"/><path d="M5 12H2.5v12h13V12H13"/></g></svg>`;
    const oThem = `<svg viewBox="0 0 120 60" width="120" height="60" aria-hidden="true"><rect x="2" y="12" width="116" height="36" rx="9" fill="var(--surface-2)" stroke="var(--line-strong)"/>
      <text x="9" y="34" font-size="9.5" textLength="84" lengthAdjust="spacingAndGlyphs" fill="currentColor" font-family="system-ui">Thêm vào MH chính</text>
      <g transform="translate(99 23)" fill="none" stroke="var(--primary)" stroke-width="1.8" stroke-linecap="round"><rect x="0" y="0" width="14" height="14" rx="3.5"/><path d="M7 3.5v7M3.5 7h7"/></g></svg>`;
    const oIcon = `<svg viewBox="0 0 120 60" width="120" height="60" aria-hidden="true"><rect x="40" y="4" width="40" height="40" rx="10" fill="var(--primary)"/>
      <g transform="translate(48 12)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"><path d="M22 9L12 4 2 9l10 5 10-5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/></g>
      <text x="60" y="56" font-size="10" text-anchor="middle" fill="currentColor" font-family="system-ui">Lớp học</text></svg>`;
    const oBat = `<svg viewBox="0 0 120 60" width="120" height="60" aria-hidden="true"><rect x="2" y="10" width="116" height="40" rx="9" fill="var(--surface-2)" stroke="var(--line-strong)"/>
      <text x="12" y="34" font-size="11" fill="currentColor" font-family="system-ui">Thông báo</text><rect x="80" y="20" width="30" height="20" rx="10" fill="#22c55e"/><circle cx="100" cy="30" r="8" fill="#fff"/></svg>`;
    const daCai = this.laAppDaCai();
    UI.modal({
      title: 'Bật thông báo trên iPhone',
      foot: '<button class="btn primary" data-close>Đã hiểu</button>',
      body: `<p class="small muted" style="margin-bottom:12px">Apple chỉ cho trang web gửi thông báo khi được <b>thêm vào màn hình chính</b> (iOS 16.4 trở lên). Làm một lần, khoảng 1 phút.</p>
        <div class="stack">
          ${buoc(1, oSafari, 'Mở trang này bằng <b>Safari</b>, bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên) ở thanh dưới cùng.')}
          ${buoc(2, oThem, 'Kéo xuống, chọn <b>“Thêm vào MH chính”</b> rồi bấm <b>Thêm</b>.')}
          ${buoc(3, oIcon, 'Ra màn hình chính, mở app <b>“Lớp học”</b> từ biểu tượng mới (không mở bằng Safari nữa) và đăng nhập.')}
          ${buoc(4, oBat, 'Vào <b>Tài khoản → Thông báo</b>, bấm <b>Bật thông báo</b> rồi chọn <b>Cho phép</b>.')}
        </div>
        ${daCai ? '' : '<p class="small muted" style="margin-top:12px">Không thấy “Thêm vào MH chính”? Kiểm tra máy đã cập nhật iOS 16.4 trở lên (Cài đặt → Cài đặt chung → Giới thiệu).</p>'}`,
    });
  },

  huongDanBiChan() {
    UI.modal({
      title: 'Mở lại quyền thông báo',
      foot: '<button class="btn primary" data-close>Đã hiểu</button>',
      body: `<div class="stack small">
        <div><b>Android (Chrome)</b><br>Bấm biểu tượng ổ khóa / ⓘ cạnh địa chỉ trang → <b>Quyền</b> → <b>Thông báo</b> → <b>Cho phép</b>. Nếu đã cài app: giữ ngón tay trên biểu tượng app → <b>Thông tin ứng dụng</b> → <b>Thông báo</b> → bật.</div>
        <div><b>iPhone</b><br>Mở <b>Cài đặt</b> → <b>Thông báo</b> → chọn app <b>Lớp học</b> → bật <b>Cho phép thông báo</b>.</div>
        <div><b>Máy tính</b><br>Bấm biểu tượng ổ khóa cạnh địa chỉ trang → <b>Thông báo</b> → <b>Cho phép</b>.</div>
        <div class="muted">Xong thì quay lại đây, tải lại trang và bấm <b>Bật thông báo</b>.</div></div>`,
    });
  },
};

// Lệnh từ service worker: bấm vào thông báo thì mở đúng màn; có tin mới thì cập nhật huy hiệu
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    const d = e.data || {};
    if (d.loai === 'mo' && typeof d.hash === 'string' && d.hash.startsWith('#/')) {
      if (location.hash === d.hash) App.taiLai(); else location.hash = d.hash;
      if (e.ports && e.ports[0]) e.ports[0].postMessage('ok');
    }
    if (d.loai === 'tin-moi' && App.me) App.capNhatHuyHieu();
  });
}
