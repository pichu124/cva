// Trang chủ theo ngày: Thông báo · Tuyên dương · Phê bình · Bài tập — giống mỗi tab ngày của cổng thông tin cũ.
App.views.homnay = {
  async render(root, parts, q) {
    const ngay = q.ngay || UI.homNay();
    const d = await API.get(`/api/homnay?ngay=${encodeURIComponent(ngay)}`);
    const laHomNay = d.ngay === d.hom_nay;
    const me = App.me;
    const tenGoi = me.ho_ten.split(' ').slice(-1)[0];
    const chao = (() => { const h = new Date(Date.now() + 7 * 3600e3).getUTCHours(); return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'; })();

    let hero = '';
    if (d.tom_tat_con && d.tom_tat_con.length) {
      hero = d.tom_tat_con.map(c => `<div class="hero">
        <p>${chao}${me.vai_tro === 'phuhuynh' ? ', phụ huynh em' : ','}</p>
        <h2>${UI.esc(c.ho_ten)}</h2>
        <div class="stats">
          <a class="stat" href="#/nenep?hs=${c.id}"><b>${c.tuyen_duong_tuan}</b><span>Tuyên dương tuần này</span></a>
          <a class="stat" href="#/nenep?hs=${c.id}"><b>${c.phe_binh_tuan}</b><span>Phê bình tuần này</span></a>
          <a class="stat" href="#/baitap"><b>${c.bai_chua_xong}</b><span>Bài chưa đánh dấu xong</span></a>
        </div>
        ${d.cho_duyet ? `<a href="#/duyet" class="pill" style="margin-top:10px;background:rgba(255,255,255,.2);color:#fff;border:none">${UI.icon('shield', 13)} ${d.cho_duyet} bài chờ duyệt</a>` : ''}</div>`).join('');
    } else {
      hero = `<div class="hero"><p>${chao},</p><h2>${UI.esc(me.vai_tro === 'gvcn' ? me.ho_ten : tenGoi)} 👋</h2>
        <p style="margin-top:4px">${App.laBBT() ? 'Hôm nay lớp mình có gì mới? Bấm “Đăng mới” để cập nhật cho phụ huynh.' : ''}</p>
        ${d.cho_duyet ? `<a href="#/duyet" class="pill" style="margin-top:10px;background:rgba(255,255,255,.2);color:#fff;border:none">${UI.icon('shield', 13)} ${d.cho_duyet} bài chờ duyệt</a>` : ''}</div>`;
    }

    const coNoiDung = d.bang_tin.length || d.tuyen_duong.length || d.phe_binh.length || d.bai_tap.length;
    root.dataset.ngay = d.ngay;
    root.innerHTML = `
      ${laHomNay ? hero : ''}
      <div class="day-nav">
        <button class="icon-btn" data-nav="${d.ngay_truoc || ''}" ${d.ngay_truoc ? '' : 'disabled style="opacity:.4"'} aria-label="Ngày trước">${UI.icon('left', 20)}</button>
        <label class="d" style="cursor:pointer;position:relative">
          <div class="big">${UI.esc(UI.thu(d.ngay))}, ${UI.dd(d.ngay)}</div>
          <div class="lab">${laHomNay ? 'Hôm nay' : UI.esc(UI.tuongDoi(d.ngay))} · bấm để chọn ngày</div>
          <input type="date" value="${d.ngay}" data-pick>
        </label>
        <button class="icon-btn" data-nav="${d.ngay_sau || ''}" ${d.ngay_sau ? '' : 'disabled style="opacity:.4"'} aria-label="Ngày sau">${UI.icon('right', 20)}</button>
      </div>
      ${!laHomNay ? `<div class="center" style="margin-top:8px"><a href="#/homnay" class="small" style="font-weight:600">← Về hôm nay</a></div>` : ''}

      ${d.ghim.length && laHomNay ? `<div class="section">${d.ghim.map(b => Mau.thongBao(b)).join('')}</div>` : ''}

      <div class="section">
        <div class="section-head"><span class="chip-ico info">${UI.icon('megaphone', 17)}</span><h2>Thông báo</h2><span class="count">${d.bang_tin.length || ''}</span>
          ${App.laBBT() ? `<button class="btn sm ghost more no-print" data-new="bangtin">${UI.icon('plus', 16)} Đăng</button>` : ''}</div>
        ${d.bang_tin.length ? d.bang_tin.map(b => Mau.thongBao(b)).join('') : `<div class="card muted small">Không có thông báo trong ngày.</div>`}
      </div>

      <div class="section">
        <div class="section-head"><span class="chip-ico pri">${UI.icon('book', 17)}</span><h2>Bài tập & nhắc việc</h2><span class="count">${d.bai_tap.length || ''}</span>
          ${App.laBBT() ? `<button class="btn sm ghost more no-print" data-new="baitap">${UI.icon('plus', 16)} Giao bài</button>` : ''}</div>
        <div class="card">${d.bai_tap.length ? d.bai_tap.map(b => Mau.baiTap(b, { hienNgay: false })).join('') : '<div class="muted small">Không có bài tập mới trong ngày.</div>'}</div>
      </div>

      <div class="section">${Mau.khoiGhiNhan('tuyen_duong', d.tuyen_duong, { them: App.laBBT() })}</div>
      <div class="section">${Mau.khoiGhiNhan('phe_binh', d.phe_binh, { them: App.laBBT() })}</div>

      ${laHomNay && (d.han_nop_sap_toi.length || d.lich_thi_sap_toi.length) ? `
      <div class="section">
        <div class="section-head"><span class="chip-ico warn">${UI.icon('clock', 17)}</span><h2>Sắp tới</h2></div>
        ${d.lich_thi_sap_toi.length ? `<div class="card"><div class="card-title" style="font-size:.95rem">${UI.icon('exam', 18)} Lịch kiểm tra 3 tuần tới <a class="small" href="#/lichthi" style="margin-left:auto">Tất cả</a></div>${d.lich_thi_sap_toi.map(l => Mau.lichThi(l, { congCu: false })).join('')}</div>` : ''}
        ${d.han_nop_sap_toi.length ? `<div class="card"><div class="card-title" style="font-size:.95rem">${UI.icon('book', 18)} Hạn nộp trong 7 ngày <a class="small" href="#/baitap" style="margin-left:auto">Tất cả</a></div>${d.han_nop_sap_toi.map(b => Mau.baiTap(b, { congCu: false })).join('')}</div>` : ''}
      </div>` : ''}

      ${coNoiDung && App.laBBT() ? `<div class="center no-print" style="margin-top:18px"><button class="btn" data-copy>${UI.icon('copy', 16)} Sao chép tóm tắt ngày (gửi Zalo)</button>
        <p class="muted small" style="margin-top:6px">Chỉ chép bài đã đăng; phê bình đang để riêng tư thì chỉ ghi số lượt, không ghi tên.</p></div>` : ''}
    `;

    const di = (n) => { location.hash = n === UI.homNay() ? '#/homnay' : `#/homnay?ngay=${n}`; };
    root.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => b.dataset.nav && di(b.dataset.nav));
    const pick = root.querySelector('[data-pick]');
    pick.onchange = () => pick.value && di(pick.value);
    root.querySelector('.day-nav .d').onclick = (e) => { if (e.target !== pick) { e.preventDefault(); try { pick.showPicker(); } catch (_) { pick.click(); } } };
    const taiLai = () => App.taiLai();
    root.querySelectorAll('[data-new]').forEach(b => b.onclick = () => (b.dataset.new === 'bangtin' ? Mau.formBangTin(null, d.ngay, taiLai) : Mau.formBaiTap(null, d.ngay, taiLai)));
    const cp = root.querySelector('[data-copy]');
    if (cp) cp.onclick = () => UI.copy(Mau.vanBanNgay(d));
    if (laHomNay) TB.veMoi(root);
    if (App.laBBT()) App.fab('Đăng mới', () => Mau.chonLoaiDang(d.ngay, taiLai));
  },
};
