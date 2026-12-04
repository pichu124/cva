-- Cổng thông tin lớp — cấu trúc dữ liệu.
-- Chỉ dùng CREATE ... IF NOT EXISTS: chạy lại bao nhiêu lần cũng không mất dữ liệu.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  ho_ten        TEXT NOT NULL,
  -- gvcn: giáo viên chủ nhiệm (toàn quyền)
  -- bcs: ban cán sự / người phụ trách cổng thông tin (đăng tin)
  -- phuhuynh, hocsinh: chỉ xem
  vai_tro       TEXT NOT NULL CHECK (vai_tro IN ('gvcn','bcs','phuhuynh','hocsinh')),
  kiem_duyet    INTEGER NOT NULL DEFAULT 0,   -- bcs được duyệt bài của người khác
  active        INTEGER NOT NULL DEFAULT 1,
  phai_doi_mk   INTEGER NOT NULL DEFAULT 0,
  tao_luc       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,               -- sha256 của token, không lưu token thô
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS hocsinh (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  stt      INTEGER,
  ho_ten   TEXT NOT NULL,
  ten_goi  TEXT NOT NULL,                     -- tên gọi ngắn trong lớp: "Lê Hân", "Quang Minh"
  ghi_chu  TEXT NOT NULL DEFAULT '',
  active   INTEGER NOT NULL DEFAULT 1
);

-- Tài khoản phụ huynh / học sinh / ban cán sự gắn với học sinh nào.
CREATE TABLE IF NOT EXISTS lienket (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  hocsinh_id INTEGER NOT NULL REFERENCES hocsinh(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, hocsinh_id)
);

