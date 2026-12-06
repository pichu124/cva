// Quản lý lớp — chỉ giáo viên chủ nhiệm
App.views.quanly = {
  async render(root, parts, q) {
    if (!App.laGV()) throw new Error('Chỉ giáo viên chủ nhiệm vào được mục này');
    const tab = q.tab || 'lop';
    const tabs = [['lop', 'Cài đặt'], ['hocsinh', 'Học sinh'], ['taikhoan', 'Tài khoản'], ['monhoc', 'Môn học']];
    root.innerHTML = `
      <div class="page-head"><div><h1>Quản lý lớp</h1><div class="sub">Danh sách học sinh, tài khoản phụ huynh, môn học và quyền riêng tư</div></div></div>
      <div class="toolbar"><div class="seg">${tabs.map(([k, t]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div data-body><div class="loading">Đang tải</div></div>`;
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { location.hash = `#/quanly?tab=${b.dataset.tab}`; });
    const body = root.querySelector('[data-body]');
    if (tab !== 'hocsinh') this._vuaThem = null; // nút Hoàn tác chỉ còn khi vẫn ở thẻ Học sinh
    await this[tab](body);
  },

  // ---------- Thông tin lớp & cài đặt ----------
  async lop(el) {
    const cd = App.lop.cai_dat;
    const form = UI.buildForm([
      { name: 'ten_lop', label: 'Tên lớp', value: cd.ten_lop, row: true },
      { name: 'khoa', label: 'Khóa', value: cd.khoa, row: true },
      { name: 'truong', label: 'Trường', value: cd.truong, row: true },
      { name: 'nam_hoc', label: 'Năm học', value: cd.nam_hoc, row: true },
      { name: 'gvcn', label: 'Giáo viên chủ nhiệm', value: cd.gvcn },
      { name: 'phu_trach', label: 'Người phụ trách cổng thông tin', value: cd.phu_trach, row: true, placeholder: 'Để trống nếu không có',
        hint: 'Chỉ để hiện tên ở trang Giới thiệu lớp.' },
      { name: 'kiem_duyet', label: 'Người kiểm duyệt bài', value: cd.kiem_duyet, row: true, placeholder: 'Để trống nếu không có',
        hint: 'Chỉ để hiện tên ở trang Giới thiệu lớp. Quyền duyệt bài cấp ở thẻ Tài khoản.' },
      { name: 'hoc_ky_hien_tai', label: 'Học kỳ hiện tại', type: 'select', value: cd.hoc_ky_hien_tai, options: [{ value: '1', label: 'Học kỳ I' }, { value: '2', label: 'Học kỳ II' }] },
      { name: 'loi_ngo', label: 'Lời ngỏ (hiện ở trang Giới thiệu lớp)', type: 'textarea', rows: 6, value: cd.loi_ngo },
    ]);
    const qr = UI.buildForm([
      { name: 'tuyen_duong_cong_khai', type: 'checkbox', label: 'Lời tuyên dương hiện cho cả lớp (phụ huynh, học sinh đều thấy)', value: cd.tuyen_duong_cong_khai === '1' },
      { name: 'phe_binh_cong_khai', type: 'checkbox', label: 'Phê bình hiện cho cả lớp (tắt = mỗi phụ huynh chỉ thấy phê bình của con mình)', value: cd.phe_binh_cong_khai === '1' },
      { name: 'can_duyet', type: 'checkbox', label: 'Bài của ban cán sự phải được duyệt mới hiện với phụ huynh (trừ ban cán sự được cô cấp quyền kiểm duyệt: bài của họ đăng thẳng)', value: cd.can_duyet === '1' },
    ]);
    const tb = UI.buildForm([
      { name: 'push_nhac_toi', type: 'checkbox', label: 'Buổi tối nhắc phụ huynh, học sinh những bài phải nộp và bài kiểm tra của ngày hôm sau', value: cd.push_nhac_toi === '1' },
      { name: 'push_gio_nhac', label: 'Giờ nhắc', type: 'time', value: cd.push_gio_nhac, row: true },
      { name: 'yen_lang', type: 'checkbox', label: 'Giờ yên lặng: tin đăng buổi khuya được giữ lại, sáng mới báo', value: !!(cd.push_yen_tu && cd.push_yen_den) },
      { name: 'push_yen_tu', label: 'Yên lặng từ', type: 'time', value: cd.push_yen_tu || '22:00', row: true },
      { name: 'push_yen_den', label: 'đến', type: 'time', value: cd.push_yen_den || '06:00', row: true },
    ]);
    el.innerHTML = `<div class="card"><div class="card-title">Thông tin lớp</div><div data-f1></div><div style="text-align:right"><button class="btn primary" data-luu1>Lưu thông tin</button></div></div>
      <div class="card"><div class="card-title"><span class="chip-ico pri">${UI.icon('shield', 17)}</span>Quyền riêng tư & kiểm duyệt</div><div data-f2></div>
        <p class="muted small">Kết quả học tập luôn riêng tư: phụ huynh / học sinh chỉ xem được điểm của chính mình. Ban cán sự không xem được điểm.</p>
        <div style="text-align:right;margin-top:10px"><button class="btn primary" data-luu2>Lưu cài đặt</button></div></div>
      <div class="card"><div class="card-title"><span class="chip-ico pri">${UI.icon('bell', 17)}</span>Thông báo trên điện thoại</div>
        <p class="muted small" style="margin-bottom:8px">Bài vừa đăng (hoặc vừa được duyệt) sẽ báo cho cả lớp; tuyên dương, phê bình chỉ báo cho gia đình em có tên; bài chờ duyệt chỉ báo cho người kiểm duyệt. Xem ai đã bật ở thẻ <b>Tài khoản</b>.</p>
        <div data-f3></div>
        <div style="text-align:right;margin-top:10px"><button class="btn primary" data-luu3>Lưu cài đặt thông báo</button></div></div>`;
    el.querySelector('[data-f1]').appendChild(form);
    el.querySelector('[data-f2]').appendChild(qr);
    el.querySelector('[data-f3]').appendChild(tb);
    // Nút nào cũng lưu cả ba thẻ: sửa ở thẻ này rồi bấm Lưu ở thẻ kia không bị mất
    const luu = async (msg) => {
      const v2 = qr.giaTri();
      const v3 = tb.giaTri();
      const v = {
        ...form.giaTri(),
        tuyen_duong_cong_khai: v2.tuyen_duong_cong_khai ? '1' : '0', phe_binh_cong_khai: v2.phe_binh_cong_khai ? '1' : '0', can_duyet: v2.can_duyet ? '1' : '0',
        push_nhac_toi: v3.push_nhac_toi ? '1' : '0', push_gio_nhac: v3.push_gio_nhac || '19:30',
        push_yen_tu: v3.yen_lang ? (v3.push_yen_tu || '22:00') : '', push_yen_den: v3.yen_lang ? (v3.push_yen_den || '06:00') : '',
      };
      if (!String(v.ten_lop || '').trim()) return UI.toast('Tên lớp không được để trống', true);
      try { await API.put('/api/lop/cai-dat', v); await App.taiLaiLop(); UI.toast(msg); App.taiLai(); } catch (e) { UI.loi(e); }
    };
    el.querySelector('[data-luu1]').onclick = () => luu('Đã lưu');
    el.querySelector('[data-luu2]').onclick = () => luu('Đã lưu');
    el.querySelector('[data-luu3]').onclick = () => luu('Đã lưu');
  },

  // ---------- Học sinh ----------
  async hocsinh(el) {
    const ds = await API.get('/api/hocsinh');
    const vuaThem = this._vuaThem && this._vuaThem.ids.length ? this._vuaThem : null;
    el.innerHTML = `
      ${vuaThem ? `<div class="notice-bar" style="margin:0 0 12px">${UI.icon('checkCircle', 18)}<div class="grow small">Vừa thêm <b>${vuaThem.ids.length}</b> học sinh. Nhầm danh sách?</div>
        <button class="btn sm" data-hoan-tac>${UI.icon('back', 15)} Hoàn tác</button></div>` : ''}
      <div class="card"><div class="card-title">Thêm học sinh</div>
        <p class="small muted" style="margin-bottom:8px">Dán danh sách từ Excel / Zalo, <b>mỗi dòng một bạn</b> (cột số thứ tự, ngày sinh… sẽ tự bỏ). Bấm <b>Xem trước</b> để kiểm tra họ tên và sửa tên gọi trước khi thêm.</p>
        <textarea data-ds rows="6" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--line-strong);background:var(--surface)" placeholder="1&#9;Nguyễn Văn An&#10;2&#9;Trần Thị Bình&#10;..."></textarea>
        <div style="text-align:right;margin-top:8px"><button class="btn primary" data-xem>${UI.icon('eye', 16)} Xem trước</button></div></div>
      ${ds.length ? `<div class="section-head" style="margin-top:16px"><h2>Danh sách lớp</h2><span class="count">${ds.length}</span>
          <button class="btn sm ghost more" data-chon-nhieu>${UI.icon('checkCircle', 15)} Chọn nhiều</button></div>` : ''}
      <div class="card flush" style="margin-top:${ds.length ? 0 : 12}px">
        ${ds.length ? ds.map(h => `<div class="list-item"><input type="checkbox" class="hs-chon hidden" data-chon="${h.id}" aria-label="Chọn ${UI.esc(h.ho_ten)}"><div class="avatar">${h.stt || ''}</div>
          <div class="grow"><div class="t">${UI.esc(h.ho_ten)}</div><div class="s">Tên gọi: ${UI.esc(h.ten_goi)}${h.ghi_chu ? ' · ' + UI.esc(h.ghi_chu) : ''} · ${h.tai_khoan.length} tài khoản</div></div>
          <button class="btn sm ghost" data-sua="${h.id}">${UI.icon('edit', 15)}</button></div>`).join('') : UI.empty('Chưa có học sinh — dán danh sách ở trên để bắt đầu', 'users')}
      </div>
      <div class="thanh-chon card hidden" data-thanh-chon><span class="grow small" data-so-chon>Chưa chọn em nào</span>
        <button class="btn sm" data-bo-chon>Thôi</button><button class="btn sm danger" data-an-nhieu>Chuyển lớp / thôi học</button></div>`;

    const xong = async (thongBao) => { if (thongBao) UI.toast(thongBao); await App.taiLaiLop(); App.taiLai(); };

    // Bước 1: xem trước — bảng họ tên + tên gọi sửa được, tên đã có trong lớp bị gạch
    el.querySelector('[data-xem]').onclick = async () => {
      let dong;
      try { dong = (await API.post('/api/hocsinh/xem-truoc', { danh_sach: el.querySelector('[data-ds]').value })).dong; } catch (e) { return UI.loi(e); }
      const moi = dong.filter(d => !d.trung);
      const m = UI.modal({
        title: `Xem trước: ${moi.length} học sinh mới`, wide: true,
        body: `<p class="small muted" style="margin-bottom:10px">Kiểm tra họ tên; sửa <b>tên gọi</b> (tên hiện trên danh sách tuyên dương / phê bình) cho đúng cách lớp vẫn gọi, nhất là tên kép như “Minh Anh”.${dong.length > moi.length ? ` Có <b>${dong.length - moi.length}</b> tên đã có trong lớp, sẽ bỏ qua.` : ''}</p>
          <div class="table-wrap"><table class="score-table xt-bang"><thead><tr><th>#</th><th>Họ và tên</th><th>Tên gọi</th></tr></thead><tbody>
          ${dong.map((d, i) => `<tr class="${d.trung ? 'trung' : ''}"><td>${i + 1}</td><td>${d.trung ? UI.esc(d.ho_ten) : `<input data-ht="${i}" value="${UI.esc(d.ho_ten)}">`}</td>
            <td>${d.trung ? '<span class="pill">đã có</span>' : `<input data-tg="${i}" value="${UI.esc(d.ten_goi)}">`}</td></tr>`).join('')}
          </tbody></table></div>`,
        foot: `<button class="btn" data-close>Quay lại sửa</button><button class="btn primary" data-them ${moi.length ? '' : 'disabled'}>${UI.icon('plus', 16)} Thêm ${moi.length} học sinh</button>`,
      });
      m.foot.querySelector('[data-them]').onclick = async (e) => {
        const ds2 = dong.map((d, i) => (d.trung ? null : {
          ho_ten: m.body.querySelector(`[data-ht="${i}"]`).value.trim(),
          ten_goi: m.body.querySelector(`[data-tg="${i}"]`).value.trim(),
        })).filter(x => x && x.ho_ten);
        if (ds2.some(x => !x.ten_goi)) return UI.toast('Còn bạn chưa có tên gọi', true);
        e.currentTarget.disabled = true;
        try {
          const r = await API.post('/api/hocsinh', { danh_sach: ds2 });
          this._vuaThem = { ids: r.ids };
          m.close();
          await xong(`Đã thêm ${r.them} học sinh`);
        } catch (err) { e.currentTarget.disabled = false; UI.loi(err); }
      };
    };

    // Hoàn tác lần thêm vừa rồi
    const ht = el.querySelector('[data-hoan-tac]');
    if (ht) ht.onclick = async () => {
      if (!await UI.confirm(`Bỏ ${vuaThem.ids.length} học sinh vừa thêm khỏi lớp?`, { ok: 'Hoàn tác', danger: true })) return;
      try {
        const r = await API.post('/api/hocsinh/hoan-tac', { ids: vuaThem.ids });
        this._vuaThem = null;
        await xong(r.an ? `Đã bỏ ${r.xoa + r.an} học sinh (${r.an} em đã có dữ liệu nên được ẩn, không xóa)` : `Đã bỏ ${r.xoa} học sinh vừa thêm`);
      } catch (e) { UI.loi(e); }
    };

    // Chọn nhiều em → chuyển lớp / thôi học một lần
    const thanh = el.querySelector('[data-thanh-chon]');
    const hop = [...el.querySelectorAll('[data-chon]')];
    const chon = () => hop.filter(c => c.checked).map(c => Number(c.dataset.chon));
    const capNhat = () => { const n = chon().length; el.querySelector('[data-so-chon]').textContent = n ? `Đã chọn ${n} em` : 'Chạm ô vuông để chọn'; };
    const cheDo = (bat) => {
      hop.forEach(c => { c.classList.toggle('hidden', !bat); if (!bat) c.checked = false; });
      thanh.classList.toggle('hidden', !bat); capNhat();
    };
    const cn = el.querySelector('[data-chon-nhieu]');
    if (cn) cn.onclick = () => cheDo(thanh.classList.contains('hidden'));
    hop.forEach(c => { c.onchange = capNhat; });
    el.querySelector('[data-bo-chon]').onclick = () => cheDo(false);
    el.querySelector('[data-an-nhieu]').onclick = async () => {
      const ids = chon();
      if (!ids.length) return UI.toast('Chưa chọn em nào', true);
      const ten = ds.filter(h => ids.includes(h.id)).map(h => h.ten_goi).join(', ');
      if (!await UI.confirm(`Ẩn ${ids.length} em khỏi danh sách lớp: ${ten}? Dữ liệu cũ vẫn giữ. Tài khoản phụ huynh / học sinh chỉ gắn với các em này sẽ bị khóa.`, { ok: `Ẩn ${ids.length} em`, danger: true })) return;
      try {
        const r = await API.post('/api/hocsinh/an-nhieu', { ids });
        await xong(`Đã ẩn ${r.an} em${r.khoa_tai_khoan ? ` và khóa ${r.khoa_tai_khoan} tài khoản` : ''}`);
      } catch (e) { UI.loi(e); }
    };

    el.querySelectorAll('[data-sua]').forEach(b => b.onclick = () => {
      const h = ds.find(x => x.id === Number(b.dataset.sua));
      const m = UI.formModal({
        title: 'Sửa thông tin học sinh',
        fields: [
          { name: 'ho_ten', label: 'Họ và tên', required: true, value: h.ho_ten },
          { name: 'ten_goi', label: 'Tên gọi trong lớp', required: true, value: h.ten_goi, hint: 'Tên hiện trên các danh sách tuyên dương / phê bình.', row: true },
          { name: 'stt', label: 'Số thứ tự', type: 'number', value: h.stt, row: true },
          { name: 'ghi_chu', label: 'Ghi chú riêng của cô', value: h.ghi_chu, hint: 'Chỉ cô thấy — ban cán sự, phụ huynh, học sinh không thấy.' },
        ],
        extraFoot: '<button class="btn danger" type="button" data-an style="margin-right:auto">Chuyển lớp / thôi học</button>',
        onSubmit: async (v) => { await API.put(`/api/hocsinh/${h.id}`, v); UI.toast('Đã lưu'); await App.taiLaiLop(); App.taiLai(); },
      });
      m.foot.querySelector('[data-an]').onclick = async () => {
        if (!await UI.confirm(`Ẩn ${h.ho_ten} khỏi danh sách lớp? Dữ liệu cũ vẫn được giữ. Tài khoản phụ huynh / học sinh chỉ gắn với em này sẽ bị khóa.`, { ok: 'Ẩn khỏi lớp', danger: true })) return;
        try {
          const r = await API.del(`/api/hocsinh/${h.id}`); m.close();
          UI.toast(r.khoa_tai_khoan ? `Đã ẩn và khóa ${r.khoa_tai_khoan} tài khoản` : 'Đã ẩn');
          await App.taiLaiLop(); App.taiLai();
        } catch (e) { UI.loi(e); }
      };
    });
  },

  // ---------- Tài khoản ----------
  async taikhoan(el) {
    const ds = await API.get('/api/taikhoan');
    const TEN = { gvcn: 'Giáo viên', bcs: 'Ban cán sự', phuhuynh: 'Phụ huynh', hocsinh: 'Học sinh' };
    const nhom = ['gvcn', 'bcs', 'phuhuynh', 'hocsinh'];
    el.innerHTML = `
      <div class="card"><div class="card-title">Cấp tài khoản</div>
        <p class="small muted" style="margin-bottom:10px">Mỗi gia đình có thể có hai tài khoản (bố và mẹ), mỗi tài khoản nhận một mật khẩu tạm; lần đầu đăng nhập sẽ phải tự đổi mật khẩu. Hãy in hoặc chụp lại danh sách ngay sau khi tạo — mật khẩu tạm chỉ hiện một lần.</p>
        <div class="row wrap">
          <button class="btn primary" data-hl="phuhuynh">${UI.icon('users', 16)} Tạo cho mọi phụ huynh chưa có</button>
          <button class="btn" data-thu-hai>${UI.icon('users', 16)} Tạo tài khoản thứ hai cho mỗi gia đình</button>
          <button class="btn" data-hl="hocsinh">${UI.icon('user', 16)} Tạo cho mọi học sinh chưa có</button>
          <button class="btn" data-mot>${UI.icon('plus', 16)} Tạo một tài khoản</button>
        </div></div>
      ${ds.length > 8 ? `<input type="search" data-tim placeholder="Tìm theo tên học sinh, họ tên, tên đăng nhập…" style="width:100%;padding:10px 13px;border-radius:12px;border:1px solid var(--line-strong);background:var(--surface);margin-top:12px">` : ''}
      ${nhom.map(v => { const list = ds.filter(u => u.vai_tro === v); return list.length ? `<div class="section"><div class="section-head"><h2>${TEN[v]}</h2><span class="count">${list.length}</span>${v === 'phuhuynh' || v === 'hocsinh' ? `<span class="muted small" style="margin-left:auto;display:inline-flex;align-items:center;gap:4px;white-space:nowrap" title="Số tài khoản đã bật thông báo trên ít nhất một máy">${UI.icon('bell', 13)} ${list.filter(u => u.so_may).length}/${list.length} bật thông báo</span>` : ''}</div>
        <div class="card flush">${list.map(u => `<div class="list-item" data-dong="${UI.esc(UI.boDau(`${u.ho_ten} ${u.username} ${u.hoc_sinh.map(h => h.ten_goi).join(' ')}`.toLowerCase()))}"><div class="avatar">${UI.esc(UI.viTat(u.ho_ten))}</div>
          <div class="grow"><div class="t">${UI.esc(u.ho_ten)} ${u.active ? '' : '<span class="pill bad">đã khóa</span>'} ${u.kiem_duyet ? '<span class="pill pri">kiểm duyệt</span>' : ''} ${(u.vai_tro === 'phuhuynh' || u.vai_tro === 'hocsinh') && !u.hoc_sinh.length ? '<span class="pill warn" title="Bấm bánh răng để chọn em trong danh sách lớp">chưa gắn học sinh</span>' : ''} ${u.so_may ? `<span class="pill good" title="Đã bật thông báo trên ${u.so_may} máy">${UI.icon('bell', 12)} ${u.so_may}</span>` : ''}</div>
            <div class="s">${UI.esc(u.username)}${u.hoc_sinh.length ? ' · ' + UI.esc(u.hoc_sinh.map(h => h.ten_goi).join(', ')) : ''}${u.phai_doi_mk ? ' · chưa đăng nhập lần đầu' : ''}</div></div>
          ${u.id !== App.me.id ? `<button class="btn sm ghost" data-tk="${u.id}">${UI.icon('settings', 15)}</button>` : '<span class="pill">Bạn</span>'}</div>`).join('')}</div></div>` : ''; }).join('')}`;

    // Mật khẩu tạm chỉ hiện MỘT lần: hộp này không đóng khi chạm nhầm ra ngoài / bấm Esc,
    // và hỏi lại trước khi đóng. Bản in là các phiếu cắt rời, mỗi gia đình một phiếu.
    const hienMatKhau = (title, rows) => {
      const cd = App.lop.cai_dat;
      const tinNhan = (r) => `${r.ten}\nĐịa chỉ: ${location.origin}\nTên đăng nhập: ${r.username}\nMật khẩu tạm: ${r.mk}\n(Lần đầu đăng nhập sẽ phải đổi mật khẩu)`;
      let daLuu = false;
      const m = UI.modal({
        title, wide: true,
        truocKhiDong: () => daLuu || UI.confirm('Cô đã in hoặc sao chép danh sách mật khẩu chưa? Đóng lại là không xem lại được nữa.', { ok: 'Đã lưu, đóng lại', danger: true }),
        body: `<p class="small muted no-print" style="margin-bottom:10px">Mật khẩu tạm chỉ hiện một lần. Bấm <b>In</b> để in phiếu cắt rời phát cho từng gia đình, hoặc bấm ${UI.icon('copy', 13)} ở từng dòng để sao chép tin nhắn gửi riêng qua Zalo.</p>
          <table class="cred-table no-print"><thead><tr><th>Học sinh / Họ tên</th><th>Tên đăng nhập</th><th>Mật khẩu tạm</th><th></th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr><td>${UI.esc(r.ten)}</td><td><code>${UI.esc(r.username)}</code></td><td><code>${UI.esc(r.mk)}</code></td><td><button class="btn sm ghost" data-cp1="${i}" aria-label="Sao chép">${UI.icon('copy', 14)}</button></td></tr>`).join('')}</tbody></table>
          <p class="small no-print" style="margin-top:12px">Địa chỉ đăng nhập: <b>${UI.esc(location.origin)}</b></p>
          <div class="phieu-in">${rows.map(r => `<div class="phieu">
            <div class="phieu-dau"><b>${UI.esc(cd.ten_lop || 'Cổng thông tin lớp')}</b>${cd.truong ? ` · ${UI.esc(cd.truong)}` : ''}</div>
            <div class="phieu-ten">${UI.esc(r.ten)}</div>
            <div>Địa chỉ: <b>${UI.esc(location.origin)}</b></div>
            <div>Tên đăng nhập: <b>${UI.esc(r.username)}</b> &nbsp; Mật khẩu tạm: <b>${UI.esc(r.mk)}</b></div>
            <div class="phieu-hd">Mở địa chỉ trên bằng trình duyệt điện thoại → đăng nhập → đặt mật khẩu mới. Nên "Thêm vào màn hình chính" và bật thông báo để nhận tin của lớp.</div>
          </div>`).join('')}</div>`,
        foot: `<button class="btn" data-cp>${UI.icon('copy', 15)} Sao chép tất cả</button><button class="btn primary" data-in-phieu>${UI.icon("print", 15)} In phiếu</button>`,
      });
      m.foot.querySelector('[data-cp]').onclick = () => { daLuu = true; UI.copy(rows.map(tinNhan).join('\n\n')); };
      m.foot.querySelector("[data-in-phieu]").onclick = () => { daLuu = true; window.print(); };
      m.body.querySelectorAll('[data-cp1]').forEach(b => b.onclick = () => UI.copy(tinNhan(rows[Number(b.dataset.cp1)])));
    };

    el.querySelectorAll('[data-hl]').forEach(b => b.onclick = async () => {
      const ten = b.dataset.hl === 'phuhuynh' ? 'phụ huynh' : 'học sinh';
      if (!await UI.confirm(`Tạo tài khoản ${ten} cho mọi học sinh chưa có?`, { ok: 'Tạo' })) return;
      try {
        const r = await API.post('/api/taikhoan/hang-loat', { vai_tro: b.dataset.hl });
        if (!r.tai_khoan.length) return UI.toast(`Mọi học sinh đều đã có tài khoản ${ten}`);
        hienMatKhau(`Đã tạo ${r.tai_khoan.length} tài khoản ${ten}`, r.tai_khoan.map(t => ({ ten: `${t.stt ? t.stt + '. ' : ''}${t.hoc_sinh}`, username: t.username, mk: t.mat_khau_tam })));
        this.taikhoan(el);
      } catch (e) { UI.loi(e); }
    });

    el.querySelector('[data-thu-hai]').onclick = async () => {
      if (!await UI.confirm('Tạo thêm một tài khoản phụ huynh cho mỗi gia đình đang có đúng một tài khoản (để bố và mẹ mỗi người một tài khoản)? Anh chị em cùng lớp dùng chung một tài khoản thứ hai.', { ok: 'Tạo' })) return;
      try {
        const r = await API.post('/api/taikhoan/thu-hai');
        const nhac = r.chua_co_tai_khoan_nao ? ` ${r.chua_co_tai_khoan_nao} em chưa có tài khoản phụ huynh nào — bấm “Tạo cho mọi phụ huynh chưa có” trước.` : '';
        if (!r.tai_khoan.length) return UI.toast(`Không có gia đình nào cần tạo thêm.${nhac}`);
        hienMatKhau(`Đã tạo ${r.tai_khoan.length} tài khoản phụ huynh thứ hai`, r.tai_khoan.map(t => ({ ten: `${t.stt ? t.stt + '. ' : ''}${t.hoc_sinh} (tài khoản 2)`, username: t.username, mk: t.mat_khau_tam })));
        if (nhac) UI.toast(nhac.trim());
        this.taikhoan(el);
      } catch (e) { UI.loi(e); }
    };

    const tim = el.querySelector('[data-tim]');
    if (tim) tim.oninput = () => {
      const k = UI.boDau(tim.value.trim().toLowerCase());
      el.querySelectorAll('[data-dong]').forEach(d => { d.style.display = !k || d.dataset.dong.includes(k) ? '' : 'none'; });
    };

    el.querySelector('[data-mot]').onclick = () => { const mm = UI.formModal({
      title: 'Tạo tài khoản',
      fields: [
        { name: 'ho_ten', label: 'Họ tên', required: true },
        { name: 'vai_tro', label: 'Vai trò', type: 'select', value: 'phuhuynh', options: [
          { value: 'phuhuynh', label: 'Phụ huynh' }, { value: 'hocsinh', label: 'Học sinh' },
          { value: 'bcs', label: 'Ban cán sự (được đăng tin)' }, { value: 'gvcn', label: 'Giáo viên (toàn quyền)' }] },
        { name: 'kiem_duyet', label: 'Được kiểm duyệt bài của người khác (bài của chính người này cũng đăng thẳng, không chờ cô duyệt)', type: 'checkbox' },
        { name: 'username', label: 'Tên đăng nhập', placeholder: 'Để trống để tự tạo', hint: 'Chữ không dấu, số, dấu . _ -' },
        { name: 'hoc_sinh', label: 'Gắn với học sinh', type: 'students', students: App.lop.hoc_sinh || [] },
      ],
      submitText: 'Tạo',
      onSubmit: async (v) => {
        // Tài khoản ≠ học sinh trong danh sách lớp: phụ huynh / học sinh phải gắn với một em thì mới xem được phê bình, điểm
        if ((v.vai_tro === 'phuhuynh' || v.vai_tro === 'hocsinh') && !v.hoc_sinh.length) {
          if (v.vai_tro === 'hocsinh') {
            if (!await UI.confirm(`“${v.ho_ten}” chưa được chọn trong danh sách lớp. Thêm em vào danh sách lớp và gắn với tài khoản này luôn?`, { ok: 'Thêm vào lớp' }))
              throw new Error('Chưa tạo — chọn tên em ở ô “Gắn với học sinh”');
            v.them_vao_lop = true;
          } else {
            const trong = !(App.lop.hoc_sinh || []).length;
            throw new Error(trong
              ? 'Danh sách lớp chưa có học sinh nào. Thêm các em ở thẻ Học sinh trước, rồi tạo tài khoản phụ huynh và chọn con ở ô “Gắn với học sinh”.'
              : 'Chọn con của phụ huynh này ở ô “Gắn với học sinh”.');
          }
        }
        const r = await API.post('/api/taikhoan', v);
        if (r.them_vao_lop) await App.taiLaiLop();
        hienMatKhau('Đã tạo tài khoản', [{ ten: v.ho_ten, username: r.username, mk: r.mat_khau_tam }]);
        this.taikhoan(el);
      },
    });
    // Ô "kiểm duyệt" chỉ có nghĩa với ban cán sự
    const vt = mm.body.querySelector('[name=vai_tro]');
    const kd = mm.body.querySelector('[name=kiem_duyet]').closest('label');
    const doiVt = () => { kd.style.display = vt.value === 'bcs' ? '' : 'none'; };
    vt.onchange = doiVt; doiVt();
    };

    el.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => {
      const u = ds.find(x => x.id === Number(b.dataset.tk));
      const fields = [{ name: 'ho_ten', label: 'Họ tên', required: true, value: u.ho_ten }];
      const doiDuocVt = u.vai_tro !== 'gvcn';
      if (doiDuocVt) {
        fields.push({ name: 'vai_tro', label: 'Vai trò', type: 'select', value: u.vai_tro, options: [
          { value: 'phuhuynh', label: 'Phụ huynh' }, { value: 'hocsinh', label: 'Học sinh' }, { value: 'bcs', label: 'Ban cán sự (được đăng tin)' }] });
        fields.push({ name: 'kiem_duyet', label: 'Được kiểm duyệt bài của người khác (bài của chính người này cũng đăng thẳng, không chờ cô duyệt)', type: 'checkbox', value: u.kiem_duyet });
      }
      fields.push({ name: 'active', label: 'Tài khoản đang hoạt động (bỏ chọn để khóa)', type: 'checkbox', value: u.active });
      // Em đang gắn đứng đầu danh sách, đỡ phải cuộn tìm
      const dang = new Set(u.hoc_sinh.map(h => h.id));
      const dsHs = [...(App.lop.hoc_sinh || [])].sort((a, b) => dang.has(b.id) - dang.has(a.id));
      fields.push({ name: 'hoc_sinh', label: 'Gắn với học sinh (xem được phê bình, điểm của em được chọn)', type: 'students', students: dsHs, value: [...dang] });
      const m = UI.formModal({
        title: `Tài khoản ${u.username}`,
        fields,
        extraFoot: '<button class="btn" type="button" data-reset style="margin-right:auto">Cấp lại mật khẩu</button>',
        onSubmit: async (v) => {
          if (doiDuocVt && v.vai_tro === 'bcs' && u.vai_tro !== 'bcs'
            && !await UI.confirm(`Ban cán sự được đăng bài và xem được phê bình của cả lớp (kể cả ghi chú nội bộ). Đổi ${u.ho_ten} thành ban cán sự?`, { ok: 'Đổi' }))
            throw new Error('Chưa lưu — vai trò giữ nguyên');
          const moi = new Set(v.hoc_sinh);
          const doi = moi.size !== dang.size || [...moi].some(id => !dang.has(id));
          if (doi && (u.vai_tro === 'phuhuynh' || u.vai_tro === 'hocsinh')) {
            const ten = (App.lop.hoc_sinh || []).filter(h => moi.has(h.id)).map(h => h.ten_goi).join(', ') || '(không em nào)';
            if (!await UI.confirm(`Sau khi lưu, ${u.ho_ten} sẽ xem được phê bình và điểm của: ${ten}. Đúng chưa?`, { ok: 'Đúng, lưu' })) throw new Error('Chưa lưu — kiểm tra lại các em được gắn');
          }
          await API.put(`/api/taikhoan/${u.id}`, v); UI.toast('Đã lưu'); this.taikhoan(el);
        },
      });
      if (doiDuocVt) {
        const vt = m.body.querySelector('[name=vai_tro]');
        const kd = m.body.querySelector('[name=kiem_duyet]').closest('label');
        const doiVt = () => { kd.style.display = vt.value === 'bcs' ? '' : 'none'; };
        vt.addEventListener('change', doiVt); doiVt();
      }
      m.foot.querySelector('[data-reset]').onclick = async () => {
        if (!await UI.confirm(`Cấp mật khẩu tạm mới cho ${u.ho_ten}? Mật khẩu cũ sẽ không dùng được nữa${u.active ? '' : '; tài khoản đang khóa sẽ được mở lại'}.`, { ok: 'Cấp lại' })) return;
        try {
          const r = await API.post(`/api/taikhoan/${u.id}/cap-lai-mat-khau`);
          m.close();
          hienMatKhau('Mật khẩu tạm mới', [{ ten: u.ho_ten, username: r.username, mk: r.mat_khau_tam }]);
          this.taikhoan(el);
        } catch (e) { UI.loi(e); }
      };
    });
  },

  // ---------- Môn học ----------
  async monhoc(el) {
    const ds = await API.get('/api/monhoc');
    el.innerHTML = `<p class="muted small" style="margin:0 2px 8px">Thứ tự này dùng cho bảng điểm, danh sách môn khi giao bài. Bấm ▲ ▼ để đổi chỗ.</p>
      <div class="card flush">${ds.map((m, i) => `<div class="list-item"><div class="avatar">${i + 1}</div>
        <div class="grow"><div class="t">${UI.esc(m.ten)} ${m.kieu === 'nhanxet' ? '<span class="pill">Đ / CĐ</span>' : ''}</div><div class="s">${UI.esc(m.giao_vien || 'Chưa ghi giáo viên')}</div></div>
        <button class="btn sm ghost" data-len="${m.id}" aria-label="Đưa ${UI.esc(m.ten)} lên" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button class="btn sm ghost" data-xuong="${m.id}" aria-label="Đưa ${UI.esc(m.ten)} xuống" ${i === ds.length - 1 ? 'disabled' : ''}>▼</button>
        <button class="btn sm ghost" data-sua="${m.id}" aria-label="Sửa">${UI.icon('edit', 15)}</button></div>`).join('') || UI.empty('Chưa có môn học', 'book')}</div>
      <div style="margin-top:12px"><button class="btn primary" data-them>${UI.icon('plus', 16)} Thêm môn</button></div>`;
    const fields = (m) => [
      { name: 'ten', label: 'Tên môn', required: true, value: m ? m.ten : '' },
      { name: 'giao_vien', label: 'Giáo viên bộ môn', value: m ? m.giao_vien : '', placeholder: 'cô Lan', hint: 'Dùng làm gợi ý nhanh khi ghi “người khen / người nhắc”.' },
      { name: 'kieu', label: 'Cách đánh giá', type: 'select', value: m ? m.kieu : 'diem', options: [{ value: 'diem', label: 'Chấm điểm số' }, { value: 'nhanxet', label: 'Nhận xét Đạt / Chưa đạt' }] },
    ];
    const xong = async () => { await App.taiLaiLop(); App.taiLai(); };
    el.querySelectorAll('[data-len],[data-xuong]').forEach(b => b.onclick = async () => {
      try { await API.post(`/api/monhoc/${b.dataset.len || b.dataset.xuong}/doi-cho`, { huong: b.dataset.len ? -1 : 1 }); await xong(); } catch (e) { UI.loi(e); }
    });
    el.querySelector('[data-them]').onclick = () => UI.formModal({ title: 'Thêm môn học', fields: fields(), onSubmit: async (v) => { await API.post('/api/monhoc', v); UI.toast('Đã thêm'); await xong(); } });
    el.querySelectorAll('[data-sua]').forEach(b => b.onclick = () => {
      const m = ds.find(x => x.id === Number(b.dataset.sua));
      const md = UI.formModal({
        title: 'Sửa môn học', fields: fields(m),
        extraFoot: '<button class="btn danger" type="button" data-an style="margin-right:auto">Bỏ môn</button>',
        onSubmit: async (v) => { await API.put(`/api/monhoc/${m.id}`, v); UI.toast('Đã lưu'); await xong(); },
      });
      md.foot.querySelector('[data-an]').onclick = async () => {
        if (!await UI.confirm(`Bỏ môn ${m.ten}? Điểm và bài tập cũ vẫn được giữ.`, { ok: 'Bỏ môn', danger: true })) return;
        try { await API.del(`/api/monhoc/${m.id}`); md.close(); await xong(); } catch (e) { UI.loi(e); }
      };
    });
  },
};
