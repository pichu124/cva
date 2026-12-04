// Sao lưu cơ sở dữ liệu ra thư mục backups/ (hoặc BACKUP_DIR). Giữ 30 bản gần nhất.
//   npm run backup
const fs = require('fs');
const path = require('path');
const db = require('../lib/db');

const DIR = path.resolve(process.env.BACKUP_DIR || path.join(__dirname, '..', 'backups'));
fs.mkdirSync(DIR, { recursive: true });
const ten = `lop-${new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19)}.db`;
const dich = path.join(DIR, ten);

db.conn.backup(dich).then(() => {
  console.log(`Đã sao lưu: ${dich}`);
  const cu = fs.readdirSync(DIR).filter(f => /^lop-.*\.db$/.test(f)).sort();
  for (const f of cu.slice(0, Math.max(0, cu.length - 30))) fs.unlinkSync(path.join(DIR, f));
}).catch((e) => { console.error('Sao lưu thất bại:', e.message); process.exit(1); });
