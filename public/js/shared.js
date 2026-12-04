// Mẫu hiển thị và biểu mẫu dùng chung giữa các màn hình.
window.Mau = (() => {
  const { esc, icon } = UI;
  const MUC_DO = { nhac_nho: 'Nhắc nhở', phe_binh: 'Phê bình', so_dau_bai: 'Ghi sổ đầu bài', ky_luat: 'Kỷ luật' };
  const LOAI_THI = { kt_thuong_xuyen: 'Kiểm tra thường xuyên', giua_ky: 'Kiểm tra giữa kỳ', cuoi_ky: 'Kiểm tra cuối kỳ', thi_thu: 'Thi thử', khac: 'Khác' };
  const items = new Map(); // "loai:id" → bản ghi, để nút Sửa lấy lại dữ liệu

  const coTheSua = (it) => App.laGV() || App.coTheDuyet() || (App.laBBT() && it.nguoi_tao === App.me.id);
  const conIds = () => App.conCuaToi().map(h => h.id);

  function tools(kieu, it) {
    if (!App.laBBT()) return '';
    const b = [];
    if (it.trang_thai === 'cho_duyet' && App.coTheDuyet()) b.push(`<button class="btn sm good" data-act="duyet" data-kieu="${kieu}" data-id="${it.id}">${icon('check', 16)} Duyệt</button>`);
    if (coTheSua(it)) {
      b.push(`<button class="btn sm ghost" data-act="sua" data-kieu="${kieu}" data-id="${it.id}">${icon('edit', 15)} Sửa</button>`);
      b.push(`<button class="btn sm ghost" data-act="xoa" data-kieu="${kieu}" data-id="${it.id}" style="color:var(--bad)">${icon('trash', 15)} Xóa</button>`);
    }
    return b.length ? `<div class="tools no-print">${b.join('')}</div>` : '';
  }
  const choDuyet = (it) => (it.trang_thai === 'cho_duyet' ? `<span class="pill warn">${icon('clock', 13)} Chờ duyệt</span>` : '');

  // ---------- Tuyên dương / phê bình ----------
  function ghiNhan(list, { hienNgay = false } = {}) {
    const con = conIds();
    return list.map(g => {
      items.set(`ghinhan:${g.id}`, g);
      const names = g.hoc_sinh.map(h => `<span class="name-chip ${con.includes(h.id) ? 'me' : ''}">${esc(h.ten_goi)}</span>`).join('')
        + (g.so_ban_khac ? `<span class="name-chip" style="opacity:.7">+${g.so_ban_khac} bạn khác</span>` : '');
      const ctx = [
        hienNgay ? `<span>${icon('calendar', 13)}</span><span>${esc(UI.tuongDoi(g.ngay))}</span>` : '',
        g.boi_canh ? `<span>${esc(g.boi_canh)}</span>` : '',
        g.nguoi_ghi ? `<span>· ${esc(g.nguoi_ghi)}</span>` : '',
        g.muc_do ? `<span class="pill ${g.muc_do === 'nhac_nho' ? '' : 'bad'}">${esc(MUC_DO[g.muc_do])}</span>` : '',
        choDuyet(g),
      ].filter(Boolean).join(' ');
      return `<div class="entry">
        <div class="names">${names}</div>
        <div class="reason">${esc(g.ly_do)}</div>
        ${ctx ? `<div class="ctx">${ctx}</div>` : ''}
        ${g.ghi_chu ? `<div class="small muted" style="margin-top:3px">${esc(g.ghi_chu)}</div>` : ''}
        ${tools('ghinhan', g)}
      </div>`;
    }).join('');
  }

  function khoiGhiNhan(loai, list, opts = {}) {
    const td = loai === 'tuyen_duong';
    const tieuDe = td ? 'Tuyên dương' : 'Phê bình – nhắc nhở';
    const rong = td ? 'Chưa có lời tuyên dương' : 'Không có bạn nào bị nhắc nhở 🎉';
    return `<div class="card ${td ? 'good-list' : 'bad-list'}">
      <div class="card-title"><span class="chip-ico ${td ? 'good' : 'bad'}">${icon(td ? 'star' : 'alert', 18)}</span>${opts.chu || ''}${tieuDe}
        <span class="muted small" style="font-weight:600">${list.length ? `(${list.length})` : ''}</span>
        ${opts.them ? `<button class="btn sm ghost no-print" style="margin-left:auto" data-act="them-ghinhan" data-loai="${loai}">${icon('plus', 16)} Ghi</button>` : ''}</div>
      ${list.length ? ghiNhan(list, opts) : `<div class="muted small">${rong}</div>`}
    </div>`;
  }

  // ---------- Bảng tin ----------
  function thongBao(b, { day = false } = {}) {
    items.set(`bangtin:${b.id}`, b);
    const facts = [
      ['clock', 'Thời gian', b.thoi_gian], ['pin', 'Địa điểm', b.dia_diem], ['shirt', 'Trang phục', b.trang_phuc], ['info', 'Lưu ý', b.luu_y],
    ].filter(f => f[2]);
    const dai = b.noi_dung && b.noi_dung.length > 260 && !day;
    return `<article class="card notice ${b.quan_trong ? 'important' : ''} ${!b.da_xem && !App.laBBT() ? 'unread' : ''}" data-bangtin="${b.id}">
      <div class="row wrap" style="gap:6px;margin-bottom:6px">
        ${b.ghim ? `<span class="pill pri">${icon('pin', 12)} Ghim</span>` : ''}
        ${b.quan_trong ? `<span class="pill warn">${icon('alert', 12)} Quan trọng</span>` : ''}
        ${b.boi_canh ? `<span class="pill">${esc(b.boi_canh)}</span>` : ''}
        ${choDuyet(b)}
      </div>
      <h3>${day ? esc(b.tieu_de) : `<a href="#/bangtin/${b.id}" style="color:inherit">${esc(b.tieu_de)}</a>`}</h3>
      <div class="meta"><span>${esc(UI.ngayDu(b.ngay))}</span>${b.ten_nguoi_tao ? `<span>· ${esc(b.ten_nguoi_tao)}</span>` : ''}
        ${App.laBBT() && b.trang_thai === 'da_dang' ? `<a href="#" data-act="da-xem" data-id="${b.id}">${icon('eye', 13)} ${b.so_da_xem} đã xem</a>` : ''}</div>
      ${facts.length ? `<div class="facts">${facts.map(([ic, k, v]) => `<div class="fact">${icon(ic, 16)}<span class="k">${k}</span><span class="v pre">${esc(v)}</span></div>`).join('')}</div>` : ''}
      ${b.noi_dung ? `<div class="body pre">${esc(dai ? b.noi_dung.slice(0, 240) + '…' : b.noi_dung)}</div>` : ''}
      ${dai ? `<a href="#/bangtin/${b.id}" class="small" style="display:inline-block;margin-top:6px;font-weight:600">Xem đầy đủ</a>` : ''}
      ${tools('bangtin', b)}
    </article>`;
  }

  // ---------- Bài tập ----------
  function hanNop(b) {
    if (!b.han_nop) return '';
    const n = UI.soNgay(UI.homNay(), b.han_nop);
    const cls = n < 0 ? '' : n <= 1 ? 'bad' : n <= 3 ? 'warn' : 'info';
    const txt = n < 0 ? `Hạn ${UI.dd(b.han_nop)}` : `Hạn: ${UI.tuongDoi(b.han_nop)}${n > 1 && n < 7 ? ` (${UI.thuNgan(b.han_nop)} ${UI.dd(b.han_nop)})` : ''}`;
    return `<span class="pill ${cls}">${icon('clock', 12)} ${esc(txt)}${b.gio_han ? ` · ${esc(b.gio_han)}` : ''}</span>`;
  }
  function baiTap(b, { hienNgay = true, congCu = true } = {}) {
    items.set(`baitap:${b.id}`, b);
    const con = App.conCuaToi();
    const xong = b.xong_cua_toi || [];
    const tatCaXong = con.length && con.every(h => xong.includes(h.id));
    const check = con.length && b.trang_thai === 'da_dang'
      ? con.map(h => `<button class="check ${xong.includes(h.id) ? 'on' : ''}" data-act="xong" data-id="${b.id}" data-hs="${h.id}" title="${con.length > 1 ? esc(h.ten_goi) + ': ' : ''}Đánh dấu đã làm xong" aria-label="Đã làm xong">${icon('check', 16, 3)}</button>`).join('')
      : `<span class="chip-ico pri" style="width:28px;height:28px">${icon('book', 15)}</span>`;
    return `<div class="hw ${tatCaXong ? 'done' : ''}">
      <div style="display:flex;flex-direction:column;gap:4px">${check}</div>
      <div class="content">
        <div class="top"><span class="pill pri">${esc(b.ten_mon || b.boi_canh || 'Chung')}</span>${hanNop(b)}${choDuyet(b)}</div>
        <div class="text pre">${esc(b.noi_dung)}</div>
        ${b.ghi_chu ? `<div class="small muted">${esc(b.ghi_chu)}</div>` : ''}
        <div class="foot">${hienNgay ? `<span>Giao ${esc(UI.tuongDoi(b.ngay).toLowerCase())}</span>` : ''}
          ${App.laBBT() && b.trang_thai === 'da_dang' ? `<a href="#" data-act="tien-do" data-id="${b.id}">${icon('checkCircle', 13)} ${b.so_xong} đã xong</a>` : ''}
          ${con.length > 1 ? `<span>${esc(con.map(h => h.ten_goi).join(' / '))}</span>` : ''}</div>
        ${congCu ? tools('baitap', b) : ''}
      </div>
    </div>`;
  }

  // ---------- Lịch thi ----------
  function lichThi(l, { congCu = true } = {}) {
    items.set(`lichthi:${l.id}`, l);
    const n = UI.soNgay(UI.homNay(), l.ngay);
    const thang = Number(l.ngay.slice(5, 7));
    const dem = n < 0 ? '' : n === 0 ? '<span class="pill bad">Hôm nay</span>' : n === 1 ? '<span class="pill bad">Ngày mai</span>'
      : `<span class="pill ${n <= 3 ? 'warn' : 'info'}">Còn ${n} ngày</span>`;
    const loai = LOAI_THI[l.loai] || l.loai;
    return `<div class="exam ${n < 0 ? 'past' : ''}">
      <div class="date-box"><div class="m">Th ${thang}</div><div class="d">${l.ngay.slice(8, 10)}</div><div class="w">${UI.thuNgan(l.ngay)}</div></div>
      <div class="content">
        <div class="row wrap" style="gap:6px;margin-bottom:3px">${dem}<span class="pill ${l.loai === 'cuoi_ky' || l.loai === 'giua_ky' ? 'pri' : ''}">${esc(loai)}</span>${choDuyet(l)}</div>
        <h3>${esc(l.ten_mon || 'Kiểm tra')}</h3>
        <div class="small muted">${[l.gio, l.phong].filter(Boolean).map(esc).join(' · ')}</div>
        ${l.noi_dung ? `<div class="pre small" style="margin-top:4px"><b>Nội dung:</b> ${esc(l.noi_dung)}</div>` : ''}
        ${l.ghi_chu ? `<div class="small muted">${esc(l.ghi_chu)}</div>` : ''}
        ${congCu ? tools('lichthi', l) : ''}
      </div>
    </div>`;
  }

  // ---------- Biểu mẫu ----------
  const monOptions = (rong = '— Không thuộc môn nào —') => [{ value: '', label: rong }, ...App.lop.mon_hoc.map(m => ({ value: m.id, label: m.ten }))];
  const NGUOI_MAC_DINH = ['GVCN', 'giám thị', 'cờ đỏ', 'lớp trưởng'];
  const BOI_CANH_MAC_DINH = ['Sinh hoạt', 'Chào cờ', 'Đầu giờ', 'Giờ ra chơi'];
  const LY_DO_TD = ['Hăng hái xung phong', '10 điểm miệng', 'Đóng góp cho tập thể lớp', 'Làm tốt trách nhiệm', 'Tiến bộ rõ rệt'];
  const LY_DO_PB = ['Quên phiếu học tập', 'Không nộp / nộp quá hạn', 'Nói chuyện riêng trong giờ', 'Sai đồng phục', 'Quên thẻ học sinh', 'Dùng điện thoại', 'Đi học muộn'];
  let goiY = null;
  async function layGoiY() {
    if (!goiY) { try { goiY = await API.get('/api/ghinhan/goi-y'); } catch (_) { goiY = {}; } }
    return goiY;
  }
  const gop = (...ds) => [...new Set(ds.flat().filter(Boolean))].slice(0, 8);

  async function formGhiNhan(loai, it, ngay, xong, chonSan = []) {
    const g = await layGoiY();
    const mon = App.lop.mon_hoc;
    const gvcn = App.lop.cai_dat.gvcn;
    const td = (it ? it.loai : loai) === 'tuyen_duong';
    const fields = [
      { name: 'hoc_sinh', label: 'Học sinh', type: 'students', required: true, students: App.lop.hoc_sinh || [], value: it ? it.hoc_sinh.map(h => h.id) : chonSan },
      { name: 'ly_do', label: td ? 'Lý do tuyên dương' : 'Lý do phê bình', required: true, value: it ? it.ly_do : '',
        quick: gop(td ? g.ly_do_tuyen_duong : g.ly_do_phe_binh, td ? LY_DO_TD : LY_DO_PB) },
      { name: 'boi_canh', label: 'Bối cảnh', placeholder: 'Ví dụ: Tiết Toán, Sinh hoạt…', value: it ? it.boi_canh : '',
        quick: gop(g.boi_canh, mon.slice(0, 6).map(m => `Tiết ${m.ten}`), BOI_CANH_MAC_DINH) },
      { name: 'nguoi_ghi', label: td ? 'Người khen' : 'Người nhắc', placeholder: 'Ví dụ: cô Lan, giám thị…', value: it ? it.nguoi_ghi : '',
        quick: gop(g.nguoi_ghi, gvcn ? [gvcn.replace(/^Cô /, 'cô ').replace(/^Thầy /, 'thầy ')] : [], mon.map(m => m.giao_vien), NGUOI_MAC_DINH) },
    ];
    if (!td) fields.push({ name: 'muc_do', label: 'Mức độ', type: 'select', value: it ? it.muc_do : 'nhac_nho', options: [{ value: '', label: '— Không ghi —' }, ...Object.entries(MUC_DO).map(([value, label]) => ({ value, label }))] });
    fields.push({ name: 'ngay', label: 'Ngày', type: 'date', value: it ? it.ngay : (ngay || UI.homNay()) });
    fields.push({ name: 'ghi_chu', label: 'Ghi chú thêm', value: it ? it.ghi_chu : '', placeholder: 'Không bắt buộc' });
    UI.formModal({
      title: `${it ? 'Sửa' : 'Ghi'} ${td ? 'tuyên dương' : 'phê bình'}`,
      fields,
      onSubmit: async (v) => {
        v.loai = it ? it.loai : loai;
        if (it) await API.put(`/api/ghinhan/${it.id}`, v); else await API.post('/api/ghinhan', v);
        goiY = null;
        UI.toast(App.coTheDuyet() || App.lop.cai_dat.can_duyet !== '1' ? 'Đã lưu' : 'Đã lưu — chờ kiểm duyệt');
        if (xong) xong();
      },
    });
  }

  function formBangTin(it, ngay, xong) {
    UI.formModal({
      title: it ? 'Sửa thông báo' : 'Đăng thông báo',
      fields: [
        { name: 'tieu_de', label: 'Tiêu đề', required: true, value: it ? it.tieu_de : '' },
        { name: 'boi_canh', label: 'Phân loại / bối cảnh', value: it ? it.boi_canh : '', placeholder: 'Sự kiện, Sinh hoạt, Môn Toán…',
          quick: ['Sự kiện', 'Sinh hoạt lớp', 'Phụ huynh', 'Học tập', 'Thời khóa biểu', 'Quỹ lớp'] },
        { name: 'thoi_gian', label: 'Thời gian', value: it ? it.thoi_gian : '', placeholder: '7h00 – 8h00 (19/11)', row: true },
        { name: 'dia_diem', label: 'Địa điểm', value: it ? it.dia_diem : '', row: true },
        { name: 'trang_phuc', label: 'Trang phục', value: it ? it.trang_phuc : '', quick: ['Đồng phục thường ngày', 'Đồng phục áo sơ mi, vest và quần/váy. Đeo đầy đủ huy hiệu.', 'Đồng phục thể dục'] },
        { name: 'luu_y', label: 'Lưu ý', type: 'textarea', rows: 2, value: it ? it.luu_y : '' },
        { name: 'noi_dung', label: 'Nội dung', type: 'textarea', rows: 6, value: it ? it.noi_dung : '', hint: 'Xuống dòng và gạch đầu dòng "-" đều được giữ nguyên.' },
        { name: 'ngay', label: 'Ngày đăng', type: 'date', value: it ? it.ngay : (ngay || UI.homNay()) },
        { name: 'quan_trong', label: 'Đánh dấu quan trọng', type: 'checkbox', value: it ? it.quan_trong : false },
        { name: 'ghim', label: 'Ghim lên đầu trang', type: 'checkbox', value: it ? it.ghim : false },
      ],
      submitText: it ? 'Lưu' : 'Đăng',
      onSubmit: async (v) => {
        if (it) await API.put(`/api/bangtin/${it.id}`, v); else await API.post('/api/bangtin', v);
        UI.toast(App.coTheDuyet() || App.lop.cai_dat.can_duyet !== '1' ? 'Đã đăng' : 'Đã gửi — chờ kiểm duyệt');
        if (xong) xong();
      },
    });
  }

  function formBaiTap(it, ngay, xong) {
    UI.formModal({
      title: it ? 'Sửa bài tập' : 'Giao bài / nhắc việc',
      fields: [
        { name: 'mon_id', label: 'Môn học', type: 'select', value: it ? it.mon_id || '' : '', options: monOptions('— Không thuộc môn (ghi bối cảnh) —') },
        { name: 'boi_canh', label: 'Bối cảnh (khi không thuộc môn nào)', value: it ? it.boi_canh : '', quick: ['Sinh hoạt lớp', 'Hoạt động trường'] },
        { name: 'noi_dung', label: 'Nội dung', type: 'textarea', required: true, rows: 4, value: it ? it.noi_dung : '', placeholder: '- Soạn bài 8\n- Làm bài 1 – 4 trong phiếu' },
        { name: 'han_nop', label: 'Hạn nộp', type: 'date', value: it ? it.han_nop : '', row: true },
        { name: 'gio_han', label: 'Giờ hạn', type: 'time', value: it ? it.gio_han : '', row: true },
        { name: 'ghi_chu', label: 'Ghi chú', value: it ? it.ghi_chu : '', placeholder: 'Ví dụ: làm vào giấy kiểm tra, tiết sau nộp' },
        { name: 'ngay', label: 'Ngày giao', type: 'date', value: it ? it.ngay : (ngay || UI.homNay()) },
      ],
      submitText: it ? 'Lưu' : 'Giao bài',
      onSubmit: async (v) => {
        if (it) await API.put(`/api/baitap/${it.id}`, v); else await API.post('/api/baitap', v);
        UI.toast('Đã lưu');
        if (xong) xong();
      },
    });
  }

  function formLichThi(it, xong) {
    UI.formModal({
      title: it ? 'Sửa lịch kiểm tra' : 'Thêm lịch thi / kiểm tra',
      fields: [
        { name: 'mon_id', label: 'Môn học', type: 'select', value: it ? it.mon_id || '' : '', options: monOptions('— Chọn môn —') },
        { name: 'loai', label: 'Loại bài', type: 'select', value: it ? it.loai : 'kt_thuong_xuyen', options: Object.entries(LOAI_THI).map(([value, label]) => ({ value, label })) },
        { name: 'ngay', label: 'Ngày', type: 'date', required: true, value: it ? it.ngay : '', row: true },
        { name: 'gio', label: 'Giờ / tiết', value: it ? it.gio : '', placeholder: 'Tiết 2, 7h30…', row: true },
        { name: 'phong', label: 'Phòng', value: it ? it.phong : '' },
        { name: 'noi_dung', label: 'Nội dung / phạm vi ôn tập', type: 'textarea', rows: 4, value: it ? it.noi_dung : '' },
        { name: 'ghi_chu', label: 'Ghi chú', value: it ? it.ghi_chu : '', placeholder: 'Mang máy tính cầm tay, thước…' },
      ],
      onSubmit: async (v) => {
        if (it) await API.put(`/api/lichthi/${it.id}`, v); else await API.post('/api/lichthi', v);
        UI.toast('Đã lưu');
        if (xong) xong();
      },
    });
  }

  function chonLoaiDang(ngay, xong) {
    const loai = [
      ['bangtin', 'megaphone', 'Thông báo', 'pri'], ['tuyen_duong', 'star', 'Tuyên dương', 'good'], ['phe_binh', 'alert', 'Phê bình', 'bad'],
      ['baitap', 'book', 'Giao bài', 'info'], ['lichthi', 'exam', 'Lịch kiểm tra', 'warn'],
    ];
    const m = UI.modal({
      title: 'Đăng mới',
      foot: false,
      body: `<div class="menu-grid">${loai.map(([k, ic, t, c]) => `<button class="menu-tile" data-k="${k}"><span class="chip-ico ${c}">${icon(ic, 18)}</span>${t}</button>`).join('')}</div>`,
    });
    m.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      m.close();
      const k = b.dataset.k;
      if (k === 'bangtin') formBangTin(null, ngay, xong);
      else if (k === 'baitap') formBaiTap(null, ngay, xong);
      else if (k === 'lichthi') formLichThi(null, xong);
      else formGhiNhan(k, null, ngay, xong);
    });
  }

  // Hành động chung trên danh sách (duyệt / sửa / xóa / đánh dấu xong / xem ai đã đọc)
  function ganHanhDong(root, taiLai) {
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      e.preventDefault();
      const { act, kieu, id } = b.dataset;
      try {
        if (act === 'duyet') {
          await API.post(`/api/${kieu}/${id}/duyet`);
          UI.toast('Đã duyệt và đăng');
          App.capNhatHuyHieu();
          taiLai();
        } else if (act === 'xoa') {
          if (!await UI.confirm('Xóa nội dung này? Không thể hoàn tác.', { ok: 'Xóa', danger: true })) return;
          await API.del(`/api/${kieu}/${id}`);
          UI.toast('Đã xóa');
          taiLai();
        } else if (act === 'sua') {
          const it = items.get(`${kieu}:${id}`);
          if (kieu === 'ghinhan') formGhiNhan(it.loai, it, null, taiLai);
          else if (kieu === 'bangtin') formBangTin(it, null, taiLai);
          else if (kieu === 'baitap') formBaiTap(it, null, taiLai);
          else if (kieu === 'lichthi') formLichThi(it, taiLai);
        } else if (act === 'them-ghinhan') {
          formGhiNhan(b.dataset.loai, null, root.dataset.ngay, taiLai);
        } else if (act === 'xong') {
          const on = !b.classList.contains('on');
          await API.post(`/api/baitap/${id}/xong`, { hocsinh_id: Number(b.dataset.hs), xong: on });
          b.classList.toggle('on', on);
          const it = items.get(`baitap:${id}`);
          if (it) {
            it.xong_cua_toi = on ? [...(it.xong_cua_toi || []), Number(b.dataset.hs)] : (it.xong_cua_toi || []).filter(x => x !== Number(b.dataset.hs));
            const hw = b.closest('.hw');
            hw.classList.toggle('done', App.conCuaToi().every(h => it.xong_cua_toi.includes(h.id)));
          }
          if (on) UI.toast('Giỏi lắm! Đã đánh dấu hoàn thành');
        } else if (act === 'da-xem') {
          const r = await API.get(`/api/bangtin/${id}/da-xem`);
          const dong = (x) => `<div class="list-item" style="padding:8px 0"><div class="grow"><div class="t">${esc(x.ho_ten)}</div>
            <div class="s">${x.vai_tro === 'phuhuynh' ? 'Phụ huynh' : 'Học sinh'}${x.hoc_sinh ? ' · ' + esc(x.hoc_sinh) : ''}</div></div>${x.luc ? `<span class="small muted">${esc(UI.luc(x.luc))}</span>` : ''}</div>`;
          UI.modal({
            title: 'Ai đã xem thông báo',
            foot: false,
            body: `<h4 style="margin-bottom:6px">Đã xem (${r.da_xem.length})</h4>${r.da_xem.map(dong).join('') || '<div class="muted small">Chưa có ai</div>'}
              <h4 style="margin:16px 0 6px">Chưa xem (${r.chua_xem.length})</h4>${r.chua_xem.map(dong).join('') || '<div class="muted small">Tất cả đã xem 🎉</div>'}`,
          });
        } else if (act === 'tien-do') {
          const ds = await API.get(`/api/baitap/${id}/tien-do`);
          const xongDs = ds.filter(x => x.luc);
          UI.modal({
            title: 'Tiến độ làm bài',
            foot: false,
            body: `<p class="muted small" style="margin-bottom:10px">Phụ huynh / học sinh tự đánh dấu khi làm xong.</p>
              <h4>Đã xong (${xongDs.length})</h4><div class="quick" style="margin:8px 0 14px">${xongDs.map(x => `<span class="name-chip" style="background:var(--good-tint);color:var(--good)">${esc(x.ten_goi)}</span>`).join('') || '<span class="muted small">Chưa có</span>'}</div>
              <h4>Chưa đánh dấu (${ds.length - xongDs.length})</h4><div class="quick" style="margin-top:8px">${ds.filter(x => !x.luc).map(x => `<span class="name-chip">${esc(x.ten_goi)}</span>`).join('')}</div>`,
          });
        }
      } catch (err) { UI.loi(err); }
    });
  }

  // Văn bản tóm tắt một ngày để dán vào nhóm Zalo / Messenger
  function vanBanNgay(d) {
    const cd = App.lop.cai_dat;
    const ten = (g) => g.hoc_sinh.map(h => h.ten_goi).join(', ') + (g.so_ban_khac ? ` và ${g.so_ban_khac} bạn khác` : '');
    const ctx = (g) => [g.boi_canh, g.nguoi_ghi].filter(Boolean).join(' – ');
    const L = [`📅 ${UI.ngayDu(d.ngay).toUpperCase()} — ${String(cd.ten_lop).toUpperCase()}`, ''];
    if (d.bang_tin.length) {
      L.push('📢 THÔNG BÁO');
      for (const b of d.bang_tin) {
        L.push(`• ${b.tieu_de}${b.boi_canh ? ` (${b.boi_canh})` : ''}`);
        if (b.thoi_gian) L.push(`   - Thời gian: ${b.thoi_gian}`);
        if (b.dia_diem) L.push(`   - Địa điểm: ${b.dia_diem}`);
        if (b.trang_phuc) L.push(`   - Trang phục: ${b.trang_phuc}`);
        if (b.luu_y) L.push(`   - Lưu ý: ${b.luu_y}`);
        if (b.noi_dung) L.push(b.noi_dung.split('\n').map(x => `   ${x}`).join('\n'));
      }
      L.push('');
    }
    if (d.bai_tap.length) {
      L.push('📚 BÀI TẬP / NHẮC VIỆC');
      for (const b of d.bai_tap) {
        L.push(`• ${b.ten_mon || b.boi_canh || 'Chung'}${b.han_nop ? ` (hạn ${UI.dd(b.han_nop)}${b.gio_han ? ' ' + b.gio_han : ''})` : ''}:`);
        L.push(b.noi_dung.split('\n').map(x => `   ${x}`).join('\n'));
      }
      L.push('');
    }
    L.push('🌟 TUYÊN DƯƠNG');
    if (d.tuyen_duong.length) d.tuyen_duong.forEach((g, i) => L.push(`${i + 1}. ${ten(g)} — ${g.ly_do}${ctx(g) ? ` (${ctx(g)})` : ''}`));
    else L.push('Không có');
    L.push('', '⚠️ PHÊ BÌNH – NHẮC NHỞ');
    if (d.phe_binh.length) d.phe_binh.forEach((g, i) => L.push(`${i + 1}. ${ten(g)} — ${g.ly_do}${ctx(g) ? ` (${ctx(g)})` : ''}`));
    else L.push('Không có');
    return L.join('\n');
  }

  return { MUC_DO, LOAI_THI, ghiNhan, khoiGhiNhan, thongBao, baiTap, lichThi, formGhiNhan, formBangTin, formBaiTap, formLichThi, chonLoaiDang, ganHanhDong, vanBanNgay, items };
})();
