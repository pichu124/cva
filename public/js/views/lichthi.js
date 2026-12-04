// 5. Lịch thi và kiểm tra
App.views.lichthi = {
  async render(root, parts, q) {
    const tab = q.tab || 'sap_toi';
    const ds = await API.get(`/api/lichthi?pham_vi=${tab}`);
    // Nhóm theo tuần
    const nhom = new Map();
    for (const l of ds) {
      const d = new Date(`${l.ngay}T00:00:00Z`);
      const thu = d.getUTCDay() || 7;
      const dau = UI.congNgay(l.ngay, 1 - thu);
      if (!nhom.has(dau)) nhom.set(dau, []);
      nhom.get(dau).push(l);
    }
    const tenTuan = (dau) => {
      const n = UI.soNgay(UI.congNgay(UI.homNay(), 1 - (new Date(`${UI.homNay()}T00:00:00Z`).getUTCDay() || 7)), dau) / 7;
      const nhan = n === 0 ? 'Tuần này' : n === 1 ? 'Tuần sau' : n === -1 ? 'Tuần trước' : '';
      return `${nhan ? nhan + ' · ' : ''}${UI.dd(dau)} – ${UI.dd(UI.congNgay(dau, 6))}`;
    };
    root.innerHTML = `
      <div class="page-head"><div><h1>Lịch thi & kiểm tra</h1><div class="sub">Ngày giờ, phạm vi ôn tập của từng bài kiểm tra</div></div></div>
      <div class="toolbar"><div class="seg"><button data-tab="sap_toi" class="${tab === 'sap_toi' ? 'on' : ''}">Sắp tới</button><button data-tab="da_qua" class="${tab === 'da_qua' ? 'on' : ''}">Đã qua</button></div></div>
      ${ds.length ? [...nhom].map(([dau, list]) => `<div class="section"><div class="section-head"><h2>${UI.esc(tenTuan(dau))}</h2><span class="count">${list.length} bài</span></div>
        <div class="card">${list.map(l => Mau.lichThi(l)).join('')}</div></div>`).join('')
    : `<div class="card">${UI.empty(tab === 'sap_toi' ? 'Chưa có lịch kiểm tra sắp tới' : 'Chưa có bài kiểm tra nào', 'exam')}</div>`}`;
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { location.hash = `#/lichthi?tab=${b.dataset.tab}`; });
    if (App.laBBT()) App.fab('Thêm lịch', () => Mau.formLichThi(null, () => App.taiLai()));
  },
};
