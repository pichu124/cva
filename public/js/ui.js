// Tiện ích giao diện dùng chung.
window.UI = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICONS = {
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-6h4v6"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9z"/><path d="M10.2 20a2 2 0 0 0 3.6 0"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9 2.9-6z"/>',
    alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    scale: '<path d="M12 3v18M7 21h10"/><path d="M5 7h14"/><path d="M5 7l-3 7a3 3 0 0 0 6 0L5 7zM19 7l-3 7a3 3 0 0 0 6 0l-3-7z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7M9 11h5"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18"/>',
    exam: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M9 3v2h6V3"/><path d="M8.5 12l2 2 4-4.5"/><path d="M8 17.5h8"/>',
    chart: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    settings: '<circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.15-1.44l2.1-1.62-2-3.46-2.46 1a7 7 0 0 0-2.49-1.44L13.5 2h-3l-.5 2.6a7 7 0 0 0-2.49 1.44l-2.46-1-2 3.46 2.1 1.62A7 7 0 0 0 5 12c0 .49.05.97.15 1.44l-2.1 1.62 2 3.46 2.46-1a7 7 0 0 0 2.49 1.44l.5 2.6h3l.5-2.6a7 7 0 0 0 2.49-1.44l2.46 1 2-3.46-2.1-1.62c.1-.47.15-.95.15-1.44z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
    check: '<path d="M4 12.5l5 5L20 7"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 12 2.5a7 7 0 0 1 7 7C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    shirt: '<path d="M8 3l-5 3 2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M16 7l3 3M18 5l2 2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    heart: '<path d="M12 20s-7-4.3-9.3-8.5C.8 8 2.7 4.5 6.2 4.5c2.2 0 3.8 1.2 4.8 3 1-1.8 2.6-3 4.8-3 3.5 0 5.4 3.5 3.5 7-2.3 4.2-9.3 8.5-9.3 8.5z"/>',
    print: '<path d="M6 9V2h12v7"/><rect x="2" y="9" width="20" height="9" rx="2"/><path d="M6 14h12v8H6z"/>',
    school: '<path d="M22 9L12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/><path d="M22 9v5"/>',
  };
  function icon(name, size = 20, stroke = 2) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`;
  }

  // ---- Ngày giờ theo giờ Việt Nam ----
  const homNay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const THU_NGAN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const d = (s) => { const [y, m, dd] = String(s).split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)); };
  const congNgay = (s, n) => { const x = d(s); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const soNgay = (tu, den) => Math.round((d(den) - d(tu)) / 86400e3);
  const dd = (s) => { const x = d(s); return `${String(x.getUTCDate()).padStart(2, '0')}/${String(x.getUTCMonth() + 1).padStart(2, '0')}`; };
  const ngayDu = (s) => { const x = d(s); return `${THU[x.getUTCDay()]}, ${dd(s)}/${x.getUTCFullYear()}`; };
  const thu = (s) => THU[d(s).getUTCDay()];
  const thuNgan = (s) => THU_NGAN[d(s).getUTCDay()];
  function tuongDoi(s) {
    const n = soNgay(homNay(), s);
    if (n === 0) return 'Hôm nay';
    if (n === 1) return 'Ngày mai';
    if (n === -1) return 'Hôm qua';
    if (n > 1 && n < 7) return `${n} ngày nữa`;
    if (n < -1 && n > -7) return `${-n} ngày trước`;
    return `${thu(s)}, ${dd(s)}`;
  }
  // Thời điểm SQLite (UTC "YYYY-MM-DD HH:MM:SS") → giờ Việt Nam
  function luc(s) {
    if (!s) return '';
    const t = new Date(String(s).replace(' ', 'T') + 'Z').getTime() + 7 * 3600e3;
    const x = new Date(t).toISOString();
    return `${x.slice(11, 16)} ${dd(x.slice(0, 10))}`;
  }

  // ---- Thông báo nhanh ----
  let toastTimer;
  function toast(msg, err = false, ms = 0) {
    document.querySelectorAll('.toast').forEach(t => t.remove());
    const t = document.createElement('div');
    t.className = 'toast' + (err ? ' err' : '');
    t.textContent = msg;
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), ms || (err ? 4200 : 2600));
  }
  const loi = (e) => toast(e && e.message ? e.message : 'Có lỗi xảy ra', true);

  // ---- Hộp thoại ----
  // truocKhiDong: hàm (có thể async) trả false để giữ hộp lại khi người dùng chạm nền tối,
  // bấm Esc hoặc dấu ×. Gọi m.close() trong mã thì luôn đóng.
  function modal({ title, body, foot, onClose, wide, truocKhiDong }) {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" ${wide ? 'style="max-width:860px"' : ''}>
      <div class="sheet-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="Đóng">${icon('x', 18)}</button></div>
      <div class="sheet-body"></div>
      ${foot !== false ? '<div class="sheet-foot"></div>' : ''}
    </div>`;
    const bodyEl = ov.querySelector('.sheet-body');
    if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);
    const footEl = ov.querySelector('.sheet-foot');
    if (footEl && foot) { if (typeof foot === 'string') footEl.innerHTML = foot; else footEl.appendChild(foot); }
    const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); if (onClose) onClose(); };
    let dangHoi = false;
    const thuDong = async () => {
      if (dangHoi) return;
      if (truocKhiDong) { dangHoi = true; try { if (await truocKhiDong() === false) return; } finally { dangHoi = false; } }
      close();
    };
    const trenCung = () => [...document.querySelectorAll('.overlay')].pop() === ov;
    const onKey = (e) => { if (e.key === 'Escape' && trenCung()) thuDong(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-close]')) thuDong(); });
    document.body.appendChild(ov);
    return { el: ov, body: bodyEl, foot: footEl, close };
  }

  function confirm(msg, { ok = 'Đồng ý', danger = false } = {}) {
    return new Promise((resolve) => {
      let done = false;
      const m = modal({
        title: 'Xác nhận',
        body: `<p>${esc(msg)}</p>`,
        foot: `<button class="btn" data-close>Hủy</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(ok)}</button>`,
        onClose: () => { if (!done) resolve(false); },
      });
      m.foot.querySelector('[data-ok]').onclick = () => { done = true; m.close(); resolve(true); };
    });
  }

  // ---- Trình dựng biểu mẫu ----
  // fields: [{ name, label, type, required, value, options:[{value,label}], placeholder, hint, quick:[...], row }]
  // Ô mật khẩu có nút "hiện" (con mắt) để phụ huynh kiểm tra mình gõ đúng chưa
  function oMatKhau(name, ac) {
    return `<div class="pw"><input type="password" name="${esc(name)}" autocomplete="${esc(ac)}" autocapitalize="none" autocorrect="off" spellcheck="false" required><button type="button" class="pw-eye" data-eye aria-label="Hiện mật khẩu">${icon('eye', 18)}</button></div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-eye]');
    if (!b) return;
    e.preventDefault();
    const inp = b.parentElement.querySelector('input');
    const hien = inp.type === 'password';
    inp.type = hien ? 'text' : 'password';
    b.classList.toggle('on', hien);
    b.setAttribute('aria-label', hien ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  });

  function fieldHtml(f) {
    const req = f.required ? ' <em>*</em>' : '';
    const v = f.value ?? '';
    const ph = f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : '';
    let input;
    switch (f.type) {
      case 'textarea':
        input = `<textarea name="${f.name}" rows="${f.rows || 4}"${ph}>${esc(v)}</textarea>`; break;
      case 'select':
        input = `<select name="${f.name}">${(f.options || []).map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`; break;
      case 'checkbox':
        return `<label class="check-line"><input type="checkbox" name="${f.name}" ${v ? 'checked' : ''}> ${esc(f.label)}</label>`;
      case 'students':
        return `<div class="field" data-students="${f.name}"><span>${esc(f.label)}${req}</span>
          <input class="picker-search" type="search" placeholder="Tìm tên…" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--line-strong);background:var(--surface)">
          <div class="picker"></div><div class="picker-count"></div></div>`;
      case 'password':
        input = oMatKhau(f.name, f.autocomplete || 'new-password'); break;
      default:
        input = `<input type="${f.type || 'text'}" name="${f.name}" value="${esc(v)}"${ph} ${f.type === 'number' ? 'step="any"' : ''} autocomplete="off">`;
    }
    const quick = f.quick && f.quick.length
      ? `<div class="quick">${f.quick.map(q => `<button type="button" data-quick="${f.name}" data-v="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : '';
    return `<label class="field"><span>${esc(f.label)}${req}</span>${input}${f.hint ? `<div class="hint">${esc(f.hint)}</div>` : ''}${quick}</label>`;
  }

  function buildForm(fields) {
    const form = document.createElement('form');
    form.autocomplete = 'off';
    let html = '';
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      if (f.row && fields[i + 1] && fields[i + 1].row) {
        html += `<div class="field-row">${fieldHtml(f)}${fieldHtml(fields[i + 1])}</div>`;
        i++;
      } else html += fieldHtml(f);
    }
    form.innerHTML = html;
    form.addEventListener('click', (e) => {
      const q = e.target.closest('[data-quick]');
      if (!q) return;
      const inp = form.elements[q.dataset.quick];
      if (inp.tagName === 'TEXTAREA' && inp.value.trim()) inp.value = inp.value.replace(/\s*$/, '') + '\n' + q.dataset.v;
      else inp.value = q.dataset.v;
      inp.dispatchEvent(new Event('input'));
    });
    // Bộ chọn học sinh
    const chon = {};
    for (const f of fields.filter(x => x.type === 'students')) {
      const wrap = form.querySelector(`[data-students="${f.name}"]`);
      const sel = new Set((f.value || []).map(Number));
      chon[f.name] = sel;
      const box = wrap.querySelector('.picker');
      const cnt = wrap.querySelector('.picker-count');
      const search = wrap.querySelector('.picker-search');
      const ve = () => {
        const k = boDau(search.value.trim().toLowerCase());
        box.innerHTML = (f.students || []).filter(h => !k || boDau(`${h.ten_goi} ${h.ho_ten}`.toLowerCase()).includes(k))
          .map(h => `<button type="button" class="${sel.has(h.id) ? 'on' : ''}" data-id="${h.id}" title="${esc(h.ho_ten)}">${esc(h.ten_goi)}</button>`).join('')
          || ((f.students || []).length
            ? '<span class="muted small">Không có tên phù hợp</span>'
            : '<span class="muted small">Danh sách lớp chưa có học sinh nào. Thêm các em ở Quản lý lớp → thẻ <b>Học sinh</b> trước, rồi quay lại gắn.</span>');
        cnt.textContent = sel.size ? `Đã chọn ${sel.size}: ${(f.students || []).filter(h => sel.has(h.id)).map(h => h.ten_goi).join(', ')}` : 'Chạm vào tên để chọn';
      };
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-id]');
        if (!b) return;
        const id = Number(b.dataset.id);
        if (sel.has(id)) sel.delete(id); else sel.add(id);
        ve();
      });
      search.addEventListener('input', ve);
      search.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
      ve();
    }
    form.giaTri = () => {
      const out = {};
      for (const f of fields) {
        if (f.type === 'students') out[f.name] = [...chon[f.name]];
        else if (f.type === 'checkbox') out[f.name] = form.elements[f.name].checked;
        else if (form.elements[f.name]) out[f.name] = form.elements[f.name].value;
      }
      return out;
    };
    return form;
  }

  // Hộp biểu mẫu: onSubmit(values) trả Promise; xong thì đóng
  function formModal({ title, fields, submitText = 'Lưu', onSubmit, extraFoot = '' }) {
    const form = buildForm(fields);
    const foot = document.createElement('div');
    foot.style.display = 'contents';
    foot.innerHTML = `${extraFoot}<button class="btn" type="button" data-close>Hủy</button><button class="btn primary" type="button" data-submit>${esc(submitText)}</button>`;
    // Đang gõ dở mà chạm nhầm ra ngoài: hỏi trước, không mất bài
    const goc = JSON.stringify(form.giaTri());
    const m = modal({ title, body: form, foot,
      truocKhiDong: () => JSON.stringify(form.giaTri()) === goc || confirm('Bỏ những gì vừa nhập?', { ok: 'Bỏ', danger: true }) });
    const btn = m.foot.querySelector('[data-submit]');
    const gui = async () => {
      btn.disabled = true;
      try {
        await onSubmit(form.giaTri(), m);
        m.close();
      } catch (e) { loi(e); } finally { btn.disabled = false; }
    };
    btn.onclick = gui;
    form.addEventListener('submit', (e) => { e.preventDefault(); gui(); });
    const first = form.querySelector('input:not([type=checkbox]):not(.picker-search), textarea, select');
    if (first && window.matchMedia('(min-width: 700px)').matches) setTimeout(() => first.focus(), 50);
    return m;
  }

  const boDau = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const viTat = (ten) => { const p = String(ten || '?').trim().split(/\s+/); return (p[p.length - 1] || '?').slice(0, 2); };

  function empty(text, ic = 'info') {
    return `<div class="empty">${icon(ic, 34, 1.6)}<div>${esc(text)}</div></div>`;
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Đã sao chép'); } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Đã sao chép'); } catch (e) { toast('Không sao chép được', true); }
      ta.remove();
    }
  }

  return { esc, icon, oMatKhau, homNay, congNgay, soNgay, dd, ngayDu, thu, thuNgan, tuongDoi, luc, toast, loi, modal, confirm, buildForm, formModal, empty, boDau, viTat, copy };
})();
