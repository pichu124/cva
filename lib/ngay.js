// "Hôm nay" của lớp luôn tính theo giờ Việt Nam (UTC+7), không theo múi giờ máy chủ.
const LECH = 7 * 60 * 60 * 1000;

function homNay(moc = Date.now()) {
  return new Date(moc + LECH).toISOString().slice(0, 10);
}
function bayGio(moc = Date.now()) {
  return new Date(moc + LECH).toISOString().slice(11, 16);
}
function congNgay(ngay, soNgay) {
  const d = new Date(`${ngay}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + soNgay);
  return d.toISOString().slice(0, 10);
}
function laNgay(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
// Thứ Hai đầu tuần của một ngày
function dauTuan(ngay) {
  const d = new Date(`${ngay}T00:00:00Z`);
  const thu = d.getUTCDay() || 7;
  return congNgay(ngay, 1 - thu);
}

module.exports = { homNay, bayGio, congNgay, laNgay, dauTuan };
