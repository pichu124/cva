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
| Phụ huynh phải tự mở ra xem | **Thông báo đẩy** hiện lên điện thoại khi có tin mới; buổi tối nhắc bài phải nộp, bài kiểm tra ngày mai |

## Vai trò và quyền

| Vai trò | Làm được gì |
|---|---|
| **Giáo viên chủ nhiệm** | Toàn quyền: đăng mọi mục, duyệt bài, nhập điểm, quản lý học sinh – tài khoản – môn học – cài đặt |
| **Ban cán sự** | Đăng thông báo, tuyên dương, phê bình, bài tập, lịch thi. Bài chờ duyệt nếu bật kiểm duyệt. Sửa/xóa bài của mình. **Không xem được điểm** |
| **Ban cán sự + Kiểm duyệt** | Như trên, thêm quyền duyệt và sửa bài của người khác |
| **Phụ huynh** | Xem bảng tin, bài tập, lịch thi, tuyên dương; phê bình và **điểm của con mình**; đánh dấu bài đã làm |
| **Học sinh** | Như phụ huynh, với thông tin của chính mình |

Quyền riêng tư (cô đổi được ở *Quản lý lớp → Cài đặt*):

- **Phê bình**: mặc định riêng tư — phụ huynh chỉ thấy các lượt có con mình; trong
  một lượt phê bình nhiều bạn, tên các bạn khác được ẩn ("+3 bạn khác").
- **Tuyên dương**: mặc định cả lớp cùng thấy, để lan tỏa.
- **Kết quả học tập**: luôn riêng tư, không có tùy chọn công khai.
- Bảng **thống kê** số lượt tuyên dương / phê bình theo học sinh chỉ ban biên tập thấy.

## Thông báo đẩy

Mỗi người bật ở *Tài khoản → Thông báo trên điện thoại* (hoặc dải mời ở trang Hôm nay).

| Khi nào | Ai nhận |
|---|---|
| Đăng (hoặc duyệt) bảng tin, bài tập, lịch kiểm tra | Cả lớp, trừ người đăng / người duyệt |
| Tuyên dương, phê bình có tên một em | **Chỉ gia đình em đó**. Phê bình không ghi lý do trên màn hình khóa |
| Bài mới chờ duyệt | Cô chủ nhiệm và người kiểm duyệt |
| Buổi tối (mặc định 19:30) | Phụ huynh, học sinh: bài phải nộp và bài kiểm tra ngày mai (bỏ bài con đã đánh dấu xong) |

- Bài chờ duyệt không báo cho phụ huynh; một bài chỉ báo một lần, kể cả khi sửa rồi duyệt lại.
- **Giờ yên lặng** (mặc định 22:00 – 06:00): tin đăng lúc khuya được giữ tới sáng, nhiều tin gộp thành một thông báo.
- Đăng xuất là máy đó thôi nhận. Phiên đăng nhập hết hạn thì máy chỉ nhận một lời nhắc "đăng nhập lại", không nhận nội dung. Tài khoản bị khóa không nhận gì.
- *Quản lý lớp → Tài khoản* cho biết bao nhiêu phụ huynh đã bật, để cô biết còn ai cần nhắn qua Zalo.
- Cần chạy trên **https** (có tên miền). Android: Chrome. iPhone: iOS 16.4 trở lên **và** phải "Thêm vào MH chính" rồi mở app từ biểu tượng (app có sẵn trang hướng dẫn từng bước).
- Không tốn phí: gửi qua dịch vụ đẩy có sẵn của Google / Apple / Mozilla. Khóa VAPID tự sinh lần đầu và lưu trong cơ sở dữ liệu (nằm trong bản sao lưu).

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
   Muốn bố và mẹ mỗi người một tài khoản: bấm thêm **Tạo tài khoản thứ hai cho mỗi gia đình**
   (anh chị em cùng lớp dùng chung tài khoản thì chỉ tạo một tài khoản thứ hai, gắn cả các em).
6. Tạo tài khoản **Ban cán sự** cho bạn phụ trách và bạn kiểm duyệt.

Quên mật khẩu GVCN: `npm run tao-gvcn -- <tên đăng nhập>` in ra mật khẩu tạm mới.

