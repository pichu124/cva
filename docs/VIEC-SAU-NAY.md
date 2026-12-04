# Việc để sau

Những việc đã bàn, chưa làm. Ghi đủ để lúc cần thì làm tiếp được ngay.

## 1. Bước "công bố" điểm

**Hiện nay:** cô lưu điểm (*Kết quả → Nhập điểm → Lưu điểm*) là phụ huynh / học sinh
thấy ngay trên trang Kết quả của con. Nhận xét học kỳ cũng vậy.

**Cần cô chọn trước khi làm:**
- Có nhập điểm vào app này không (hay trường đã dùng vnEdu / SMAS…)? Không nhập thì bỏ việc này.
- Công bố theo **môn + học kỳ** (nhập xong Toán HK I thì bấm công bố Toán HK I),
  hay công bố **một lần cho cả học kỳ**?
- Nhận xét học kỳ có cần công bố riêng không?
- Công bố xong có gửi thông báo đẩy cho phụ huynh không ("Đã có điểm Toán HK I")?

**Cách làm dự kiến:**
- Bảng mới `congbo (mon_id, hoc_ky, luc, nguoi)` (nhận xét: `mon_id = 0`).
  Thêm vào `lib/schema.sql` bằng `CREATE TABLE IF NOT EXISTS` nên không phải sửa dữ liệu cũ.
- `routes/ketqua.js`, `GET /ketqua/hocsinh/:id`: với phụ huynh / học sinh chỉ trả điểm của
  môn + học kỳ đã công bố; GVCN vẫn thấy hết.
- Màn *Nhập điểm*: nhãn "Chưa công bố / Đã công bố lúc …" và nút **Công bố** (có hỏi lại);
  có nút **Thu hồi** nếu công bố nhầm.
- Khi nâng cấp: coi mọi điểm đã có là đã công bố, để phụ huynh không bỗng dưng mất điểm.
- Thêm kiểm thử trong `test/api.test.mjs`: phụ huynh không thấy điểm chưa công bố, thấy sau khi công bố.

## 2. Ghi "đã sửa bởi …" trên bài

Không còn gấp: từ bản sửa ngày 04/12/2026, bạn kiểm duyệt không sửa được bài của cô nữa,
và lớp chỉ cấp ban cán sự cho người lớn (hoặc không cấp). Nếu cần: thêm cột `nguoi_sua`
vào 4 bảng `bangtin`, `ghinhan`, `baitap`, `lichthi` (cần `ALTER TABLE` khi khởi động
vì `CREATE TABLE IF NOT EXISTS` không thêm cột vào bảng đã có), ghi ở các route PUT,
hiện "· đã sửa bởi …" cạnh tên người đăng.

## 3. Góp ý nhỏ từ đợt review phân vai (04/12/2026)

- Bảng tổng hợp lớp chưa có môn Đ/CĐ, chưa có điểm trung bình chung.
- Đổi kiểu môn (Chấm điểm ↔ Nhận xét) nên cảnh báo trước: điểm cũ tạm ẩn khỏi bảng.
- Tên đăng nhập phụ huynh sinh từ tên gọi (biệt danh) — có thể sinh từ họ tên.
- Ô tìm học sinh khớp chữ ở giữa từ ("huy" ra cả "Thùy").
- Duyệt bài: nút "Duyệt tất cả".
- Kiểm tra dữ liệu vào chặt hơn: tiêu đề gửi dạng mảng, ngày năm 1900, điểm "0x0A".
- Ảnh đại diện lấy hai chữ đầu của tên cuối ("Mai" → "Ma").
