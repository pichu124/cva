// Quản lý lớp — chỉ giáo viên chủ nhiệm
App.views.quanly = {
  async render(root, parts, q) {
    if (!App.laGV()) throw new Error('Chỉ giáo viên chủ nhiệm vào được mục này');
    const tab = q.tab || 'lop';
    const tabs = [['lop', 'Thông tin & cài đặt'], ['hocsinh', 'Học sinh'], ['taikhoan', 'Tài khoản'], ['monhoc', 'Môn học']];
    root.innerHTML = `
      <div class="page-head"><div><h1>Quản lý lớp</h1><div class="sub">Danh sách học sinh, tài khoản phụ huynh, môn học và quyền riêng tư</div></div></div>
      <div class="toolbar"><div class="seg">${tabs.map(([k, t]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div data-body><div class="loading">Đang tải</div></div>`;
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { location.hash = `#/quanly?tab=${b.dataset.tab}`; });
    const body = root.querySelector('[data-body]');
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
      { name: 'phu_trach', label: 'Phụ trách cổng thông tin', value: cd.phu_trach, row: true },
      { name: 'kiem_duyet', label: 'Kiểm duyệt', value: cd.kiem_duyet, row: true },
      { name: 'hoc_ky_hien_tai', label: 'Học kỳ hiện tại', type: 'select', value: cd.hoc_ky_hien_tai, options: [{ value: '1', label: 'Học kỳ I' }, { value: '2', label: 'Học kỳ II' }] },
      { name: 'loi_ngo', label: 'Lời ngỏ (hiện ở trang Giới thiệu lớp)', type: 'textarea', rows: 6, value: cd.loi_ngo },
    ]);
    const qr = UI.buildForm([
      { name: 'tuyen_duong_cong_khai', type: 'checkbox', label: 'Lời tuyên dương hiện cho cả lớp (phụ huynh, học sinh đều thấy)', value: cd.tuyen_duong_cong_khai === '1' },
      { name: 'phe_binh_cong_khai', type: 'checkbox', label: 'Phê bình hiện cho cả lớp (tắt = mỗi phụ huynh chỉ thấy phê bình của con mình)', value: cd.phe_binh_cong_khai === '1' },
      { name: 'can_duyet', type: 'checkbox', label: 'Bài của ban cán sự phải được duyệt mới hiện với phụ huynh', value: cd.can_duyet === '1' },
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
    el.querySelector('[data-luu3]').onclick = () => {
      const v = tb.giaTri();
      luu({ push_nhac_toi: v.push_nhac_toi ? '1' : '0', push_gio_nhac: v.push_gio_nhac || '19:30',
        push_yen_tu: v.yen_lang ? (v.push_yen_tu || '22:00') : '', push_yen_den: v.yen_lang ? (v.push_yen_den || '06:00') : '' }, 'Đã lưu cài đặt thông báo');
    };
    const luu = async (v, msg) => {
      try { await API.put('/api/lop/cai-dat', v); await App.taiLaiLop(); UI.toast(msg); App.taiLai(); } catch (e) { UI.loi(e); }
    };
    el.querySelector('[data-luu1]').onclick = () => luu(form.giaTri(), 'Đã lưu thông tin lớp');
    el.querySelector('[data-luu2]').onclick = () => {
      const v = qr.giaTri();
      luu({ tuyen_duong_cong_khai: v.tuyen_duong_cong_khai ? '1' : '0', phe_binh_cong_khai: v.phe_binh_cong_khai ? '1' : '0', can_duyet: v.can_duyet ? '1' : '0' }, 'Đã lưu cài đặt');
    };
  },

  // ---------- Học sinh ----------
  async hocsinh(el) {
    const ds = await API.get('/api/hocsinh');
    el.innerHTML = `
      <div class="card"><div class="card-title">Thêm học sinh</div>
        <p class="small muted" style="margin-bottom:8px">Dán danh sách từ Excel / Zalo, <b>mỗi dòng một bạn</b>. Muốn đặt tên gọi riêng thì thêm sau dấu “|”, ví dụ: <code>Trần Minh Anh | Trần Anh</code>. Không ghi thì lấy tên; trùng tên sẽ tự thêm họ.</p>
        <textarea data-ds rows="6" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--line-strong);background:var(--surface)" placeholder="Nguyễn Văn An&#10;Trần Thị Bình | Bình Trần&#10;..."></textarea>
        <div style="text-align:right;margin-top:8px"><button class="btn primary" data-them>${UI.icon('plus', 16)} Thêm vào lớp</button></div></div>
      <div class="card flush" style="margin-top:12px">
        ${ds.length ? ds.map(h => `<div class="list-item"><div class="avatar">${h.stt || ''}</div>
          <div class="grow"><div class="t">${UI.esc(h.ho_ten)}</div><div class="s">Tên gọi: ${UI.esc(h.ten_goi)}${h.ghi_chu ? ' · ' + UI.esc(h.ghi_chu) : ''} · ${h.tai_khoan.length} tài khoản</div></div>
          <button class="btn sm ghost" data-sua="${h.id}">${UI.icon('edit', 15)}</button></div>`).join('') : UI.empty('Chưa có học sinh — dán danh sách ở trên để bắt đầu', 'users')}
      </div>`;
    el.querySelector('[data-them]').onclick = async () => {
      try {
        const r = await API.post('/api/hocsinh', { danh_sach: el.querySelector('[data-ds]').value });
        UI.toast(`Đã thêm ${r.them} học sinh`);
        await App.taiLaiLop(); App.taiLai();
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
          { name: 'ghi_chu', label: 'Ghi chú', value: h.ghi_chu },
        ],
        extraFoot: '<button class="btn danger" type="button" data-an style="margin-right:auto">Chuyển lớp / thôi học</button>',
        onSubmit: async (v) => { await API.put(`/api/hocsinh/${h.id}`, v); UI.toast('Đã lưu'); await App.taiLaiLop(); App.taiLai(); },
      });
      m.foot.querySelector('[data-an]').onclick = async () => {
        if (!await UI.confirm(`Ẩn ${h.ho_ten} khỏi danh sách lớp? Dữ liệu cũ vẫn được giữ.`, { ok: 'Ẩn khỏi lớp', danger: true })) return;
        try { await API.del(`/api/hocsinh/${h.id}`); m.close(); UI.toast('Đã ẩn'); await App.taiLaiLop(); App.taiLai(); } catch (e) { UI.loi(e); }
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
      ${nhom.map(v => { const list = ds.filter(u => u.vai_tro === v); return list.length ? `<div class="section"><div class="section-head"><h2>${TEN[v]}</h2><span class="count">${list.length}</span>${v === 'phuhuynh' || v === 'hocsinh' ? `<span class="muted small" style="margin-left:auto;display:inline-flex;align-items:center;gap:4px;white-space:nowrap" title="Số tài khoản đã bật thông báo trên ít nhất một máy">${UI.icon('bell', 13)} ${list.filter(u => u.so_may).length}/${list.length} bật thông báo</span>` : ''}</div>
        <div class="card flush">${list.map(u => `<div class="list-item"><div class="avatar">${UI.esc(UI.viTat(u.ho_ten))}</div>
          <div class="grow"><div class="t">${UI.esc(u.ho_ten)} ${u.active ? '' : '<span class="pill bad">đã khóa</span>'} ${u.kiem_duyet ? '<span class="pill pri">kiểm duyệt</span>' : ''} ${u.so_may ? `<span class="pill good" title="Đã bật thông báo trên ${u.so_may} máy">${UI.icon('bell', 12)} ${u.so_may}</span>` : ''}</div>
            <div class="s">${UI.esc(u.username)}${u.hoc_sinh.length ? ' · ' + UI.esc(u.hoc_sinh.map(h => h.ten_goi).join(', ')) : ''}${u.phai_doi_mk ? ' · chưa đăng nhập lần đầu' : ''}</div></div>
          ${u.id !== App.me.id ? `<button class="btn sm ghost" data-tk="${u.id}">${UI.icon('settings', 15)}</button>` : '<span class="pill">Bạn</span>'}</div>`).join('')}</div></div>` : ''; }).join('')}`;

    const hienMatKhau = (title, rows) => {
      UI.modal({
        title, wide: true,
        body: `<p class="small muted no-print" style="margin-bottom:10px">Mật khẩu tạm chỉ hiện một lần. Bấm In để phát cho phụ huynh, hoặc sao chép gửi riêng từng người.</p>
          <table class="cred-table"><thead><tr><th>Học sinh / Họ tên</th><th>Tên đăng nhập</th><th>Mật khẩu tạm</th></tr></thead>
          <tbody>${rows.map(r => `<tr><td>${UI.esc(r.ten)}</td><td><code>${UI.esc(r.username)}</code></td><td><code>${UI.esc(r.mk)}</code></td></tr>`).join('')}</tbody></table>
          <p class="small" style="margin-top:12px">Địa chỉ đăng nhập: <b>${UI.esc(location.origin)}</b></p>`,
        foot: `<button class="btn" data-cp>${UI.icon('copy', 15)} Sao chép</button><button class="btn primary" data-print>${UI.icon('print', 15)} In</button>`,
      }).foot.querySelector('[data-cp]').onclick = () => UI.copy(rows.map(r => `${r.ten}\nĐịa chỉ: ${location.origin}\nTên đăng nhập: ${r.username}\nMật khẩu tạm: ${r.mk}`).join('\n\n'));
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

    el.querySelector('[data-mot]').onclick = () => UI.formModal({
      title: 'Tạo tài khoản',
      fields: [
        { name: 'ho_ten', label: 'Họ tên', required: true },
        { name: 'vai_tro', label: 'Vai trò', type: 'select', value: 'phuhuynh', options: [
          { value: 'phuhuynh', label: 'Phụ huynh' }, { value: 'hocsinh', label: 'Học sinh' },
          { value: 'bcs', label: 'Ban cán sự (được đăng tin)' }, { value: 'gvcn', label: 'Giáo viên (toàn quyền)' }] },
        { name: 'kiem_duyet', label: 'Ban cán sự này được kiểm duyệt bài của người khác', type: 'checkbox' },
        { name: 'username', label: 'Tên đăng nhập', placeholder: 'Để trống để tự tạo', hint: 'Chữ không dấu, số, dấu . _ -' },
        { name: 'hoc_sinh', label: 'Gắn với học sinh', type: 'students', students: App.lop.hoc_sinh || [] },
      ],
      submitText: 'Tạo',
      onSubmit: async (v) => {
        const r = await API.post('/api/taikhoan', v);
        hienMatKhau('Đã tạo tài khoản', [{ ten: v.ho_ten, username: r.username, mk: r.mat_khau_tam }]);
        this.taikhoan(el);
      },
    });

    el.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => {
      const u = ds.find(x => x.id === Number(b.dataset.tk));
      const fields = [{ name: 'ho_ten', label: 'Họ tên', required: true, value: u.ho_ten }];
      if (u.vai_tro === 'bcs') fields.push({ name: 'kiem_duyet', label: 'Có quyền kiểm duyệt bài', type: 'checkbox', value: u.kiem_duyet });
      fields.push({ name: 'active', label: 'Tài khoản đang hoạt động (bỏ chọn để khóa)', type: 'checkbox', value: u.active });
      fields.push({ name: 'hoc_sinh', label: 'Gắn với học sinh', type: 'students', students: App.lop.hoc_sinh || [], value: u.hoc_sinh.map(h => h.id) });
      const m = UI.formModal({
        title: `Tài khoản ${u.username}`,
        fields,
        extraFoot: '<button class="btn" type="button" data-reset style="margin-right:auto">Cấp lại mật khẩu</button>',
        onSubmit: async (v) => { await API.put(`/api/taikhoan/${u.id}`, v); UI.toast('Đã lưu'); this.taikhoan(el); },
      });
      m.foot.querySelector('[data-reset]').onclick = async () => {
        if (!await UI.confirm(`Cấp mật khẩu tạm mới cho ${u.ho_ten}? Mật khẩu cũ sẽ không dùng được nữa.`, { ok: 'Cấp lại' })) return;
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
    el.innerHTML = `<div class="card flush">${ds.map(m => `<div class="list-item"><div class="avatar">${m.thu_tu}</div>
        <div class="grow"><div class="t">${UI.esc(m.ten)} ${m.kieu === 'nhanxet' ? '<span class="pill">Đ / CĐ</span>' : ''}</div><div class="s">${UI.esc(m.giao_vien || 'Chưa ghi giáo viên')}</div></div>
        <button class="btn sm ghost" data-sua="${m.id}">${UI.icon('edit', 15)}</button></div>`).join('') || UI.empty('Chưa có môn học', 'book')}</div>
      <div style="margin-top:12px"><button class="btn primary" data-them>${UI.icon('plus', 16)} Thêm môn</button></div>`;
    const fields = (m) => [
      { name: 'ten', label: 'Tên môn', required: true, value: m ? m.ten : '' },
      { name: 'giao_vien', label: 'Giáo viên bộ môn', value: m ? m.giao_vien : '', placeholder: 'cô Lan', hint: 'Dùng làm gợi ý nhanh khi ghi “người khen / người nhắc”.' },
      { name: 'kieu', label: 'Cách đánh giá', type: 'select', value: m ? m.kieu : 'diem', options: [{ value: 'diem', label: 'Chấm điểm số' }, { value: 'nhanxet', label: 'Nhận xét Đạt / Chưa đạt' }], row: true },
      { name: 'thu_tu', label: 'Thứ tự', type: 'number', value: m ? m.thu_tu : '', row: true },
    ];
    const xong = async () => { await App.taiLaiLop(); App.taiLai(); };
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
