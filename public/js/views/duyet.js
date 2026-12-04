// Hàng chờ duyệt — bài của ban cán sự chờ cô chủ nhiệm / người kiểm duyệt
App.views.duyet = {
  async render(root) {
    const d = await API.get('/api/duyet');
    const tong = d.bang_tin.length + d.ghi_nhan.length + d.bai_tap.length + d.lich_thi.length;
    root.innerHTML = `
      <div class="page-head"><div><h1>${App.coTheDuyet() ? 'Duyệt bài' : 'Bài chờ duyệt của tôi'}</h1><div class="sub">${App.coTheDuyet() ? 'Bài của ban cán sự chỉ hiện với phụ huynh sau khi được duyệt' : 'Bài bạn đã gửi, đang chờ kiểm duyệt'}</div></div></div>
      ${!tong ? `<div class="card">${UI.empty('Không có bài nào chờ duyệt', 'checkCircle')}</div>` : ''}
      ${d.bang_tin.length ? `<div class="section"><div class="section-head"><h2>Thông báo</h2><span class="count">${d.bang_tin.length}</span></div>${d.bang_tin.map(b => Mau.thongBao(b)).join('')}</div>` : ''}
      ${d.ghi_nhan.length ? `<div class="section"><div class="section-head"><h2>Tuyên dương / Phê bình</h2><span class="count">${d.ghi_nhan.length}</span></div>
        ${Mau.khoiGhiNhan('tuyen_duong', d.ghi_nhan.filter(g => g.loai === 'tuyen_duong'), { hienNgay: true })}
        ${Mau.khoiGhiNhan('phe_binh', d.ghi_nhan.filter(g => g.loai === 'phe_binh'), { hienNgay: true })}</div>` : ''}
      ${d.bai_tap.length ? `<div class="section"><div class="section-head"><h2>Bài tập</h2><span class="count">${d.bai_tap.length}</span></div><div class="card">${d.bai_tap.map(b => Mau.baiTap(b)).join('')}</div></div>` : ''}
      ${d.lich_thi.length ? `<div class="section"><div class="section-head"><h2>Lịch thi</h2><span class="count">${d.lich_thi.length}</span></div><div class="card">${d.lich_thi.map(l => Mau.lichThi(l)).join('')}</div></div>` : ''}`;
  },
};
