// Dữ liệu MẪU để dùng thử. Tên học sinh, giáo viên đều là tên giả.
//   node data/seed.js         → chỉ tạo khi cơ sở dữ liệu còn trống
//   node data/seed.js --xoa   → XÓA SẠCH rồi tạo lại (chỉ dùng cho bản thử!)
const db = require('../lib/db');
const password = require('../lib/password');
const { homNay, congNgay } = require('../lib/ngay');

const xoa = process.argv.includes('--xoa');
const coSan = db.get('SELECT COUNT(*) AS n FROM users').n;
if (coSan && !xoa) {
  console.log('Cơ sở dữ liệu đã có dữ liệu — bỏ qua tạo dữ liệu mẫu. (Dùng --xoa để tạo lại từ đầu.)');
  process.exit(0);
}

const MAT_KHAU = 'Demo1234';

db.tx(() => {
  if (xoa) {
    for (const t of ['sessions', 'bangtin_daxem', 'bangtin', 'ghinhan_hs', 'ghinhan', 'baitap_xong', 'baitap', 'lichthi',
      'diem', 'nhanxet', 'lienket', 'users', 'hocsinh', 'monhoc', 'caidat']) db.run(`DELETE FROM ${t}`);
    for (const [k, v] of Object.entries(db.CAI_DAT_MAC_DINH)) db.datCaiDat(k, v);
  }

  db.datCaiDat('ten_lop', 'Lớp 10 Anh 1');
  db.datCaiDat('truong', 'Trường THPT (bản dùng thử)');
  db.datCaiDat('khoa', 'K119');
  db.datCaiDat('nam_hoc', '2026 – 2027');
  db.datCaiDat('gvcn', 'Cô Phạm Thu Lan');
  db.datCaiDat('phu_trach', 'Đỗ Khánh Linh');
  db.datCaiDat('kiem_duyet', 'Nguyễn Minh Châu');
  db.datCaiDat('loi_ngo', [
    'Kính chào cô, các bác phụ huynh và các bạn học sinh lớp 10 Anh 1!',
    '',
    'Đây là cổng thông tin chung của lớp — nơi tổng hợp thông báo của cô, bài tập về nhà, lịch kiểm tra, cùng những lời tuyên dương và nhắc nhở hằng ngày.',
    'Mong rằng qua kênh này, các bạn chủ động hơn trong học tập; cô và các bác phụ huynh theo dõi sát sao hơn quá trình học của các con.',
    '',
    'Mọi góp ý xin gửi cho ban phụ trách cổng thông tin. Chúc tập thể lớp một năm học thật đáng nhớ!',
  ].join('\n'));

  // ---- Môn học ----
  const MON = [
    ['Toán', 'cô Lan', 'diem'], ['Ngữ văn', 'cô Hồng', 'diem'], ['Tiếng Anh', 'cô Ly', 'diem'],
    ['Vật lí', 'thầy Tuấn', 'diem'], ['Hóa học', 'cô Hạnh', 'diem'], ['Sinh học', 'thầy Khải', 'diem'],
    ['Lịch sử', 'cô Nga', 'diem'], ['Tin học', 'thầy Phát', 'diem'], ['GDQP-AN', 'thầy Toàn', 'diem'],
    ['HĐTN-HN', 'cô Vân', 'nhanxet'], ['Giáo dục thể chất', 'thầy Dũng', 'nhanxet'], ['Chuyên đề trường', 'cô Lan', 'nhanxet'],
  ];
  const monId = {};
  MON.forEach(([ten, gv, kieu], i) => {
    monId[ten] = db.run('INSERT INTO monhoc (ten, giao_vien, kieu, thu_tu) VALUES (?, ?, ?, ?)', [ten, gv, kieu, i + 1]).lastInsertRowid;
  });

  // ---- Học sinh (tên giả) ----
  const HS = [
    ['Nguyễn Hoàng Ánh Dương', 'Ánh Dương'], ['Phạm Gia Bách', 'Bách'], ['Đỗ Mạnh Cường', 'Cường'], ['Vũ Linh Chi', 'Chi'],
    ['Lê Ngọc Diệp', 'Diệp'], ['Trần Đức Duy', 'Duy'], ['Ngô Tiến Đạt', 'Đạt'], ['Bùi Hải Đăng', 'Hải Đăng'],
    ['Lê Gia Hân', 'Lê Hân'], ['Vũ Ngọc Hân', 'Vũ Hân'], ['Hoàng Minh Hiếu', 'Hiếu'], ['Phan Thái Hòa', 'Hòa'],
    ['Trần Mạnh Hùng', 'Hùng'], ['Đặng Bảo Khang', 'Khang'], ['Đỗ Khánh Linh', 'Khánh Linh'], ['Trịnh Đăng Khôi', 'Khôi'],
    ['Vương Lan Anh', 'Lan Anh'], ['Cao Thành Long', 'Long'], ['Nguyễn Minh Châu', 'Minh Châu'], ['Mai Kim Ngân', 'Ngân'],
    ['Lý Minh Nhật', 'Nhật'], ['Hồ Quỳnh Như', 'Như'], ['Tạ Hồng Phúc', 'Phúc'], ['Đinh Quang Minh', 'Quang Minh'],
    ['Nguyễn Tú Quyên', 'Quyên'], ['Kiều Thanh Tâm', 'Tâm'], ['Lưu Thanh Hà', 'Thanh Hà'], ['Phí Đức Thịnh', 'Thịnh'],
    ['Dương Bảo Trâm', 'Trâm'], ['Chu Phương Uyên', 'Uyên'], ['Lại Quốc Việt', 'Việt'], ['Tô Mai Xuân', 'Xuân'],
  ];
  const hs = {};
  HS.forEach(([hoTen, tenGoi], i) => {
    hs[tenGoi] = db.run('INSERT INTO hocsinh (stt, ho_ten, ten_goi) VALUES (?, ?, ?)', [i + 1, hoTen, tenGoi]).lastInsertRowid;
  });

  // ---- Tài khoản dùng thử ----
  const tk = (username, hoTen, vaiTro, kiemDuyet = 0, lienKet = []) => {
    const id = db.run('INSERT INTO users (username, password_hash, ho_ten, vai_tro, kiem_duyet) VALUES (?, ?, ?, ?, ?)',
      [username, password.hash(MAT_KHAU), hoTen, vaiTro, kiemDuyet]).lastInsertRowid;
    for (const ten of lienKet) db.run('INSERT INTO lienket (user_id, hocsinh_id) VALUES (?, ?)', [id, hs[ten]]);
    return id;
  };
  const gv = tk('cochunhiem', 'Cô Phạm Thu Lan', 'gvcn');
  const pt = tk('phutrach', 'Đỗ Khánh Linh', 'bcs', 0, ['Khánh Linh']);
  tk('kiemduyet', 'Nguyễn Minh Châu', 'bcs', 1, ['Minh Châu']);
  const ph = tk('phuhuynh', 'Phụ huynh em Lý Minh Nhật', 'phuhuynh', 0, ['Nhật']);
  tk('phuhuynh2', 'Phụ huynh em Mai Kim Ngân', 'phuhuynh', 0, ['Ngân']);
  tk('hocsinh', 'Lý Minh Nhật', 'hocsinh', 0, ['Nhật']);

  const hn = homNay();
  const N = (lui) => congNgay(hn, -lui);

  // ---- Bảng tin ----
  const bt = (lui, o) => db.run(`INSERT INTO bangtin (ngay, tieu_de, boi_canh, noi_dung, thoi_gian, dia_diem, trang_phuc, luu_y, quan_trong, ghim, trang_thai, nguoi_tao)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [N(lui), o.tieu_de, o.boi_canh || '', o.noi_dung || '', o.thoi_gian || '', o.dia_diem || '',
    o.trang_phuc || '', o.luu_y || '', o.quan_trong ? 1 : 0, o.ghim ? 1 : 0, o.trang_thai || 'da_dang', o.nguoi_tao || gv]).lastInsertRowid;

  bt(16, {
    tieu_de: 'Tổng duyệt chương trình chào mừng Ngày Nhà giáo Việt Nam 20/11', boi_canh: 'Sự kiện',
    thoi_gian: '7h00 – 8h00', dia_diem: 'Sân khấu nhà S',
    trang_phuc: 'Đồng phục áo sơ mi, vest và quần/váy. Đeo đầy đủ huy hiệu.',
    luu_y: 'Có mặt và ổn định vị trí theo đúng sơ đồ trước 6h50.', quan_trong: 1, nguoi_tao: pt,
  });
  bt(16, {
    tieu_de: 'Lễ chào mừng Ngày Nhà giáo Việt Nam 20/11 và ngày hội truyền thống trường', boi_canh: 'Sự kiện',
    thoi_gian: '8h00 – 10h00', dia_diem: 'Sân khấu nhà S',
    trang_phuc: 'Đồng phục áo sơ mi, vest và quần/váy. Đeo đầy đủ huy hiệu.',
    luu_y: 'Tập trung đúng giờ, không rời khỏi chỗ ngồi trong suốt buổi lễ. Điểm trừ do BTC ghi nhận tính hệ số 2.',
    noi_dung: '- Toàn bộ học sinh để xe trong nhà xe, không để ngoài cổng trường.\n- Không mang theo túi, balo; GVCN thu điện thoại đến khi buổi lễ kết thúc.\n- Dự báo trời trở lạnh, các con nhớ mặc ấm và đúng quy định trang phục.',
    quan_trong: 1, nguoi_tao: pt,
  });
  bt(11, { tieu_de: 'Bắt đầu nhận đăng ký Secret Santa của lớp', boi_canh: 'Sinh hoạt lớp', noi_dung: 'Các bạn đăng ký với lớp trưởng trước thứ Sáu. Giá trị quà tối đa 50.000đ.', nguoi_tao: pt });
  bt(4, {
    tieu_de: 'Từ tuần sau, tiết Chào cờ không chào cờ sẽ học Toán', boi_canh: 'Môn Toán',
    noi_dung: 'Từ thứ Hai tuần sau trở đi, nếu không phải chào cờ thì tiết Chào cờ sẽ học Toán. Các con mang đầy đủ sách vở.',
  });
  bt(3, { tieu_de: 'Mở tài khoản ngân hàng cá nhân để nhận học bổng', boi_canh: 'Sinh hoạt', noi_dung: 'Phụ huynh hỗ trợ con tạo tài khoản ngân hàng cá nhân, gửi số tài khoản cho GVCN trước ngày 10/12.' });
  bt(2, { tieu_de: 'Ngày hội sách của thư viện trường', boi_canh: 'Hoạt động trường', noi_dung: 'Thư viện tổ chức ngày hội sách với chủ đề "Beyond the pages". Khuyến khích, không bắt buộc.', dia_diem: 'Thư viện trường', nguoi_tao: pt });
  bt(0, {
    tieu_de: 'Họp phụ huynh giữa học kỳ I', boi_canh: 'Phụ huynh', quan_trong: 1, ghim: 1,
    thoi_gian: '8h00 Chủ nhật 13/12', dia_diem: 'Phòng học lớp 10 Anh 1',
    noi_dung: 'Kính mời quý phụ huynh tới dự họp phụ huynh giữa học kỳ I.\nNội dung: tình hình học tập, nề nếp của lớp; kế hoạch ôn tập cuối kỳ; kết quả kiểm tra giữa kỳ.',
    luu_y: 'Phụ huynh không dự được vui lòng báo cô chủ nhiệm trước.',
  });
  bt(0, { tieu_de: 'Nháp: thông báo thu quỹ lớp học kỳ I', boi_canh: 'Quỹ lớp', noi_dung: 'Ban cán sự đang soạn, chờ cô duyệt.', trang_thai: 'cho_duyet', nguoi_tao: pt });

  // ---- Tuyên dương / Phê bình ----
  const gn = (lui, loai, ten, lyDo, boiCanh, nguoiGhi, mucDo = '', o = {}) => {
    const id = db.run(`INSERT INTO ghinhan (loai, ngay, ly_do, boi_canh, nguoi_ghi, muc_do, ghi_chu, trang_thai, nguoi_tao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [loai, N(lui), lyDo, boiCanh, nguoiGhi, mucDo, o.ghi_chu || '', o.trang_thai || 'da_dang', o.nguoi_tao || pt]).lastInsertRowid;
    for (const t of ten) db.run('INSERT INTO ghinhan_hs (ghinhan_id, hocsinh_id) VALUES (?, ?)', [id, hs[t]]);
  };
  const TD = 'tuyen_duong';
  const PB = 'phe_binh';
  gn(16, PB, ['Cường', 'Nhật', 'Diệp', 'Vũ Hân', 'Long', 'Thịnh'], 'Quên phiếu học tập', 'Tiết HĐTN-HN', 'cô Vân', 'nhac_nho');
  gn(16, PB, ['Hòa', 'Khang'], 'Không nộp / nộp quá hạn', 'Cuộc thi trực tuyến tìm hiểu về chuyển đổi số tuần 3', 'cô Lan', 'nhac_nho');
  gn(16, TD, ['Khánh Linh', 'Ngân', 'Diệp', 'Lê Hân', 'Việt'], 'Điểm tốt do xung phong', 'Tiết Tin', 'thầy Phát');
  gn(16, TD, ['Ngân'], 'Đóng góp cho tập thể lớp', 'Cuộc thi trực tuyến tìm hiểu về chuyển đổi số tuần 3', 'cô Lan');
  gn(16, TD, ['Bách', 'Hiếu', 'Quang Minh'], 'Làm tốt trách nhiệm', 'Nộp kế hoạch nhỏ của lớp', 'cô Lan');
  gn(11, PB, ['Khang', 'Nhật'], 'Dùng điện thoại dưới sân trường', 'Lễ 20/11', 'cô Lan', 'phe_binh');
  gn(11, PB, ['Như', 'Khang'], 'Nghịch, trêu đùa trong giờ học', 'Tiết Lịch sử', 'cô Nga', 'nhac_nho');
  gn(11, PB, ['Uyên'], 'Sai đồng phục', 'Thi đua', 'giám thị', 'nhac_nho');
  gn(11, TD, ['Ngân'], 'Đóng góp cho tập thể lớp', 'Cuộc thi trực tuyến tìm hiểu về chuyển đổi số tuần 4', 'cô Lan');
  gn(9, PB, ['Nhật'], 'Quên thẻ học sinh', 'Sinh hoạt', 'giám thị', 'nhac_nho');
  gn(9, TD, ['Khánh Linh', 'Ngân', 'Ánh Dương', 'Hải Đăng'], 'Hăng hái xung phong', 'Tiết HĐTN-HN', 'cô Vân');
  gn(9, TD, ['Ngân', 'Khang', 'Lê Hân', 'Trâm'], 'Hăng hái xung phong lên bảng làm bài', 'Tiết Hóa', 'cô Hạnh');
  gn(4, PB, ['Duy', 'Vũ Hân'], 'Làm việc riêng trong giờ', 'Tiết Ngữ văn', 'cô Hồng', 'nhac_nho');
  gn(4, PB, ['Ánh Dương', 'Vũ Hân', 'Nhật'], 'Không xem bài giảng trên app ôn luyện', 'Môn Toán', 'cô Lan', 'nhac_nho');
  gn(4, TD, ['Khang', 'Lê Hân'], 'Hăng hái, 10 điểm miệng', 'Tiết Toán', 'cô Lan');
  gn(3, PB, ['Phúc', 'Bách', 'Hiếu', 'Long', 'Cường', 'Duy', 'Hòa'], 'Nghịch ngợm, làm vỡ dụng cụ thí nghiệm', 'Tiết Sinh học', 'thầy Khải', 'phe_binh');
  gn(3, TD, ['Lê Hân', 'Khang', 'Quang Minh', 'Thanh Hà', 'Bách', 'Quyên', 'Phúc'], '10 điểm miệng', 'Tiết Toán', 'cô Lan');
  gn(3, TD, ['Hải Đăng', 'Phúc', 'Vũ Hân', 'Ngân', 'Khánh Linh', 'Duy'], 'Hall of Fame – Best questions – Project 1', 'Tiết Tiếng Anh', 'cô Ly');
  gn(2, TD, ['Hải Đăng', 'Khang', 'Việt', 'Lê Hân', 'Hòa'], 'Hăng hái phát biểu', 'Tiết Tin', 'thầy Phát');
  gn(1, PB, ['Long'], 'Không đeo thẻ học sinh', 'Sinh hoạt', 'giám thị', 'nhac_nho');
  gn(1, PB, ['Nhật', 'Long'], 'Mặc quần ngắn', 'Tiết GDQP-AN', 'thầy Toàn', 'so_dau_bai');
  gn(1, TD, ['Lê Hân', 'Khang', 'Hòa'], 'Hăng hái phát biểu', 'Tiết Tiếng Anh', 'cô Ly');
  gn(0, TD, ['Nhật', 'Uyên', 'Xuân'], 'Tiến bộ rõ rệt, điểm kiểm tra 15 phút cao', 'Tiết Vật lí', 'thầy Tuấn');
  gn(0, PB, ['Đạt'], 'Đi học muộn', 'Đầu giờ', 'cờ đỏ', 'nhac_nho', { trang_thai: 'cho_duyet' });

  // ---- Bài tập ----
  const bai = (lui, mon, noiDung, hanLui = null, gio = '', o = {}) => db.run(
    'INSERT INTO baitap (ngay, mon_id, boi_canh, noi_dung, han_nop, gio_han, ghi_chu, trang_thai, nguoi_tao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [N(lui), mon ? monId[mon] : null, o.boi_canh || '', noiDung, hanLui === null ? '' : N(hanLui), gio, o.ghi_chu || '', 'da_dang', pt]).lastInsertRowid;
  bai(11, 'Toán', '- Soạn bài 8\n- Xem bài giảng trên app ôn luyện, tóm tắt và làm bài trong phiếu', 5, '20:00');
  bai(11, 'Ngữ văn', '- Soạn "Hiền tài là nguyên khí quốc gia"\n- Tìm hiểu về hiện tượng chảy máu chất xám');
  bai(9, 'Hóa học', 'Hoàn thành phiếu "Cấu tạo bảng tuần hoàn"', 7);
  bai(9, 'HĐTN-HN', 'Hoàn thành phiếu "Năng lực bản thân"', 2);
  bai(4, 'Toán', 'Làm phiếu "Khái niệm vectơ – Tổng, hiệu hai vectơ"', 1);
  bai(4, 'Lịch sử', 'Làm bài luyện tập và vận dụng cuối bài 6 (làm vào giấy kiểm tra, tiết sau nộp)', 0);
  bai(4, 'Chuyên đề trường', 'Phỏng vấn một cựu học sinh của trường, ghi lại câu chuyện (1 trang A4)', -10);
  bai(3, 'Toán', 'Bài 1 – 4 trong phiếu "Tích của vectơ với một số"', 0);
  bai(3, 'Tiếng Anh', 'Bài tập làm phim theo nhóm (Project 2) — nộp link video', -6, '21:00');
  bai(3, 'Sinh học', 'Viết báo cáo thí nghiệm thực hành', -3);
  bai(2, 'Hóa học', 'Chuẩn bị sản phẩm (kem, trò chơi, bảng tuần hoàn) cho hoạt động trải nghiệm STEM "Bảng tuần hoàn – Liên kết hóa học"', -5);
  bai(1, 'Vật lí', 'Làm phiếu bài tập cuối chương II', -2);
  bai(1, 'GDQP-AN', 'Luyện tập các lệnh đội ngũ');
  const btHomNay = bai(0, 'Ngữ văn', 'Soạn bài "Chữ bầu lên nhà thơ" (trích). Tuần sau kiểm tra giữa kỳ Ngữ văn.', -3);
  bai(0, null, 'Đăng ký tham gia Secret Santa với lớp trưởng', -1, '', { boi_canh: 'Sinh hoạt lớp' });
  db.run('INSERT INTO baitap_xong (baitap_id, hocsinh_id, user_id) VALUES (?, ?, ?)', [btHomNay, hs['Ngân'], gv]);

  // ---- Lịch thi ----
  const thi = (lui, mon, loai, gio, noiDung, phong = '') => db.run(
    'INSERT INTO lichthi (ngay, mon_id, loai, gio, phong, noi_dung, trang_thai, nguoi_tao) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [N(lui), monId[mon], loai, gio, phong, noiDung, 'da_dang', gv]);
  thi(14, 'Toán', 'kt_thuong_xuyen', 'Tiết 3', 'Hệ thức lượng trong tam giác');
  thi(6, 'Tiếng Anh', 'giua_ky', 'Tiết 1 – 2', 'Unit 1 – 4: ngữ pháp, từ vựng, đọc hiểu, viết đoạn văn', 'Phòng 204');
  thi(-3, 'Ngữ văn', 'giua_ky', 'Tiết 2 – 3', 'Đọc hiểu văn bản nghị luận; viết bài văn nghị luận xã hội về một vấn đề của tuổi trẻ');
  thi(-5, 'Toán', 'kt_thuong_xuyen', 'Tiết 4', 'Vectơ: tổng, hiệu, tích với một số');
  thi(-8, 'Vật lí', 'giua_ky', 'Tiết 1', 'Chương I và chương II');
  thi(-17, 'Hóa học', 'cuoi_ky', '7h30', 'Toàn bộ chương trình học kỳ I', 'Theo danh sách phòng thi');
  thi(-19, 'Toán', 'cuoi_ky', '7h30', 'Toàn bộ chương trình học kỳ I', 'Theo danh sách phòng thi');

  // ---- Điểm (học kỳ I, đã có TX và một số điểm giữa kỳ) ----
  let hat = 7;
  const ngauNhien = () => { hat = (hat * 9301 + 49297) % 233280; return hat / 233280; };
  const diem = (hid, mon, loai, cot, v) => db.run('INSERT INTO diem (hocsinh_id, mon_id, hoc_ky, loai, cot, gia_tri, xep_loai) VALUES (?, ?, 1, ?, ?, ?, ?)',
    [hid, monId[mon], loai, cot, typeof v === 'number' ? v : null, typeof v === 'string' ? v : '']);
  const coGK = ['Toán', 'Vật lí', 'Tin học', 'Lịch sử'];
  for (const [, tenGoi] of HS) {
    const nen = 6.5 + ngauNhien() * 2.8;
    for (const [ten, , kieu] of MON) {
      if (kieu === 'nhanxet') {
        diem(hs[tenGoi], ten, 'tx', 1, ngauNhien() > 0.08 ? 'Đ' : 'CĐ');
        diem(hs[tenGoi], ten, 'tx', 2, 'Đ');
        continue;
      }
      const soTX = ten === 'GDQP-AN' ? 2 : 3;
      for (let c = 1; c <= soTX; c++) diem(hs[tenGoi], ten, 'tx', c, Math.min(10, Math.round((nen + (ngauNhien() - 0.4) * 2.6) * 2) / 2));
      if (coGK.includes(ten)) diem(hs[tenGoi], ten, 'gk', 1, Math.min(10, Math.round((nen + (ngauNhien() - 0.5) * 2.4) * 4) / 4));
    }
  }
  db.run('INSERT INTO nhanxet (hocsinh_id, hoc_ky, noi_dung) VALUES (?, 1, ?)', [hs['Nhật'],
    'Con nhanh nhẹn, tiếp thu tốt, đặc biệt tiến bộ ở môn Vật lí. Cần chú ý hơn về nề nếp: mang đủ thẻ học sinh, đồng phục đúng quy định và hạn chế dùng điện thoại ở trường.']);

  // Phụ huynh demo đã đọc một vài thông báo cũ
  for (const r of db.all("SELECT id FROM bangtin WHERE ngay < ? AND trang_thai = 'da_dang'", [N(3)])) {
    db.run('INSERT INTO bangtin_daxem (bangtin_id, user_id) VALUES (?, ?)', [r.id, ph]);
  }
});

console.log('Đã tạo dữ liệu mẫu (tên đều là tên giả). Tài khoản dùng thử, mật khẩu chung:', MAT_KHAU);
console.log('  cochunhiem  — giáo viên chủ nhiệm (toàn quyền)');
console.log('  phutrach    — ban cán sự phụ trách cổng thông tin (bài đăng chờ duyệt)');
console.log('  kiemduyet   — ban cán sự có quyền kiểm duyệt');
console.log('  phuhuynh    — phụ huynh em Lý Minh Nhật');
console.log('  hocsinh     — học sinh Lý Minh Nhật');
