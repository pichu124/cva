// Kết nối SQLite dùng chung. Dữ liệu nằm ở DATA_DIR (mặc định ./data).
// Khi chạy thật, hãy đặt DATA_DIR ra ngoài thư mục mã nguồn.
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'lop.db');

const conn = new Database(DB_FILE);
conn.pragma('journal_mode = WAL');
conn.pragma('foreign_keys = ON');
conn.pragma('busy_timeout = 5000');
conn.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

const CAI_DAT_MAC_DINH = {
  ten_lop: 'Lớp 10 Anh 1',
  truong: 'THPT Chu Văn An',
  khoa: 'K119',
  nam_hoc: '2026 – 2027',
  gvcn: '',
  phu_trach: '',
  kiem_duyet: '',
  loi_ngo: '',
  hoc_ky_hien_tai: '1',
  // Phụ huynh/học sinh có xem được phê bình của bạn khác không (mặc định: không)
  phe_binh_cong_khai: '0',
  // Tuyên dương lan tỏa cho cả lớp xem (mặc định: có)
  tuyen_duong_cong_khai: '1',
  // Bài của ban cán sự (không có quyền kiểm duyệt) phải chờ duyệt mới hiện với phụ huynh
  can_duyet: '1',
  // Thông báo đẩy: giờ yên lặng (giữ tin tới sáng) và nhắc việc buổi tối
  push_yen_tu: '22:00',
  push_yen_den: '06:00',
  push_nhac_toi: '1',
  push_gio_nhac: '19:30',
};
const themMacDinh = conn.prepare('INSERT OR IGNORE INTO caidat (khoa, gia_tri) VALUES (?, ?)');
for (const [k, v] of Object.entries(CAI_DAT_MAC_DINH)) themMacDinh.run(k, v);

const cache = new Map();
function stmt(sql) {
  let s = cache.get(sql);
  if (!s) { s = conn.prepare(sql); cache.set(sql, s); }
  return s;
}

const db = {
  conn,
  DATA_DIR,
  DB_FILE,
  all: (sql, params = []) => stmt(sql).all(...[].concat(params)),
  get: (sql, params = []) => stmt(sql).get(...[].concat(params)),
  run: (sql, params = []) => stmt(sql).run(...[].concat(params)),
  tx: (fn) => conn.transaction(fn)(),
  caiDat() {
    const out = {};
    for (const r of stmt('SELECT khoa, gia_tri FROM caidat').all()) out[r.khoa] = r.gia_tri;
    return out;
  },
  datCaiDat(khoa, giaTri) {
    stmt('INSERT INTO caidat (khoa, gia_tri) VALUES (?, ?) ON CONFLICT(khoa) DO UPDATE SET gia_tri = excluded.gia_tri')
      .run(khoa, String(giaTri));
  },
  CAI_DAT_MAC_DINH,
};

module.exports = db;
