// 6. KẾT QUẢ HỌC TẬP — điểm thường xuyên (TX), giữa kỳ (GK), cuối kỳ (CK).
// Điểm trung bình môn học kỳ theo Thông tư 22/2021:
//   ĐTBmhk = (Tổng điểm TX + 2 × GK + 3 × CK) / (Số điểm TX + 5)
//   ĐTB cả năm = (ĐTB HK1 + 2 × ĐTB HK2) / 3
// Điểm chỉ GVCN nhập; phụ huynh / học sinh chỉ xem được điểm của chính con mình.
const express = require('express');
const db = require('../lib/db');
const { chiGV, laGV, hocSinhCuaToi, HttpError } = require('../lib/quyen');

const router = express.Router();

const lam1 = (x) => Math.round(x * 10) / 10;

function tinhTB(tx, gk, ck) {
  const ds = tx.filter(v => typeof v === 'number');
  if (typeof gk !== 'number' || typeof ck !== 'number' || !ds.length) return null;
  return lam1((ds.reduce((a, b) => a + b, 0) + 2 * gk + 3 * ck) / (ds.length + 5));
}

function bangDiemHocSinh(hocsinhId) {
  const mon = db.all(`SELECT m.id, m.ten, m.kieu, m.giao_vien FROM monhoc m
    WHERE m.active = 1 OR EXISTS (SELECT 1 FROM diem d WHERE d.mon_id = m.id AND d.hocsinh_id = ?)
    ORDER BY m.thu_tu, m.id`, [hocsinhId]);
  const diem = db.all('SELECT * FROM diem WHERE hocsinh_id = ? ORDER BY hoc_ky, loai, cot', [hocsinhId]);
  return mon.map(m => {
    const out = { ...m, hk: {} };
    for (const hk of [1, 2]) {
      const cua = diem.filter(d => d.mon_id === m.id && d.hoc_ky === hk);
      const gt = (d) => (m.kieu === 'diem' ? d.gia_tri : d.xep_loai);
      const tx = cua.filter(d => d.loai === 'tx').sort((a, b) => a.cot - b.cot).map(gt);
      const gkRow = cua.find(d => d.loai === 'gk');
      const ckRow = cua.find(d => d.loai === 'ck');
      const gk = gkRow ? gt(gkRow) : null;
      const ck = ckRow ? gt(ckRow) : null;
      out.hk[hk] = { tx, gk, ck, tb: m.kieu === 'diem' ? tinhTB(tx, gk, ck) : null };
    }
    const t1 = out.hk[1].tb;
    const t2 = out.hk[2].tb;
    out.ca_nam = t1 !== null && t2 !== null ? lam1((t1 + 2 * t2) / 3) : null;
    return out;
  });
}

router.get('/ketqua/hocsinh/:id', (req, res) => {
  const id = Number(req.params.id);
  // Ban cán sự KHÔNG xem được điểm của bạn khác — chỉ GVCN và người gắn với chính học sinh đó
  if (!laGV(req.user) && !hocSinhCuaToi(req.user).includes(id)) {
    throw new HttpError(403, 'Không có quyền xem kết quả của học sinh này');
  }
  const hs = db.get('SELECT id, stt, ho_ten, ten_goi FROM hocsinh WHERE id = ?', [id]);
  if (!hs) throw new HttpError(404, 'Không tìm thấy học sinh');
  const nx = {};
  for (const r of db.all('SELECT hoc_ky, noi_dung, sua_luc FROM nhanxet WHERE hocsinh_id = ?', [id])) nx[r.hoc_ky] = r;
  res.json({ hoc_sinh: hs, mon: bangDiemHocSinh(id), nhan_xet: nx });
});