CREATE TABLE IF NOT EXISTS monhoc (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ten        TEXT NOT NULL,
  giao_vien  TEXT NOT NULL DEFAULT '',
  -- diem: chấm điểm số; nhanxet: đánh giá Đạt / Chưa đạt
  kieu       TEXT NOT NULL DEFAULT 'diem' CHECK (kieu IN ('diem','nhanxet')),
  thu_tu     INTEGER NOT NULL DEFAULT 0,
  active     INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS caidat (
  khoa    TEXT PRIMARY KEY,
  gia_tri TEXT NOT NULL
);

-- 1. BẢNG TIN
CREATE TABLE IF NOT EXISTS bangtin (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ngay        TEXT NOT NULL,                  -- ngày đăng (YYYY-MM-DD), dùng cho trang theo ngày
  tieu_de     TEXT NOT NULL,
  boi_canh    TEXT NOT NULL DEFAULT '',       -- "Sự kiện", "Sinh hoạt", "Môn Toán"...
  noi_dung    TEXT NOT NULL DEFAULT '',
  thoi_gian   TEXT NOT NULL DEFAULT '',
  dia_diem    TEXT NOT NULL DEFAULT '',
  trang_phuc  TEXT NOT NULL DEFAULT '',
  luu_y       TEXT NOT NULL DEFAULT '',
  quan_trong  INTEGER NOT NULL DEFAULT 0,
  ghim        INTEGER NOT NULL DEFAULT 0,
  trang_thai  TEXT NOT NULL DEFAULT 'da_dang' CHECK (trang_thai IN ('cho_duyet','da_dang')),
  nguoi_tao   INTEGER REFERENCES users(id),
  nguoi_duyet INTEGER REFERENCES users(id),
  tao_luc     TEXT NOT NULL DEFAULT (datetime('now')),
  sua_luc     TEXT
);
CREATE INDEX IF NOT EXISTS bangtin_ngay ON bangtin(ngay);

CREATE TABLE IF NOT EXISTS bangtin_daxem (
  bangtin_id INTEGER NOT NULL REFERENCES bangtin(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  luc        TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (bangtin_id, user_id)
);

-- 2 + 3. TUYÊN DƯƠNG và PHÊ BÌNH / KỶ LUẬT
CREATE TABLE IF NOT EXISTS ghinhan (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  loai        TEXT NOT NULL CHECK (loai IN ('tuyen_duong','phe_binh')),
  ngay        TEXT NOT NULL,
  ly_do       TEXT NOT NULL,
  boi_canh    TEXT NOT NULL DEFAULT '',       -- "Tiết Tin", "Sinh hoạt", "Cuộc thi ..."
  nguoi_ghi   TEXT NOT NULL DEFAULT '',       -- người khen / người nhắc: "thầy Quân", "giám thị"
  -- chỉ cho phê bình: nhac_nho | phe_binh | so_dau_bai | ky_luat
  muc_do      TEXT NOT NULL DEFAULT '',
  ghi_chu     TEXT NOT NULL DEFAULT '',
  trang_thai  TEXT NOT NULL DEFAULT 'da_dang' CHECK (trang_thai IN ('cho_duyet','da_dang')),
  nguoi_tao   INTEGER REFERENCES users(id),
  nguoi_duyet INTEGER REFERENCES users(id),
  tao_luc     TEXT NOT NULL DEFAULT (datetime('now')),
  sua_luc     TEXT
);
CREATE INDEX IF NOT EXISTS ghinhan_ngay ON ghinhan(ngay);

CREATE TABLE IF NOT EXISTS ghinhan_hs (
  ghinhan_id INTEGER NOT NULL REFERENCES ghinhan(id) ON DELETE CASCADE,
  hocsinh_id INTEGER NOT NULL REFERENCES hocsinh(id) ON DELETE CASCADE,
  PRIMARY KEY (ghinhan_id, hocsinh_id)
);

-- 4. NHẮC VÀ GIAO BÀI
CREATE TABLE IF NOT EXISTS baitap (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ngay        TEXT NOT NULL,                  -- ngày giao
  mon_id      INTEGER REFERENCES monhoc(id),
  boi_canh    TEXT NOT NULL DEFAULT '',       -- khi không thuộc môn nào: "Sinh hoạt"
  noi_dung    TEXT NOT NULL,
  han_nop     TEXT NOT NULL DEFAULT '',       -- YYYY-MM-DD
  gio_han     TEXT NOT NULL DEFAULT '',       -- HH:MM
  ghi_chu     TEXT NOT NULL DEFAULT '',
  trang_thai  TEXT NOT NULL DEFAULT 'da_dang' CHECK (trang_thai IN ('cho_duyet','da_dang')),
  nguoi_tao   INTEGER REFERENCES users(id),
  nguoi_duyet INTEGER REFERENCES users(id),
  tao_luc     TEXT NOT NULL DEFAULT (datetime('now')),
  sua_luc     TEXT
);
CREATE INDEX IF NOT EXISTS baitap_ngay ON baitap(ngay);

CREATE TABLE IF NOT EXISTS baitap_xong (
  baitap_id  INTEGER NOT NULL REFERENCES baitap(id) ON DELETE CASCADE,
  hocsinh_id INTEGER NOT NULL REFERENCES hocsinh(id) ON DELETE CASCADE,
  user_id    INTEGER REFERENCES users(id),
  luc        TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (baitap_id, hocsinh_id)
);

-- 5. LỊCH THI VÀ KIỂM TRA
CREATE TABLE IF NOT EXISTS lichthi (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ngay        TEXT NOT NULL,                  -- ngày thi
  mon_id      INTEGER REFERENCES monhoc(id),
  loai        TEXT NOT NULL DEFAULT 'kt_thuong_xuyen',
  gio         TEXT NOT NULL DEFAULT '',       -- "Tiết 2", "7h30"
  phong       TEXT NOT NULL DEFAULT '',
  noi_dung    TEXT NOT NULL DEFAULT '',       -- phạm vi ôn tập
  ghi_chu     TEXT NOT NULL DEFAULT '',
  trang_thai  TEXT NOT NULL DEFAULT 'da_dang' CHECK (trang_thai IN ('cho_duyet','da_dang')),
  nguoi_tao   INTEGER REFERENCES users(id),
  nguoi_duyet INTEGER REFERENCES users(id),
  tao_luc     TEXT NOT NULL DEFAULT (datetime('now')),
  sua_luc     TEXT
);
CREATE INDEX IF NOT EXISTS lichthi_ngay ON lichthi(ngay);

-- 6. KẾT QUẢ HỌC TẬP (theo Thông tư 22: thường xuyên, giữa kỳ, cuối kỳ)
CREATE TABLE IF NOT EXISTS diem (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  hocsinh_id INTEGER NOT NULL REFERENCES hocsinh(id) ON DELETE CASCADE,
  mon_id     INTEGER NOT NULL REFERENCES monhoc(id),
  hoc_ky     INTEGER NOT NULL CHECK (hoc_ky IN (1,2)),
  loai       TEXT NOT NULL CHECK (loai IN ('tx','gk','ck')),
  cot        INTEGER NOT NULL DEFAULT 1,      -- thứ tự cột điểm thường xuyên
  gia_tri    REAL,                            -- môn chấm điểm
  xep_loai   TEXT NOT NULL DEFAULT '',        -- môn nhận xét: 'Đ' / 'CĐ'
  sua_luc    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (hocsinh_id, mon_id, hoc_ky, loai, cot)
);

CREATE TABLE IF NOT EXISTS nhanxet (
  hocsinh_id INTEGER NOT NULL REFERENCES hocsinh(id) ON DELETE CASCADE,
  hoc_ky     INTEGER NOT NULL CHECK (hoc_ky IN (1,2)),
  noi_dung   TEXT NOT NULL DEFAULT '',
  sua_luc    TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (hocsinh_id, hoc_ky)
);

-- 7. THÔNG BÁO ĐẨY (Web Push)
-- Khóa bí mật của máy chủ (khóa VAPID). Tách khỏi bảng caidat vì caidat được gửi cho mọi người dùng.
CREATE TABLE IF NOT EXISTS bimat (
  khoa    TEXT PRIMARY KEY,
  gia_tri TEXT NOT NULL
);

-- Mỗi trình duyệt / điện thoại đã bật thông báo là một dòng.
CREATE TABLE IF NOT EXISTS push_dangky (
  endpoint  TEXT PRIMARY KEY,                 -- địa chỉ đẩy riêng của trình duyệt (Google / Apple / Mozilla...)
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  p256dh    TEXT NOT NULL,
  auth      TEXT NOT NULL,
  -- mã băm của phiên đăng nhập lúc bật. Phiên hết hạn / bị hủy thì máy không nhận nội dung nữa,
  -- chỉ nhận đúng một lời nhắc "đăng nhập lại" (máy có thể đã sang tay người khác).
  phien     TEXT NOT NULL DEFAULT '',
  da_nhac   INTEGER NOT NULL DEFAULT 0,
  thiet_bi  TEXT NOT NULL DEFAULT '',
  loi_cuoi  TEXT NOT NULL DEFAULT '',
  tao_luc   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS push_dangky_user ON push_dangky(user_id);

-- Hàng đợi: tin đăng trong giờ yên lặng (mặc định 22:00 – 06:00) được giữ lại tới sáng.
CREATE TABLE IF NOT EXISTS push_hangdoi (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  goi      TEXT NOT NULL,                     -- JSON { tieuDe, noiDung, hash, gop }
  gui_sau  INTEGER NOT NULL                   -- mốc thời gian (ms) sớm nhất được gửi
);
CREATE INDEX IF NOT EXISTS push_hangdoi_gui ON push_hangdoi(gui_sau);

-- Đánh dấu việc đã báo, để một bài không bị báo hai lần (duyệt → sửa → duyệt lại) và nhắc tối chỉ chạy một lần.
CREATE TABLE IF NOT EXISTS push_dabao (
  khoa TEXT PRIMARY KEY,
  luc  TEXT NOT NULL DEFAULT (datetime('now'))
);
