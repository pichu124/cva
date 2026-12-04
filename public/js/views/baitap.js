// 4. Nhắc và giao bài
App.views.baitap = {
  async render(root, parts, q) {
    const tab = q.tab || 'sap_toi';
    const mon = q.mon || '';
    const p = new URLSearchParams({ pham_vi: tab });
    if (mon) p.set('mon', mon);
    const ds = await API.get(`/api/baitap?${p}`);
    root.innerHTML = `
      <div class="page-head"><div><h1>Bài tập</h1><div class="sub">Nhắc việc và bài về nhà${App.conCuaToi().length ? ' · chạm ô vuông khi đã làm xong' : ''}</div></div></div>
      <div class="toolbar">
        <div class="seg"><button data-tab="sap_toi" class="${tab === 'sap_toi' ? 'on' : ''}">Cần làm</button><button data-tab="da_qua" class="${tab === 'da_qua' ? 'on' : ''}">Đã qua hạn</button></div>
        <select data-mon><option value="">Tất cả môn</option>${App.lop.mon_hoc.map(m => `<option value="${m.id}" ${String(m.id) === mon ? 'selected' : ''}>${UI.esc(m.ten)}</option>`).join('')}</select>
      </div>
      <div class="card">${ds.length ? ds.map(b => Mau.baiTap(b)).join('') : UI.empty(tab === 'sap_toi' ? 'Không có bài nào cần làm 🎉' : 'Chưa có bài nào', 'book')}</div>`;
    const go = (o) => { const x = new URLSearchParams({ ...q, ...o }); for (const [k, v] of [...x]) if (!v) x.delete(k); location.hash = `#/baitap?${x}`; };
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go({ tab: b.dataset.tab }));
    root.querySelector('[data-mon]').onchange = (e) => go({ mon: e.target.value });
    if (App.laBBT()) App.fab('Giao bài', () => Mau.formBaiTap(null, null, () => App.taiLai()));
  },
};
