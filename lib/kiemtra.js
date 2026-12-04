// Làm sạch dữ liệu gửi lên theo một bảng mô tả trường.
//   fields = { ten: { type: 'text'|'longtext'|'date'|'time'|'int'|'bool'|'enum', required, max, values } }
const { laNgay } = require('./ngay');
const { HttpError } = require('./quyen');

function lamSach(body, fields, { partial = false } = {}) {
  const src = body && typeof body === 'object' ? body : {};
  const out = {};
  for (const [ten, f] of Object.entries(fields)) {
    if (partial && !(ten in src)) continue;
    let v = src[ten];
    const nhan = f.label || ten;
    if (v === undefined || v === null) v = '';
    switch (f.type) {
      case 'int': {
        if (v === '') { if (f.required) throw new HttpError(400, `Thiếu ${nhan}`); out[ten] = null; continue; }
        const n = Number(v);
        if (!Number.isInteger(n)) throw new HttpError(400, `${nhan} không hợp lệ`);
        out[ten] = n; continue;
      }
      case 'bool': out[ten] = v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0; continue;
      default: break;
    }
    v = String(v).replace(/\r\n/g, '\n');
    v = f.type === 'longtext' ? v.replace(/\s+$/, '').replace(/^\n+/, '') : v.trim();
    if (!v) {
      if (f.required) throw new HttpError(400, `Vui lòng nhập ${nhan}`);
      out[ten] = ''; continue;
    }
    const max = f.max || (f.type === 'longtext' ? 5000 : 300);
    if (v.length > max) throw new HttpError(400, `${nhan} quá dài (tối đa ${max} ký tự)`);
    if (f.type === 'date' && !laNgay(v)) throw new HttpError(400, `${nhan} không đúng định dạng ngày`);
    if (f.type === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw new HttpError(400, `${nhan} không đúng định dạng giờ`);
    if (f.type === 'enum' && !f.values.includes(v)) throw new HttpError(400, `${nhan} không hợp lệ`);
    out[ten] = v;
  }
  return out;
}

// Bọc handler async để lỗi rơi về một chỗ
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { lamSach, wrap };
