// 1. Bảng tin
App.views.bangtin = {
  async render(root, parts, q) {
    if (parts[0]) return this.chiTiet(root, parts[0]);
    const tim = q.q || '';
    const ds = await API.get(`/api/bangtin${tim ? `?q=${encodeURIComponent(tim)}` : ''}`);
    root.innerHTML = `
      <div class="page-head"><div><h1>Bảng tin</h1><div class="sub">Thông báo của cô và hoạt động chung của lớp</div></div></div>
      <form class="toolbar" data-tim><input type="search" name="q" value="${UI.esc(tim)}" placeholder="Tìm thông báo…" style="flex:1;min-width:180px">
        <button class="btn sm" type="submit">${UI.icon('search', 16)} Tìm</button></form>
      ${ds.length ? ds.map(b => Mau.thongBao(b)).join('') : `<div class="card">${UI.empty(tim ? 'Không tìm thấy thông báo phù hợp' : 'Chưa có thông báo nào', 'megaphone')}</div>`}
      ${ds.some(b => !b.da_xem) && !App.laBBT() ? `<div class="center" style="margin-top:12px"><p class="muted small">Viền hồng: thông báo bạn chưa mở xem. Chạm vào tiêu đề để xem chi tiết.</p>
        <button class="btn sm" data-doc-het style="margin-top:8px">${UI.icon('check', 15)} Đánh dấu đã đọc tất cả</button></div>` : ''}`;
    const dh = root.querySelector('[data-doc-het]');
    if (dh) dh.onclick = async () => { try { await API.post('/api/bangtin/da-doc-het'); App.capNhatHuyHieu(); App.taiLai(); } catch (e) { UI.loi(e); } };
    root.querySelector('[data-tim]').onsubmit = (e) => {
      e.preventDefault();
      const v = e.target.q.value.trim();
      location.hash = v ? `#/bangtin?q=${encodeURIComponent(v)}` : '#/bangtin';
    };
    if (App.laBBT()) App.fab('Đăng thông báo', () => Mau.formBangTin(null, null, () => App.taiLai()));
  },

  async chiTiet(root, id) {
    const b = await API.get(`/api/bangtin/${encodeURIComponent(id)}`);
    root.innerHTML = `<div class="page-head"><a href="#/bangtin" class="btn sm ghost">${UI.icon('back', 16)} Bảng tin</a></div>${Mau.thongBao(b, { day: true })}`;
    App.capNhatHuyHieu();
  },
};
