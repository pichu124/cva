// Tài khoản cá nhân và trang giới thiệu lớp
App.views.taikhoan = {
  render(root) {
    const me = App.me;
    const vaiTro = { gvcn: 'Giáo viên chủ nhiệm', bcs: 'Ban cán sự', phuhuynh: 'Phụ huynh', hocsinh: 'Học sinh' }[me.vai_tro];
    root.innerHTML = `
      <div class="page-head"><div><h1>Tài khoản</h1></div></div>
      <div class="card"><div class="row"><div class="avatar" style="width:52px;height:52px;font-size:1.1rem">${UI.esc(UI.viTat(me.ho_ten))}</div>
        <div><div style="font-weight:750;font-size:1.1rem">${UI.esc(me.ho_ten)}</div><div class="muted small">${vaiTro}${me.kiem_duyet ? ' · có quyền kiểm duyệt' : ''} · đăng nhập: ${UI.esc(me.username)}</div>
        ${App.conCuaToi().length ? `<div class="small" style="margin-top:4px">Học sinh: <b>${UI.esc(App.conCuaToi().map(h => h.ho_ten).join(', '))}</b></div>` : ''}</div></div></div>
      <div class="card" data-tb></div>
      <div class="card"><button class="btn block" data-mk>${UI.icon('key', 17)} Đổi mật khẩu</button>
        <button class="btn block danger" data-out style="margin-top:10px">${UI.icon('logout', 17)} Đăng xuất</button></div>
      <div class="card"><div class="card-title" style="font-size:.95rem">${UI.icon('info', 17)} Cài lên màn hình điện thoại</div>
        <p class="small muted">iPhone: mở bằng Safari → nút Chia sẻ → “Thêm vào MH chính”. Android: mở bằng Chrome → menu ⋮ → “Thêm vào màn hình chính”. Ứng dụng sẽ mở nhanh như một app.</p></div>`;
    TB.veThe(root.querySelector('[data-tb]'));
    root.querySelector('[data-mk]').onclick = () => App.views.doimk.moHop();
    root.querySelector('[data-out]').onclick = () => App.dangXuat();
  },
};

App.views.gioithieu = {
  render(root) {
    const cd = App.lop.cai_dat;
    const dong = (k, v) => (v ? `<div class="fact" style="grid-template-columns:130px 1fr"><span class="k">${k}</span><span class="v">${UI.esc(v)}</span></div>` : '');
    root.innerHTML = `
      <div class="hero" style="text-align:center;padding:26px 18px"><p>CỔNG THÔNG TIN</p><h2 style="font-size:1.6rem">${UI.esc(cd.ten_lop)}</h2><p>${UI.esc([cd.khoa, cd.truong, cd.nam_hoc].filter(Boolean).join(' · '))}</p></div>
      <div class="card" style="margin-top:14px"><div class="facts" style="margin-top:0">
        ${dong('Giáo viên chủ nhiệm', cd.gvcn)}${dong('Phụ trách chính', cd.phu_trach)}${dong('Kiểm duyệt', cd.kiem_duyet)}</div></div>
      ${cd.loi_ngo ? `<div class="card"><div class="card-title">Lời ngỏ</div><div class="pre">${UI.esc(cd.loi_ngo)}</div></div>` : ''}
      <div class="card"><div class="card-title">Cổng thông tin có gì?</div>
        <div class="stack small">
          <div class="row" style="align-items:flex-start"><span class="chip-ico info">${UI.icon('megaphone', 16)}</span><div><b>Bảng tin</b> — thông báo của cô, lịch học, sự kiện, thay đổi thời khóa biểu.</div></div>
          <div class="row" style="align-items:flex-start"><span class="chip-ico good">${UI.icon('star', 16)}</span><div><b>Tuyên dương</b> — ghi nhận thành tích, sự tiến bộ, đóng góp cho tập thể.</div></div>
          <div class="row" style="align-items:flex-start"><span class="chip-ico bad">${UI.icon('alert', 16)}</span><div><b>Phê bình – kỷ luật</b> — những điểm cần lưu ý, tinh thần khách quan và mang tính xây dựng.</div></div>
          <div class="row" style="align-items:flex-start"><span class="chip-ico pri">${UI.icon('book', 16)}</span><div><b>Bài tập</b> — bài về nhà, hạn nộp; phụ huynh / học sinh đánh dấu khi đã làm xong.</div></div>
          <div class="row" style="align-items:flex-start"><span class="chip-ico warn">${UI.icon('exam', 16)}</span><div><b>Lịch thi & kiểm tra</b> — ngày giờ và phạm vi ôn tập.</div></div>
          <div class="row" style="align-items:flex-start"><span class="chip-ico pri">${UI.icon('chart', 16)}</span><div><b>Kết quả học tập</b> — điểm từng môn, chỉ phụ huynh và học sinh đó xem được.</div></div>
        </div></div>`;
  },
};
