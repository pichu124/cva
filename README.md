# 🏫 Cổng thông tin lớp

Ứng dụng web (cài được lên điện thoại như app) để **cô chủ nhiệm và ban cán sự
thông báo, cung cấp thông tin cho phụ huynh và học sinh của một lớp**.

Thay cho cổng thông tin đang làm trên Google Docs (mỗi ngày một tab, gồm
*Phê bình · Tuyên dương · Thông báo*), app giữ nguyên cách tổ chức **theo ngày**
quen thuộc đó và bổ sung những thứ một tài liệu chung không làm được:

| Trên Google Docs | Trong app |
|---|---|
| Mỗi ngày một tab | Trang **Hôm nay**, lật ngày trước / sau, chọn ngày bất kỳ |
| Bảng *Thông báo* (Bối cảnh / Nội dung) | **Bảng tin** có sẵn ô Thời gian · Địa điểm · Trang phục · Lưu ý, ghim, đánh dấu quan trọng, **biết phụ huynh nào đã đọc** |
| Bảng *Tuyên dương* (Tên / Lý do / Bối cảnh + người khen) | **Tuyên dương**: chạm chọn tên, chọn nhanh lý do / bối cảnh / người khen đã dùng |
| Bảng *Phê bình* | **Phê bình – kỷ luật** có mức độ (nhắc nhở, phê bình, ghi sổ đầu bài, kỷ luật). **Mặc định mỗi phụ huynh chỉ thấy phần của con mình** |
| Bài tập lẫn trong mục Thông báo | **Bài tập** riêng: theo môn, có hạn nộp, phụ huynh/học sinh đánh dấu "đã làm xong", cô xem ai chưa làm |
| — | **Lịch thi & kiểm tra**: ngày, tiết, phòng, phạm vi ôn tập, đếm ngược |
| — | **Kết quả học tập**: điểm TX / GK / CK, tự tính ĐTB môn theo Thông tư 22, nhận xét của GVCN — chỉ phụ huynh/học sinh đó xem được |
| "Phụ trách chính" và "Kiểm duyệt" | Vai trò **Ban cán sự** đăng bài, **Kiểm duyệt** duyệt bài trước khi phụ huynh thấy |
| Gửi link Docs vào Zalo | Nút **"Sao chép tóm tắt ngày"** ra đoạn văn bản dán thẳng vào nhóm Zalo |

## Vai trò và quyền

| Vai trò | Làm được gì |
|---|---|
| **Giáo viên chủ nhiệm** | Toàn quyền: đăng mọi mục, duyệt bài, nhập điểm, quản lý học sinh – tài khoản – môn học – cài đặt |
| **Ban cán sự** | Đăng thông báo, tuyên dương, phê bình, bài tập, lịch thi. Bài chờ duyệt nếu bật kiểm duyệt. Sửa/xóa bài của mình. **Không xem được điểm** |
| **Ban cán sự + Kiểm duyệt** | Như trên, thêm quyền duyệt và sửa bài của người khác |
| **Phụ huynh** | Xem bảng tin, bài tập, lịch thi, tuyên dương; phê bình và **điểm của con mình**; đánh dấu bài đã làm |
| **Học sinh** | Như phụ huynh, với thông tin của chính mình |

Quyền riêng tư (cô đổi được ở *Quản lý lớp → Thông tin & cài đặt*):

- **Phê bình**: mặc định riêng tư — phụ huynh chỉ thấy các lượt có con mình; trong
  một lượt phê bình nhiều bạn, tên các bạn khác được ẩn ("+3 bạn khác").
- **Tuyên dương**: mặc định cả lớp cùng thấy, để lan tỏa.
- **Kết quả học tập**: luôn riêng tư, không có tùy chọn công khai.
- Bảng **thống kê** số lượt tuyên dương / phê bình theo học sinh chỉ ban biên tập thấy.

## Chạy thử

Cần **Node.js 22**.

```bash
npm install
npm run demo        # tạo dữ liệu mẫu (tên giả) rồi chạy máy chủ
```

Mở http://localhost:3000. Tài khoản dùng thử, mật khẩu chung `Demo1234`:

| Tên đăng nhập | Vai trò |
|---|---|
| `cochunhiem` | Giáo viên chủ nhiệm |
| `phutrach` | Ban cán sự phụ trách (bài đăng chờ duyệt) |
| `kiemduyet` | Ban cán sự có quyền kiểm duyệt |
| `phuhuynh` | Phụ huynh em Lý Minh Nhật |
| `hocsinh` | Học sinh Lý Minh Nhật |

> Toàn bộ tên học sinh, giáo viên trong dữ liệu mẫu là **tên giả**.
> Tạo lại dữ liệu mẫu từ đầu: `node data/seed.js --xoa` (xóa sạch dữ liệu!).

## Dùng thật cho lớp

1. Chạy máy chủ **không có dữ liệu mẫu**: `npm start`, đặt `DATA_DIR` ra ngoài thư mục mã.
2. Mở trang web → màn **Thiết lập lần đầu** → tạo tài khoản giáo viên chủ nhiệm.
3. *Quản lý lớp → Học sinh*: dán danh sách lớp (mỗi dòng một bạn; tên gọi riêng sau dấu `|`).
4. *Quản lý lớp → Môn học*: thêm các môn và giáo viên bộ môn.
5. *Quản lý lớp → Tài khoản*: **Tạo cho mọi phụ huynh chưa có** → In / sao chép danh sách
   tên đăng nhập + mật khẩu tạm gửi phụ huynh. Lần đầu đăng nhập phụ huynh phải tự đổi mật khẩu.
6. Tạo tài khoản **Ban cán sự** cho bạn phụ trách và bạn kiểm duyệt.

Quên mật khẩu GVCN: `npm run tao-gvcn -- <tên đăng nhập>` in ra mật khẩu tạm mới.

### Biến môi trường

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `3000` | Cổng web |
| `DATA_DIR` | `./data` | Thư mục chứa `lop.db` — **nên để ngoài thư mục mã** |
| `FORCE_HTTPS` | — | `1` để tự chuyển sang https |
| `TRUST_PROXY` | bật | `0` nếu không chạy sau nginx / Caddy / Cloudflare |
| `BACKUP_DIR` | `./backups` | Nơi `npm run backup` lưu bản sao (giữ 30 bản) |

### Triển khai

Máy chủ nhỏ nhất (VPS 1 GB RAM) là đủ cho một lớp. Có sẵn `Dockerfile`:

```bash
docker build -t cong-thong-tin-lop .
docker run -d -p 3000:3000 -v /srv/lop-data:/data --restart unless-stopped cong-thong-tin-lop
```

Đặt sau Caddy/nginx để có HTTPS (bắt buộc nếu muốn cài app lên màn hình điện thoại),
và đặt lịch `npm run backup` hằng ngày.

## Kiểm thử

```bash
npm test
```

Bộ kiểm thử canh những điều quan trọng nhất: chưa đăng nhập không đọc được gì; phụ huynh
không đăng được bài, không thấy bài chờ duyệt; **phụ huynh chỉ thấy phê bình và điểm của con
mình**; ban cán sự không xem được điểm, không sửa được bài người khác; luồng duyệt; công thức
ĐTB; tài khoản mật khẩu tạm buộc đổi mật khẩu.

## Cấu trúc mã

```
server.js            Máy chủ Express: bảo mật, định tuyến, xử lý lỗi
lib/                 db (SQLite), auth (phiên cookie), password (scrypt), quyen (phân quyền), ...
lib/schema.sql       Cấu trúc dữ liệu (chỉ CREATE IF NOT EXISTS — không mất dữ liệu khi nâng cấp)
routes/              Mỗi tính năng một tệp: bangtin, ghinhan, baitap, lichthi, ketqua, homnay, lop, auth
public/              Giao diện một trang (JS thuần, không cần build), PWA
public/js/views/     Mỗi màn hình một tệp
data/seed.js         Dữ liệu mẫu
test/                Kiểm thử API (node:test)
```

Nền kỹ thuật kế thừa từ **CASA Mầm non** (`pichu124/casa-mamnon`): Node 22 + Express 5 +
better-sqlite3, giao diện JS thuần dạng PWA, băm mật khẩu scrypt, phiên đăng nhập lưu mã băm,
hệ thiết kế thẻ mềm có nền tối — nhưng thu gọn chỉ còn những gì một lớp học cần.
