// Danh sách học sinh và hồ sơ từng bạn (ban biên tập)
App.views.hocsinh = {
  async render(root, parts) {
    if (parts[0]) return this.hoSo(root, Number(parts[0]));
    const ds = await API.get('/api/hocsinh');
    root.innerHTML = `
      <div class="page-head"><div><h1>Học sinh</h1><div class="sub">${ds.length} học sinh · bấm vào tên để xem hồ sơ nề nếp</div></div>
        ${App.laGV() ? '<div class="actions"><a class="btn sm" href="#/quanly?tab=hocsinh">Thêm / sửa danh sách</a></div>' : ''}</div>
      <input type="search" data-loc placeholder="Tìm học sinh…" style="width:100%;padding:10px 14px;border-radius:14px;border:1px solid var(--line);background:var(--surface);margin-bottom:12px">
      <div class="card flush" data-ds>${ds.length ? ds.map(h => `<a class="list-item" href="#/hocsinh/${h.id}" data-ten="${UI.esc(UI.boDau(`${h.ho_ten} ${h.ten_goi}`.toLowerCase()))}">
          <div class="avatar">${h.stt || UI.esc(UI.viTat(h.ho_ten))}</div>
          <div class="grow"><div class="t">${UI.esc(h.ho_ten)}</div><div class="s">Tên gọi: ${UI.esc(h.ten_goi)}${App.laGV() ? ` · ${h.tai_khoan.length ? h.tai_khoan.length + ' tài khoản' : 'chưa có tài khoản'}` : ''}</div></div>
          <span class="pill good">${UI.icon('star', 12)} ${h.so_tuyen_duong}</span><span class="pill bad">${UI.icon('alert', 12)} ${h.so_phe_binh}</span></a>`).join('')
    : UI.empty('Chưa có học sinh', 'users')}</div>`;
    root.querySelector('[data-loc]').oninput = (e) => {
      const k = UI.boDau(e.target.value.trim().toLowerCase());
      root.querySelectorAll('[data-ten]').forEach(a => a.classList.toggle('hidden', !!k && !a.dataset.ten.includes(k)));
    };
  },

  async hoSo(root, id) {
    const [ds, gn] = await Promise.all([API.get('/api/hocsinh'), API.get(`/api/ghinhan?hocsinh=${id}`)]);
    const h = ds.find(x => x.id === id);
    if (!h) throw new Error('Không tìm thấy học sinh');
    const td = gn.filter(g => g.loai === 'tuyen_duong');
    const pb = gn.filter(g => g.loai === 'phe_binh');
    root.innerHTML = `
      <div class="page-head"><div><a href="#/hocsinh" class="btn sm ghost" style="margin-bottom:6px">${UI.icon('back', 16)} Học sinh</a>
        <h1>${UI.esc(h.ho_ten)}</h1><div class="sub">STT ${h.stt || '—'} · Tên gọi trong lớp: ${UI.esc(h.ten_goi)}</div></div>
        <div class="actions">${App.laGV() ? `<a class="btn sm" href="#/ketqua/hs/${id}">${UI.icon('chart', 15)} Kết quả học tập</a>` : ''}
          ${App.laBBT() ? `<button class="btn sm" data-ghi="tuyen_duong">${UI.icon('star', 15)} Tuyên dương</button><button class="btn sm" data-ghi="phe_binh">${UI.icon('alert', 15)} Phê bình</button>` : ''}</div></div>
      <div class="stat-grid"><div class="stat-box"><b style="color:var(--good)">${td.length}</b><span>lượt tuyên dương</span></div>
        <div class="stat-box"><b style="color:var(--bad)">${pb.length}</b><span>lượt phê bình</span></div></div>
      ${App.laGV() && h.tai_khoan ? `<div class="card" style="margin-top:12px"><div class="card-title" style="font-size:.95rem">${UI.icon('key', 17)} Tài khoản liên kết</div>
        ${h.tai_khoan.length ? h.tai_khoan.map(t => `<div class="small">${t.vai_tro === 'phuhuynh' ? 'Phụ huynh' : t.vai_tro === 'hocsinh' ? 'Học sinh' : 'Ban cán sự'}: <b>${UI.esc(t.username)}</b> — ${UI.esc(t.ho_ten)}${t.active ? '' : ' <span class="pill bad">đã khóa</span>'}</div>`).join('')
    : '<div class="muted small">Chưa có. Tạo ở Quản lý lớp → Tài khoản.</div>'}</div>` : ''}
      <div class="section">${Mau.khoiGhiNhan('tuyen_duong', td, { hienNgay: true })}</div>
      <div class="section">${Mau.khoiGhiNhan('phe_binh', pb, { hienNgay: true })}</div>`;
    root.querySelectorAll('[data-ghi]').forEach(b => b.onclick = () => Mau.formGhiNhan(b.dataset.ghi, null, null, () => App.taiLai(), [id]));
  },
};