// Bảng nhập điểm một môn cho cả lớp (GVCN)
router.get('/ketqua/bang', chiGV, (req, res) => {
  const mon = db.get('SELECT * FROM monhoc WHERE id = ?', [Number(req.query.mon)]);
  if (!mon) throw new HttpError(404, 'Chọn môn học');
  const hk = Number(req.query.hk) === 2 ? 2 : 1;
  const hs = db.all('SELECT id, stt, ho_ten, ten_goi FROM hocsinh WHERE active = 1 ORDER BY stt, ho_ten');
  const diem = db.all('SELECT * FROM diem WHERE mon_id = ? AND hoc_ky = ?', [mon.id, hk]);
  let soCot = 0;
  for (const h of hs) {
    const cua = diem.filter(d => d.hocsinh_id === h.id);
    const gt = (d) => (mon.kieu === 'diem' ? d.gia_tri : d.xep_loai);
    h.tx = {};
    for (const d of cua.filter(x => x.loai === 'tx')) { h.tx[d.cot] = gt(d); soCot = Math.max(soCot, d.cot); }
    const g = cua.find(x => x.loai === 'gk');
    const c = cua.find(x => x.loai === 'ck');
    h.gk = g ? gt(g) : null;
    h.ck = c ? gt(c) : null;
    h.tb = mon.kieu === 'diem' ? tinhTB(Object.values(h.tx), h.gk, h.ck) : null;
  }
  res.json({ mon, hoc_ky: hk, so_cot_tx: Math.max(soCot, mon.kieu === 'diem' ? 4 : 3), hoc_sinh: hs });
});

router.put('/ketqua/bang', chiGV, (req, res) => {
  const b = req.body || {};
  const mon = db.get('SELECT * FROM monhoc WHERE id = ?', [Number(b.mon)]);
  if (!mon) throw new HttpError(400, 'Môn học không hợp lệ');
  const hk = Number(b.hk) === 2 ? 2 : 1;
  const ds = Array.isArray(b.diem) ? b.diem : [];
  if (ds.length > 5000) throw new HttpError(400, 'Quá nhiều điểm trong một lần lưu');
  const hsHopLe = new Set(db.all('SELECT id FROM hocsinh').map(r => r.id));
  let luu = 0;
  db.tx(() => {
    for (const d of ds) {
      const hid = Number(d.hocsinh_id);
      const loai = ['tx', 'gk', 'ck'].includes(d.loai) ? d.loai : null;
      const cot = loai === 'tx' ? Number(d.cot) : 1;
      if (!hsHopLe.has(hid) || !loai || !Number.isInteger(cot) || cot < 1 || cot > 20) throw new HttpError(400, 'Dữ liệu điểm không hợp lệ');
      const raw = d.gia_tri === null || d.gia_tri === undefined ? '' : String(d.gia_tri).trim().replace(',', '.');
      if (raw === '') {
        db.run('DELETE FROM diem WHERE hocsinh_id=? AND mon_id=? AND hoc_ky=? AND loai=? AND cot=?', [hid, mon.id, hk, loai, cot]);
        continue;
      }
      let giaTri = null;
      let xepLoai = '';
      if (mon.kieu === 'diem') {
        giaTri = Number(raw);
        if (!Number.isFinite(giaTri) || giaTri < 0 || giaTri > 10) throw new HttpError(400, `Điểm "${raw}" không hợp lệ (0 – 10)`);
        giaTri = Math.round(giaTri * 100) / 100;
      } else {
        const up = raw.toUpperCase();
        xepLoai = ['Đ', 'D', 'ĐẠT', 'DAT'].includes(up) ? 'Đ' : ['CĐ', 'CD', 'CHƯA ĐẠT', 'CHUA DAT'].includes(up) ? 'CĐ' : '';
        if (!xepLoai) throw new HttpError(400, `"${raw}" không hợp lệ — nhập Đ hoặc CĐ`);
      }
      db.run(`INSERT INTO diem (hocsinh_id, mon_id, hoc_ky, loai, cot, gia_tri, xep_loai, sua_luc) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(hocsinh_id, mon_id, hoc_ky, loai, cot) DO UPDATE SET gia_tri = excluded.gia_tri, xep_loai = excluded.xep_loai, sua_luc = excluded.sua_luc`,
      [hid, mon.id, hk, loai, cot, giaTri, xepLoai]);
      luu++;
    }
  });
  res.json({ ok: true, luu });
});

