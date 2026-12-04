// 2 + 3. Nề nếp: tuyên dương và phê bình / kỷ luật
App.views.nenep = {
  async render(root, parts, q) {
    const tab = q.tab || 'tat_ca';
    const hs = q.hs || '';
    const con = App.conCuaToi();
    const ql = new URLSearchParams();
    if (tab === 'tuyen_duong' || tab === 'phe_binh') ql.set('loai', tab);
    if (hs) ql.set('hocsinh', hs);
    const laThongKe = tab === 'thong_ke';
    const [ds, tk] = await Promise.all([
      laThongKe ? Promise.resolve([]) : API.get(`/api/ghinhan?${ql}`),
      laThongKe ? API.get(`/api/ghinhan/thong-ke?tu=${q.tu || this.dauThang()}&den=${q.den || UI.homNay()}`) : Promise.resolve(null),
    ]);
    const hsList = App.laBBT() ? (App.lop.hoc_sinh || []) : con;
    const tabs = [['tat_ca', 'Tất cả'], ['tuyen_duong', 'Tuyên dương'], ['phe_binh', 'Phê bình']];
    if (App.laBBT()) tabs.push(['thong_ke', 'Thống kê']);
    const cd = App.lop.cai_dat;
    const ghiChuRiengTu = !App.laBBT() && cd.phe_binh_cong_khai !== '1'
      ? `<p class="muted small" style="margin:-4px 2px 12px">${UI.icon('shield', 13)} Phần phê bình chỉ hiện các lượt có ${App.me.vai_tro === 'hocsinh' ? 'bạn' : 'con mình'}; tên các bạn khác được ẩn.</p>` : '';

    let noiDung;
    if (laThongKe) {
      noiDung = this.bangThongKe(tk, q);
    } else {
      // Nhóm theo ngày giống cổng thông tin cũ
      const theoNgay = new Map();
      for (const g of ds) { if (!theoNgay.has(g.ngay)) theoNgay.set(g.ngay, []); theoNgay.get(g.ngay).push(g); }
      noiDung = ds.length ? [...theoNgay].map(([ngay, list]) => {
        const td = list.filter(g => g.loai === 'tuyen_duong');
        const pb = list.filter(g => g.loai === 'phe_binh');
        return `<div class="section"><div class="section-head"><h2>${UI.esc(UI.ngayDu(ngay))}</h2><a class="more" href="#/homnay?ngay=${ngay}">Xem ngày</a></div>
          ${td.length ? Mau.khoiGhiNhan('tuyen_duong', td) : ''}${pb.length ? Mau.khoiGhiNhan('phe_binh', pb) : ''}</div>`;
      }).join('') : `<div class="card">${UI.empty('Chưa có ghi nhận nào', 'star')}</div>`;
    }

    root.innerHTML = `
      <div class="page-head"><div><h1>Nề nếp</h1><div class="sub">Tuyên dương · Phê bình · Kỷ luật</div></div></div>
      <div class="toolbar">
        <div class="seg">${tabs.map(([k, t]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        ${!laThongKe && hsList.length > 1 ? `<select data-hs><option value="">Tất cả học sinh</option>${hsList.map(h => `<option value="${h.id}" ${String(h.id) === hs ? 'selected' : ''}>${UI.esc(h.ten_goi)}</option>`).join('')}</select>` : ''}
      </div>
      ${ghiChuRiengTu}
      ${noiDung}`;
    const go = (o) => {
      const p = new URLSearchParams({ ...q, ...o });
      for (const [k, v] of [...p]) if (!v) p.delete(k);
      location.hash = `#/nenep${p.toString() ? '?' + p : ''}`;
    };
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go({ tab: b.dataset.tab === 'tat_ca' ? '' : b.dataset.tab }));
    const s = root.querySelector('[data-hs]');
    if (s) s.onchange = () => go({ hs: s.value });
    const f = root.querySelector('[data-khoang]');
    if (f) f.onsubmit = (e) => { e.preventDefault(); go({ tu: f.tu.value, den: f.den.value }); };
    if (App.laBBT()) {
      App.fab('Ghi nhận', () => {
        const m = UI.modal({
          title: 'Ghi nhận mới', foot: false,
          body: `<div class="menu-grid"><button class="menu-tile" data-k="tuyen_duong"><span class="chip-ico good">${UI.icon('star', 18)}</span>Tuyên dương</button>
            <button class="menu-tile" data-k="phe_binh"><span class="chip-ico bad">${UI.icon('alert', 18)}</span>Phê bình / nhắc nhở</button></div>`,
        });
        m.body.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { m.close(); Mau.formGhiNhan(b.dataset.k, null, null, () => App.taiLai()); } };
      });
    }
  },

  dauThang() { return UI.homNay().slice(0, 8) + '01'; },

  bangThongKe(tk, q) {
    const tu = q.tu || this.dauThang();
    const den = q.den || UI.homNay();
    const tong = tk.reduce((a, h) => ({ td: a.td + h.tuyen_duong, pb: a.pb + h.phe_binh }), { td: 0, pb: 0 });
    return `<form class="toolbar" data-khoang><span class="small muted">Từ</span><input type="date" name="tu" value="${tu}"><span class="small muted">đến</span><input type="date" name="den" value="${den}"><button class="btn sm">Xem</button></form>
      <div class="stat-grid" style="margin-bottom:12px"><div class="stat-box"><b style="color:var(--good)">${tong.td}</b><span>lượt tuyên dương</span></div>
        <div class="stat-box"><b style="color:var(--bad)">${tong.pb}</b><span>lượt phê bình</span></div></div>
      <div class="card flush"><div class="table-wrap"><table class="score-table">
        <thead><tr><th>Học sinh</th><th>Tuyên dương</th><th>Phê bình</th><th>Nghiêm trọng</th></tr></thead>
        <tbody>${tk.map(h => `<tr><td><a href="#/hocsinh/${h.id}">${h.stt ? h.stt + '. ' : ''}${UI.esc(h.ho_ten)}</a></td>
          <td style="color:var(--good);font-weight:700">${h.tuyen_duong || ''}</td><td style="color:var(--bad);font-weight:700">${h.phe_binh || ''}</td>
          <td>${h.nghiem_trong ? `<span class="pill bad">${h.nghiem_trong}</span>` : ''}</td></tr>`).join('')}</tbody></table></div></div>
      <p class="muted small" style="margin-top:8px">Bảng này chỉ ban biên tập nhìn thấy. "Nghiêm trọng" = ghi sổ đầu bài hoặc kỷ luật.</p>`;
  },
};