### Biến môi trường

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `3000` | Cổng web |
| `DATA_DIR` | `./data` | Thư mục chứa `lop.db` — **nên để ngoài thư mục mã** |
| `FORCE_HTTPS` | — | `1` để tự chuyển sang https |
| `TRUST_PROXY` | `loopback` | Tin địa chỉ IP do proxy **cùng máy** (Caddy / nginx) báo. Proxy ở máy / container khác: `1`. Không có proxy: `0` |
| `SESSION_DAYS` | — (không hết hạn) | Đặt số ngày (ví dụ `30`) nếu muốn bắt đăng nhập lại khi chừng ấy ngày không mở app. Mặc định đăng nhập một lần là dùng và nhận thông báo mãi |
| `BACKUP_DIR` | `./backups` | Nơi `npm run backup` lưu bản sao (giữ 30 bản) |
| `PUBLIC_URL` | — | Địa chỉ web của app, ví dụ `https://10anh1.example.edu.vn` — khai với dịch vụ đẩy làm địa chỉ liên hệ |
| `VAPID_SUBJECT` | — | Thay cho `PUBLIC_URL` nếu muốn khai email: `mailto:co@example.com` |

### Triển khai

Hướng dẫn từng bước cài lên VPS có sẵn Caddy, chạy chung máy với app khác: **[docs/CAI-DAT-VPS.md](docs/CAI-DAT-VPS.md)**.

Việc đã bàn nhưng để sau (công bố điểm…): **[docs/VIEC-SAU-NAY.md](docs/VIEC-SAU-NAY.md)**.

Máy chủ nhỏ nhất (VPS 1 GB RAM) là đủ cho một lớp. Có sẵn `Dockerfile`:

```bash
docker build -t cong-thong-tin-lop .
docker run -d -p 3000:3000 -v /srv/lop-data:/data --restart unless-stopped cong-thong-tin-lop
```

Đặt sau Caddy/nginx để có HTTPS (bắt buộc nếu muốn cài app lên màn hình điện thoại),
thêm `-e TRUST_PROXY=1` vào lệnh `docker run` khi proxy nằm ngoài container,
và đặt lịch `npm run backup` hằng ngày.

## Kiểm thử

```bash
npm test
```

Bộ kiểm thử canh những điều quan trọng nhất: chưa đăng nhập không đọc được gì; phụ huynh
không đăng được bài, không thấy bài chờ duyệt; **phụ huynh chỉ thấy phê bình và điểm của con
mình**; ban cán sự không xem được điểm, không sửa được bài người khác; luồng duyệt; công thức
ĐTB; tài khoản mật khẩu tạm buộc đổi mật khẩu; thông báo đẩy đến đúng người (phê bình chỉ tới gia
đình em đó, không lộ lý do; bài chờ duyệt không tới phụ huynh), giờ yên lặng, nhắc tối, máy hết phiên.

## Cấu trúc mã

```
server.js            Máy chủ Express: bảo mật, định tuyến, xử lý lỗi
lib/                 db (SQLite), auth (phiên cookie), password (scrypt), quyen (phân quyền), ...
lib/schema.sql       Cấu trúc dữ liệu (chỉ CREATE IF NOT EXISTS — không mất dữ liệu khi nâng cấp)
routes/              Mỗi tính năng một tệp: bangtin, ghinhan, baitap, lichthi, ketqua, homnay, lop, auth, thongbao
lib/day.js           Thông báo đẩy: ai nhận gì, giờ yên lặng, nhắc tối, hàng đợi gửi
public/              Giao diện một trang (JS thuần, không cần build), PWA
public/js/views/     Mỗi màn hình một tệp
data/seed.js         Dữ liệu mẫu
test/                Kiểm thử API (node:test)
```

Nền kỹ thuật kế thừa từ **CASA Mầm non** (`pichu124/casa-mamnon`): Node 22 + Express 5 +
better-sqlite3, giao diện JS thuần dạng PWA, băm mật khẩu scrypt, phiên đăng nhập lưu mã băm,
hệ thiết kế thẻ mềm có nền tối — nhưng thu gọn chỉ còn những gì một lớp học cần.
