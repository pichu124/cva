// 6. Kết quả học tập
App.views.ketqua = {
  async render(root, parts, q) {
    if (parts[0] === 'hs' && parts[1]) return this.cuaHocSinh(root, Number(parts[1]), q);
    if (App.laGV()) return q.tab === 'tong_hop' ? this.tongHop(root, q) : q.tab === 'nhan_xet' ? this.nhanXetLop(root, q) : this.nhapDiem(root, q);
    const con = App.conCuaToi();
    if (!con.length) { root.innerHTML = `<div class="card" style="margin-top:16px">${UI.empty('Tài khoản chưa gắn với học sinh nào', 'chart')}</div>`; return; }
    return this.cuaHocSinh(root, Number(q.hs) || con[0].id, q);
  },

  hk() { return App.lop.cai_dat.hoc_ky_hien_tai === '2' ? '2' : '1'; },
  so: (v) => (v === null || v === undefined || v === '' ? '' : typeof v === 'number' ? String(v).replace('.', ',') : v),

  async cuaHocSinh(root, id, q) {
    const hk = q.hk || this.hk();
    const d = await API.get(`/api/ketqua/hocsinh/${id}`);
    const con = App.conCuaToi();
    const so = this.so;
    const caNam = hk === 'cn';
    const mon = d.mon.filter(m => caNam || m.hk[hk].tx.length || m.hk[hk].gk !== null || m.hk[hk].ck !== null);
    const tbCell = (m, h) => (m.kieu === 'nhanxet' ? (m.hk[h].ck || '') : so(m.hk[h].tb));
    let bang;
    if (!mon.length) bang = UI.empty('Chưa có điểm trong học kỳ này', 'chart');
    else if (caNam) {
      bang = `<div class="table-wrap"><table class="score-table"><thead><tr><th>Môn</th><th>TB HK I</th><th>TB HK II</th><th>Cả năm</th></tr></thead><tbody>
        ${mon.map(m => `<tr><td>${UI.esc(m.ten)}</td><td>${tbCell(m, 1)}</td><td>${tbCell(m, 2)}</td><td class="tb">${so(m.ca_nam)}</td></tr>`).join('')}</tbody></table></div>`;
    } else {
      const dong = (m) => { const x = m.hk[hk]; return { tx: x.tx.map(so).join(' · ') || '—', gk: so(x.gk), ck: so(x.ck), tb: m.kieu === 'diem' ? so(x.tb) : '' }; };
      bang = `<div class="table-wrap"><table class="score-table responsive"><thead><tr><th>Môn</th><th>Thường xuyên</th><th>Giữa kỳ</th><th>Cuối kỳ</th><th>ĐTB môn</th></tr></thead><tbody>
        ${mon.map(m => { const r = dong(m); return `<tr><td>${UI.esc(m.ten)}${m.kieu === 'nhanxet' ? ' <span class="pill tiny">Đ/CĐ</span>' : ''}</td><td class="tx">${r.tx}</td><td>${r.gk}</td><td>${r.ck}</td><td class="tb">${r.tb}</td></tr>`; }).join('')}
        </tbody></table></div>
        <div class="score-cards">${mon.map(m => { const r = dong(m); return `<div class="subject-card"><div class="hd"><b>${UI.esc(m.ten)}${m.kieu === 'nhanxet' ? ' <span class="pill tiny">Đ/CĐ</span>' : ''}</b><span class="tbv">${r.tb || (m.kieu === 'diem' ? '<span class="muted small">chưa đủ điểm</span>' : '')}</span></div>
          <div class="mini"><div><span>Thường xuyên</span><b>${r.tx}</b></div><div><span>Giữa kỳ</span><b>${r.gk || '—'}</b></div><div><span>Cuối kỳ</span><b>${r.ck || '—'}</b></div></div></div>`; }).join('')}</div>`;
    }
    // Mỗi học kỳ hiện đúng nhận xét của học kỳ đó; Cả năm hiện nhận xét mới nhất
    const hkNx = caNam ? (d.nhan_xet[2] && d.nhan_xet[2].noi_dung ? 2 : 1) : Number(hk);
    const nx = d.nhan_xet[hkNx];
    root.innerHTML = `
      <div class="page-head">
        <div>${App.laGV() ? `<a href="#/hocsinh/${id}" class="btn sm ghost" style="margin-bottom:6px">${UI.icon('back', 16)} Hồ sơ</a>` : ''}
          <h1>Kết quả học tập</h1><div class="sub">${UI.esc(d.hoc_sinh.ho_ten)}</div></div>
      </div>
      <div class="toolbar">
        <div class="seg">${[['1', 'Học kỳ I'], ['2', 'Học kỳ II'], ['cn', 'Cả năm']].map(([k, t]) => `<button data-hk="${k}" class="${hk === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        ${con.length > 1 && !App.laGV() ? `<select data-hs>${con.map(h => `<option value="${h.id}" ${h.id === id ? 'selected' : ''}>${UI.esc(h.ten_goi)}</option>`).join('')}</select>` : ''}
      </div>
      <div class="card flush">${bang}</div>
      <p class="muted small" style="margin:8px 2px 0">${caNam ? 'Cả năm = (TB học kỳ I + 2 × TB học kỳ II) ÷ 3.' : 'Điểm trung bình môn: điểm giữa kỳ tính gấp đôi, cuối kỳ gấp ba so với mỗi điểm thường xuyên (theo Thông tư 22). Chỉ có điểm trung bình khi đã có đủ điểm thường xuyên, giữa kỳ và cuối kỳ.'} Môn có nhãn <b>Đ/CĐ</b> đánh giá bằng nhận xét: <b>Đ</b> = Đạt, <b>CĐ</b> = Chưa đạt. Ô “—” là chưa có điểm.</p>
      ${nx && nx.noi_dung ? `<div class="card" style="margin-top:14px"><div class="card-title"><span class="chip-ico pri">${UI.icon('edit', 17)}</span>Nhận xét học kỳ ${hkNx === 2 ? 'II' : 'I'} của cô chủ nhiệm</div><div class="pre">${UI.esc(nx.noi_dung)}</div></div>` : ''}
      ${App.laGV() && !caNam ? `<div class="card" style="margin-top:14px"><div class="card-title">Nhận xét học kỳ ${hk === '2' ? 'II' : 'I'} (cô chủ nhiệm)</div>
        <textarea data-nx rows="4" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--line-strong);background:var(--surface)">${UI.esc((d.nhan_xet[hk] || {}).noi_dung || '')}</textarea>
        <div style="margin-top:8px;text-align:right"><button class="btn primary sm" data-luu-nx>Lưu nhận xét</button></div></div>` : ''}`;
    const go = (o) => { const x = new URLSearchParams({ ...q, ...o }); location.hash = `#/ketqua${App.laGV() ? '/hs/' + id : ''}?${x}`; };
    root.querySelectorAll('[data-hk]').forEach(b => b.onclick = () => go({ hk: b.dataset.hk }));
    const s = root.querySelector('[data-hs]');
    if (s) s.onchange = () => go({ hs: s.value });
    const ln = root.querySelector('[data-luu-nx]');
    if (ln) ln.onclick = async () => {
      try { await API.put('/api/ketqua/nhanxet', { hocsinh_id: id, hk: Number(hk), noi_dung: root.querySelector('[data-nx]').value }); UI.toast('Đã lưu nhận xét'); } catch (e) { UI.loi(e); }
    };
  },

  tabsGV(tab) {
    return `<div class="seg">${[['', 'Nhập điểm'], ['nhan_xet', 'Nhận xét'], ['tong_hop', 'Tổng hợp lớp']]
      .map(([k, t]) => `<button data-gtab="${k}" class="${tab === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  },
  ganTabsGV(root, q) {
    root.querySelectorAll('[data-gtab]').forEach(b => b.onclick = () => {
      const x = new URLSearchParams({ hk: q.hk || this.hk() });
      if (b.dataset.gtab) x.set('tab', b.dataset.gtab); else if (q.mon) x.set('mon', q.mon);
      location.hash = `#/ketqua?${x}`;
    });
  },

  async nhapDiem(root, q) {
    const monHoc = App.lop.mon_hoc;
    if (!monHoc.length) { root.innerHTML = `<div class="card" style="margin-top:16px">${UI.empty('Chưa có môn học. Thêm môn trong Quản lý lớp.', 'chart')}</div>`; return; }
    const mon = q.mon || monHoc[0].id;
    const hk = q.hk || this.hk();
    const d = await API.get(`/api/ketqua/bang?mon=${mon}&hk=${hk}`);
    const nx = d.mon.kieu === 'nhanxet';
    let soCot = d.so_cot_tx;
    const so = this.so;

    const ve = () => {
      const cols = [...Array(soCot)].map((_, i) => ({ loai: 'tx', cot: i + 1, ten: `TX${i + 1}` }));
      cols.push({ loai: 'gk', cot: 1, ten: 'GK' }, { loai: 'ck', cot: 1, ten: 'CK' });
      root.querySelector('[data-grid]').innerHTML = `<table class="score-table entry-grid"><thead><tr><th>Học sinh</th>${cols.map(c => `<th>${c.ten}</th>`).join('')}${nx ? '' : '<th>TB</th>'}</tr></thead>
        <tbody>${d.hoc_sinh.map((h, r) => `<tr data-hs="${h.id}"><td class="nm">${h.stt ? h.stt + '. ' : ''}${UI.esc(h.ten_goi)}</td>
          ${cols.map((c, ci) => { const v = c.loai === 'tx' ? h.tx[c.cot] : h[c.loai]; return `<td><input class="grid-input" inputmode="${nx ? 'text' : 'decimal'}" data-r="${r}" data-c="${ci}" data-loai="${c.loai}" data-cot="${c.cot}" data-goc="${UI.esc(so(v))}" value="${UI.esc(so(v))}"></td>`; }).join('')}
          ${nx ? '' : `<td class="tb" data-tb>${so(h.tb)}</td>`}</tr>`).join('')}</tbody></table>`;
    };

    root.innerHTML = `
      <div class="page-head"><div><h1>Kết quả học tập</h1><div class="sub">Nhập điểm theo môn — chỉ cô chủ nhiệm nhập; phụ huynh chỉ xem được điểm của con mình</div></div></div>
      <div class="toolbar">${this.tabsGV('')}</div>
      <div class="toolbar">
        <select data-mon>${monHoc.map(m => `<option value="${m.id}" ${String(m.id) === String(mon) ? 'selected' : ''}>${UI.esc(m.ten)}</option>`).join('')}</select>
        <select data-hk><option value="1" ${hk === '1' ? 'selected' : ''}>Học kỳ I</option><option value="2" ${hk === '2' ? 'selected' : ''}>Học kỳ II</option></select>
        <button class="btn sm" data-them-cot>${UI.icon('plus', 15)} Thêm cột TX</button>
        <span class="spacer"></span>
        <button class="btn primary" data-luu>${UI.icon('check', 17)} Lưu điểm</button>
      </div>
      <p class="muted small" style="margin:-4px 2px 10px">${nx ? 'Môn đánh giá bằng nhận xét: nhập <b>Đ</b> (Đạt) hoặc <b>CĐ</b> (Chưa đạt).' : 'Điểm từ 0 đến 10, dùng dấu phẩy hoặc chấm. Có thể dán cả cột điểm từ Excel vào ô đầu tiên.'} Để trống = xóa điểm.</p>
      <div class="card flush"><div class="table-wrap entry-wrap" data-grid></div></div>`;
    ve();

    const tinhTB = (tr) => {
      if (nx) return;
      const v = (l) => [...tr.querySelectorAll(`input[data-loai="${l}"]`)].map(i => i.value.trim().replace(',', '.')).filter(x => x !== '').map(Number);
      const tx = v('tx'); const gk = v('gk')[0]; const ck = v('ck')[0];
      const ok = tx.length && gk !== undefined && ck !== undefined && [...tx, gk, ck].every(x => x >= 0 && x <= 10);
      tr.querySelector('[data-tb]').textContent = ok ? String(Math.round((tx.reduce((a, b) => a + b, 0) + 2 * gk + 3 * ck) / (tx.length + 5) * 10) / 10).replace('.', ',') : '';
    };
    const hopLe = (val) => {
      const s = val.trim();
      if (!s) return true;
      if (nx) return ['Đ', 'D', 'CĐ', 'CD'].includes(s.toUpperCase());
      const n = Number(s.replace(',', '.'));
      return Number.isFinite(n) && n >= 0 && n <= 10;
    };
    const grid = root.querySelector('[data-grid]');
    grid.addEventListener('input', (e) => {
      const i = e.target.closest('input');
      if (!i) return;
      i.classList.toggle('err', !hopLe(i.value));
      tinhTB(i.closest('tr'));
    });
    // Enter / mũi tên lên xuống để đi dọc cột
    grid.addEventListener('keydown', (e) => {
      const i = e.target.closest('input');
      if (!i) return;
      const r = Number(i.dataset.r) + (e.key === 'Enter' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0);
      if (r === Number(i.dataset.r)) return;
      const n = grid.querySelector(`input[data-r="${r}"][data-c="${i.dataset.c}"]`);
      if (n) { e.preventDefault(); n.focus(); n.select(); }
    });
    // Dán cả khối từ Excel: dòng → xuống, tab → sang phải
    grid.addEventListener('paste', (e) => {
      const i = e.target.closest('input');
      const text = (e.clipboardData || window.clipboardData).getData('text');
      if (!i || !/[\n\t]/.test(text.trim())) return;
      e.preventDefault();
      text.replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach((line, dr) => line.split('\t').forEach((val, dc) => {
        const n = grid.querySelector(`input[data-r="${Number(i.dataset.r) + dr}"][data-c="${Number(i.dataset.c) + dc}"]`);
        if (n) { n.value = val.trim(); n.classList.toggle('err', !hopLe(n.value)); tinhTB(n.closest('tr')); }
      }));
    });

    // Đổi môn / học kỳ / sang trang khác khi còn ô chưa lưu: hỏi trước
    const chuaLuu = () => [...grid.querySelectorAll('input')].filter(i => i.value.trim() !== (i.dataset.goc || '')).length;
    App.chanRoi = () => { const n = chuaLuu(); return n ? `Còn ${n} ô điểm chưa lưu. Rời đi sẽ mất các điểm này. Vẫn rời đi?` : ''; };
    const go = (o, sel, cu) => {
      const hoi = App.chanRoi();
      if (hoi && !window.confirm(hoi)) { sel.value = cu; return; }
      App.chanRoi = null;
      location.hash = `#/ketqua?${new URLSearchParams({ mon, hk, ...o })}`;
    };
    root.querySelector('[data-mon]').onchange = (e) => go({ mon: e.target.value }, e.target, mon);
    root.querySelector('[data-hk]').onchange = (e) => go({ hk: e.target.value }, e.target, hk);
    root.querySelector('[data-them-cot]').onclick = () => {
      // giữ phần đang nhập
      for (const i of grid.querySelectorAll('input')) {
        const h = d.hoc_sinh[Number(i.dataset.r)];
        const v = i.value.trim() === '' ? null : i.value.trim();
        if (i.dataset.loai === 'tx') h.tx[i.dataset.cot] = v; else h[i.dataset.loai] = v;
      }
      soCot++;
      ve();
      [...grid.querySelectorAll('tr[data-hs]')].forEach(tinhTB);
    };
    this.ganTabsGV(root, q);
    root.querySelector('[data-luu]').onclick = async (e) => {
      const btn = e.currentTarget;
      const inputs = [...grid.querySelectorAll('input')];
      if (inputs.some(i => !hopLe(i.value))) return UI.toast('Có ô điểm không hợp lệ (tô đỏ)', true);
      const diem = inputs.filter(i => i.value.trim() !== (i.dataset.goc || '')).map(i => ({
        hocsinh_id: Number(i.closest('tr').dataset.hs), loai: i.dataset.loai, cot: Number(i.dataset.cot), gia_tri: i.value.trim(),
      }));
      if (!diem.length) return UI.toast('Không có thay đổi');
      btn.disabled = true;
      try {
        const r = await API.put('/api/ketqua/bang', { mon: Number(mon), hk: Number(hk), diem });
        UI.toast(`Đã lưu ${diem.length} ô điểm`);
        inputs.forEach(i => { i.dataset.goc = i.value.trim(); });
        void r;
      } catch (err) { UI.loi(err); } finally { btn.disabled = false; }
    };
  },

  // Nhận xét học kỳ của cả lớp trên một trang: gõ lần lượt từng em, bấm Lưu một lần
  async nhanXetLop(root, q) {
    const hk = q.hk === '2' || q.hk === '1' ? q.hk : this.hk();
    const ds = await API.get(`/api/ketqua/nhanxet-lop?hk=${hk}`);
    const daCo = ds.filter(h => h.noi_dung).length;
    root.innerHTML = `
      <div class="page-head"><div><h1>Kết quả học tập</h1><div class="sub">Nhận xét học kỳ của cô chủ nhiệm — mỗi phụ huynh chỉ thấy nhận xét của con mình</div></div></div>
      <div class="toolbar">${this.tabsGV('nhan_xet')}</div>
      <div class="toolbar">
        <select data-hk><option value="1" ${hk === '1' ? 'selected' : ''}>Học kỳ I</option><option value="2" ${hk === '2' ? 'selected' : ''}>Học kỳ II</option></select>
        <span class="muted small" data-dem>${daCo}/${ds.length} em đã có nhận xét</span>
        <span class="spacer"></span>
        <button class="btn primary" data-luu>${UI.icon('check', 17)} Lưu nhận xét</button>
      </div>
      ${ds.length ? `<div class="card flush">${ds.map(h => `<div class="nx-dong">
          <label for="nx-${h.id}"><b>${h.stt ? h.stt + '. ' : ''}${UI.esc(h.ho_ten)}</b> <a class="small" href="#/ketqua/hs/${h.id}?hk=${hk}">Xem điểm</a></label>
          <textarea id="nx-${h.id}" data-hs="${h.id}" rows="2" placeholder="Nhận xét học kỳ ${hk === '2' ? 'II' : 'I'}…">${UI.esc(h.noi_dung)}</textarea>
        </div>`).join('')}</div>
        <div style="text-align:right;margin-top:10px"><button class="btn primary" data-luu>${UI.icon('check', 17)} Lưu nhận xét</button></div>`
      : `<div class="card">${UI.empty('Chưa có học sinh', 'users')}</div>`}`;
    const os = [...root.querySelectorAll('textarea[data-hs]')];
    os.forEach(o => { o.dataset.goc = o.value; });
    // Ô tự cao theo nội dung
    const caoLen = (o) => { o.style.height = 'auto'; o.style.height = `${o.scrollHeight + 2}px`; };
    os.forEach(o => { caoLen(o); o.addEventListener('input', () => caoLen(o)); });
    const doi = () => os.filter(o => o.value.trim() !== o.dataset.goc.trim());
    App.chanRoi = () => { const n = doi().length; return n ? `Còn ${n} nhận xét chưa lưu. Rời đi sẽ mất. Vẫn rời đi?` : ''; };
    root.querySelector('[data-hk]').onchange = (e) => {
      const hoi = App.chanRoi();
      if (hoi && !window.confirm(hoi)) { e.target.value = hk; return; }
      App.chanRoi = null;
      location.hash = `#/ketqua?tab=nhan_xet&hk=${e.target.value}`;
    };
    root.querySelectorAll('[data-luu]').forEach(b => b.onclick = async () => {
      const thay = doi();
      if (!thay.length) return UI.toast('Không có thay đổi');
      try {
        await API.put('/api/ketqua/nhanxet-lop', { hk: Number(hk), ds: thay.map(o => ({ hocsinh_id: Number(o.dataset.hs), noi_dung: o.value })) });
        thay.forEach(o => { o.dataset.goc = o.value; });
        root.querySelector('[data-dem]').textContent = `${os.filter(o => o.value.trim()).length}/${os.length} em đã có nhận xét`;
        UI.toast(`Đã lưu ${thay.length} nhận xét`);
      } catch (e) { UI.loi(e); }
    });
    this.ganTabsGV(root, q);
  },

  async tongHop(root, q) {
    const hk = q.hk || this.hk();
    const d = await API.get(`/api/ketqua/tong-hop?hk=${hk}`);
    const so = this.so;
    root.innerHTML = `
      <div class="page-head"><div><h1>Kết quả học tập</h1><div class="sub">Điểm trung bình các môn của cả lớp — chỉ cô chủ nhiệm xem</div></div></div>
      <div class="toolbar">${this.tabsGV('tong_hop')}
        <select data-hk><option value="1" ${hk === '1' ? 'selected' : ''}>Học kỳ I</option><option value="2" ${hk === '2' ? 'selected' : ''}>Học kỳ II</option></select>
        <button class="btn sm" data-print>${UI.icon('print', 15)} In</button></div>
      <div class="card flush"><div class="table-wrap"><table class="score-table">
        <thead><tr><th>Học sinh</th>${d.mon.map(m => `<th>${UI.esc(m.ten)}</th>`).join('')}</tr></thead>
        <tbody>${d.hoc_sinh.map(h => `<tr><td class="nowrap"><a href="#/ketqua/hs/${h.id}?hk=${hk}">${h.stt ? h.stt + '. ' : ''}${UI.esc(h.ho_ten)}</a></td>
          ${d.mon.map(m => `<td>${so(h.tb[m.id])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
      <p class="muted small" style="margin-top:8px">Ô trống: chưa đủ điểm (cần ít nhất một điểm TX, điểm giữa kỳ và cuối kỳ). Bấm tên học sinh để xem chi tiết và ghi nhận xét.</p>`;
    root.querySelector('[data-hk]').onchange = (e) => { location.hash = `#/ketqua?tab=tong_hop&hk=${e.target.value}`; };
    this.ganTabsGV(root, q);
  },
};