router.put('/ketqua/nhanxet', chiGV, (req, res) => {
  const hid = Number((req.body || {}).hocsinh_id);
  const hk = Number(req.body.hk) === 2 ? 2 : 1;
  const nd = String(req.body.noi_dung || '').trim().slice(0, 3000);
  if (!db.get('SELECT 1 FROM hocsinh WHERE id = ?', [hid])) throw new HttpError(404, 'Không tìm thấy học sinh');
  db.run(`INSERT INTO nhanxet (hocsinh_id, hoc_ky, noi_dung, sua_luc) VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(hocsinh_id, hoc_ky) DO UPDATE SET noi_dung = excluded.noi_dung, sua_luc = excluded.sua_luc`, [hid, hk, nd]);
  res.json({ ok: true });
});

// Nhận xét cả lớp trên một trang (cuối học kỳ)
router.get('/ketqua/nhanxet-lop', chiGV, (req, res) => {
  const hk = Number(req.query.hk) === 2 ? 2 : 1;
  res.json(db.all(`SELECT h.id, h.stt, h.ho_ten, h.ten_goi, COALESCE(n.noi_dung, '') AS noi_dung
    FROM hocsinh h LEFT JOIN nhanxet n ON n.hocsinh_id = h.id AND n.hoc_ky = ?
    WHERE h.active = 1 ORDER BY h.stt, h.ho_ten`, [hk]));
});
router.put('/ketqua/nhanxet-lop', chiGV, (req, res) => {
  const hk = Number((req.body || {}).hk) === 2 ? 2 : 1;
  const ds = Array.isArray(req.body.ds) ? req.body.ds.slice(0, 200) : [];
  const luu = db.tx(() => {
    let n = 0;
    for (const x of ds) {
      const hid = Number((x || {}).hocsinh_id);
      if (!Number.isInteger(hid) || !db.get('SELECT 1 FROM hocsinh WHERE id = ?', [hid])) continue;
      const nd = String(x.noi_dung ?? '').trim().slice(0, 3000);
      db.run(`INSERT INTO nhanxet (hocsinh_id, hoc_ky, noi_dung, sua_luc) VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(hocsinh_id, hoc_ky) DO UPDATE SET noi_dung = excluded.noi_dung, sua_luc = excluded.sua_luc`, [hid, hk, nd]);
      n++;
    }
    return n;
  });
  res.json({ ok: true, luu });
});

// Tổng hợp điểm trung bình các môn của cả lớp (GVCN)
router.get('/ketqua/tong-hop', chiGV, (req, res) => {
  const hk = Number(req.query.hk) === 2 ? 2 : 1;
  const mon = db.all("SELECT id, ten FROM monhoc WHERE active = 1 AND kieu = 'diem' ORDER BY thu_tu, id");
  const hs = db.all('SELECT id, stt, ho_ten, ten_goi FROM hocsinh WHERE active = 1 ORDER BY stt, ho_ten');
  const tatCa = db.all('SELECT * FROM diem WHERE hoc_ky = ?', [hk]);
  for (const h of hs) {
    h.tb = {};
    for (const m of mon) {
      const cua = tatCa.filter(d => d.hocsinh_id === h.id && d.mon_id === m.id);
      const tx = cua.filter(d => d.loai === 'tx').map(d => d.gia_tri);
      const gk = cua.find(d => d.loai === 'gk');
      const ck = cua.find(d => d.loai === 'ck');
      h.tb[m.id] = tinhTB(tx, gk ? gk.gia_tri : null, ck ? ck.gia_tri : null);
    }
  }
  res.json({ hoc_ky: hk, mon, hoc_sinh: hs });
});

module.exports = router;
module.exports.tinhTB = tinhTB;
