// Lõi ứng dụng: trạng thái, định tuyến theo hash, khung điều hướng.
window.App = {
  me: null,
  lop: null,          // { cai_dat, mon_hoc, hoc_sinh? }
  badges: { chuaDoc: 0, choDuyet: 0 },
  views: {},

  laGV() { return this.me && this.me.vai_tro === 'gvcn'; },
  laBBT() { return this.me && (this.me.vai_tro === 'gvcn' || this.me.vai_tro === 'bcs'); },
  coTheDuyet() { return this.me && this.me.co_the_duyet; },
  conCuaToi() { return (this.me && this.me.hoc_sinh) || []; },

  async init() {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    // Màn có dữ liệu chưa lưu (bảng nhập điểm) đặt App.chanRoi = () => 'câu hỏi' | ''
    window.addEventListener('hashchange', (e) => {
      if (this._quayLai) { this._quayLai = false; return; }
      const hoi = this.chanRoi && this.chanRoi();
      if (hoi && !window.confirm(hoi)) { this._quayLai = true; location.hash = new URL(e.oldURL).hash || '#/homnay'; return; }
      this.route();
    });
    window.addEventListener('beforeunload', (e) => { if (this.chanRoi && this.chanRoi()) { e.preventDefault(); e.returnValue = ''; } });
    try {
      this.me = await API.get('/api/auth/me');
      await this.batDau();
    } catch (e) {
      if (e.matMang) {
        document.getElementById('app').innerHTML = `<div class="login-wrap"><div class="card login-card center">
          ${UI.icon('info', 36)}<h1 style="margin-top:10px">Mất kết nối</h1><p class="sub">Không kết nối được tới máy chủ.</p>
          <button class="btn primary" data-reload>Thử lại</button></div></div>`;
        return;
      }
      this.veDangNhap();
    }
  },

  async batDau() {
    if (this.me.phai_doi_mk) return this.veDoiMatKhau(true);
    this.lop = await API.get('/api/lop');
    TB.dongBo();
    this.dungKhung();
    this.route();
    this.capNhatHuyHieu();
    clearInterval(this._timer);
    this._timer = setInterval(() => { if (!document.hidden) this.capNhatHuyHieu(); }, 60000);
  },

  async taiLaiLop() { this.lop = await API.get('/api/lop'); this.dungKhung(); },

  veDangNhap() { clearInterval(this._timer); this.me = null; this.views.login.render(document.getElementById('app')); },
  veDoiMatKhau(batBuoc) { this.views.doimk.render(document.getElementById('app'), batBuoc); },

  // ---- Điều hướng ----
  navItems() {
    const items = [
      { href: '#/homnay', icon: 'home', label: 'Hôm nay', key: 'homnay' },
      { href: '#/bangtin', icon: 'megaphone', label: 'Bảng tin', key: 'bangtin', badge: 'chuaDoc' },
      { href: '#/nenep', icon: 'star', label: 'Nề nếp', key: 'nenep' },
      { href: '#/baitap', icon: 'book', label: 'Bài tập', key: 'baitap' },
      { href: '#/lichthi', icon: 'exam', label: 'Lịch thi', key: 'lichthi' },
      { href: '#/ketqua', icon: 'chart', label: 'Kết quả', key: 'ketqua' },
    ];
    if (this.laBBT() && !this.laGV() && !this.conCuaToi().length) items.pop(); // ban cán sự không gắn học sinh thì không có Kết quả
    return items;
  },
  navPhu() {
    const out = [];
    if (this.laBBT()) out.push({ href: '#/duyet', icon: 'shield', label: this.coTheDuyet() ? 'Duyệt bài' : 'Bài chờ duyệt của tôi', key: 'duyet', badge: 'choDuyet' });
    if (this.laBBT()) out.push({ href: '#/hocsinh', icon: 'users', label: 'Học sinh', key: 'hocsinh' });
    if (this.laGV()) out.push({ href: '#/quanly', icon: 'settings', label: 'Quản lý lớp', key: 'quanly' });
    out.push({ href: '#/gioithieu', icon: 'school', label: 'Giới thiệu lớp', key: 'gioithieu' });
    out.push({ href: '#/taikhoan', icon: 'user', label: 'Tài khoản', key: 'taikhoan' });
    return out;
  },

  dungKhung() {
    const cd = this.lop.cai_dat;
    const nav = this.navItems();
    const phu = this.navPhu();
    const link = (i) => `<a href="${i.href}" data-key="${i.key}">${UI.icon(i.icon, 22)}<span>${UI.esc(i.label)}</span>${i.badge ? `<b class="dot-badge hidden" data-badge="${i.badge}"></b>` : ''}</a>`;
    const brand = `<div class="logo">${UI.icon('school', 20)}</div><div style="min-width:0"><div class="t1">${UI.esc(cd.ten_lop)}</div><div class="t2">${UI.esc([cd.khoa, cd.truong].filter(Boolean).join(' · '))}</div></div>`;
    document.getElementById('app').innerHTML = `
      <div class="shell">
        <aside class="sidebar">
          <div class="brand">${brand}</div>
          ${nav.map(link).join('')}
          <div class="sep"></div>
          ${phu.map(link).join('')}
          <a href="#" data-logout>${UI.icon('logout', 22)}<span>Đăng xuất</span></a>
        </aside>
        <div class="main">
          <header class="topbar">
            <div class="brand mobile-only">${brand}</div>
            <div class="spacer"></div>
            ${this.laBBT() ? `<a class="icon-btn" href="#/duyet" title="Duyệt bài" aria-label="Duyệt bài">${UI.icon('shield', 20)}<b class="dot-badge hidden" data-badge="choDuyet"></b></a>` : ''}
            <button class="icon-btn" data-menu title="Thêm" aria-label="Thêm">${UI.icon('menu', 20)}</button>
          </header>
          <main id="view"></main>
        </div>
      </div>
      <nav class="bottom-nav">${nav.map(link).join('')}</nav>`;
    document.querySelector('[data-menu]').onclick = () => this.moMenu();
    Mau.ganHanhDong(document.getElementById('view'), () => this.route({ giuCuon: true }));
    document.querySelectorAll('[data-logout]').forEach(a => a.onclick = (e) => { e.preventDefault(); this.dangXuat(); });
    this.veHuyHieu();
  },

  moMenu() {
    const me = this.me;
    const vaiTro = { gvcn: 'Giáo viên chủ nhiệm', bcs: me.kiem_duyet ? 'Ban cán sự · Kiểm duyệt' : 'Ban cán sự', phuhuynh: 'Phụ huynh', hocsinh: 'Học sinh' }[me.vai_tro];
    const m = UI.modal({
      title: 'Menu',
      foot: false,
      body: `<div class="row" style="margin-bottom:14px"><div class="avatar">${UI.esc(UI.viTat(me.ho_ten))}</div>
          <div><b>${UI.esc(me.ho_ten)}</b><div class="muted small">${UI.esc(vaiTro)}${this.conCuaToi().length ? ' · ' + UI.esc(this.conCuaToi().map(h => h.ho_ten).join(', ')) : ''}</div></div></div>
        <div class="menu-grid">
          ${[...this.navItems(), ...this.navPhu()].map(i => `<a class="menu-tile" href="${i.href}" data-close>${UI.icon(i.icon, 22)}${UI.esc(i.label)}</a>`).join('')}
          <a class="menu-tile" href="#" data-logout2 style="color:var(--bad)">${UI.icon('logout', 22)}Đăng xuất</a>
        </div>`,
    });
    m.body.querySelector('[data-logout2]').onclick = (e) => { e.preventDefault(); m.close(); this.dangXuat(); };
  },

  async dangXuat() {
    await TB.truocKhiDangXuat();
    try { await API.post('/api/auth/logout'); } catch (_) { /* vẫn về màn đăng nhập */ }
    location.hash = '';
    this.veDangNhap();
  },

  async capNhatHuyHieu() {
    try {
      // Ban biên tập là người đăng tin nên không cần đếm "chưa đọc"
      if (!this.laBBT()) this.badges.chuaDoc = (await API.get('/api/bangtin/chua-doc')).chua_doc;
      if (this.laBBT()) {
        const d = await API.get('/api/duyet');
        this.badges.choDuyet = d.bang_tin.length + d.ghi_nhan.length + d.bai_tap.length + d.lich_thi.length;
      }
      this.veHuyHieu();
    } catch (_) { /* thử lại lần sau */ }
  },
  veHuyHieu() {
    document.querySelectorAll('[data-badge]').forEach(b => {
      const n = this.badges[b.dataset.badge] || 0;
      b.textContent = n > 99 ? '99+' : n;
      b.classList.toggle('hidden', !n);
    });
  },

  // Vẽ lại màn hiện tại; giuCuon = giữ nguyên vị trí cuộn (sau khi sửa / xóa / duyệt)
  taiLai() { this.route({ giuCuon: true }); },

  route(opts = {}) {
    if (!this.me || !this.lop) return;
    const cuon = window.scrollY;
    const raw = location.hash.replace(/^#\/?/, '') || 'homnay';
    const [p, qs] = raw.split('?');
    const parts = p.split('/').filter(Boolean);
    const query = Object.fromEntries(new URLSearchParams(qs || ''));
    const name = parts[0] || 'homnay';
    const view = this.views[name] || this.views.homnay;
    this.chanRoi = null;
    document.querySelectorAll('.overlay').forEach(o => o.remove());
    document.querySelectorAll('.fab').forEach(o => o.remove());
    document.querySelectorAll('[data-key]').forEach(a => a.classList.toggle('on', a.dataset.key === name));
    const root = document.getElementById('view');
    if (!root) return;
    delete root.dataset.ngay;
    if (!opts.giuCuon) {
      root.innerHTML = '<div class="loading">Đang tải</div>';
      root.style.animation = 'none'; void root.offsetWidth; root.style.animation = '';
      window.scrollTo(0, 0);
    }
    Promise.resolve(view.render(root, parts.slice(1), query)).then(() => {
      if (opts.giuCuon) window.scrollTo(0, cuon);
    }).catch(e => {
      root.innerHTML = `<div class="card" style="margin-top:16px">${UI.empty(e.message || 'Có lỗi xảy ra', 'alert')}</div>`;
    });
  },

  fab(label, onClick) {
    document.querySelectorAll('.fab').forEach(o => o.remove());
    const b = document.createElement('button');
    b.className = 'fab';
    b.innerHTML = `${UI.icon('plus', 22, 2.4)}<span>${UI.esc(label)}</span>`;
    b.onclick = onClick;
    document.body.appendChild(b);
  },

  tenMon(id) { const m = (this.lop.mon_hoc || []).find(x => x.id === id); return m ? m.ten : ''; },
};

// Nút In / Tải lại dùng thuộc tính data-* (chính sách bảo mật không cho onclick viết thẳng trong HTML)
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-print]')) window.print();
  if (e.target.closest('[data-reload]')) location.reload();
});
document.addEventListener('DOMContentLoaded', () => App.init());
