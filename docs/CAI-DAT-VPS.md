# Cài Cổng thông tin lớp lên VPS (dùng chung máy với app khác)

Viết cho máy VPS đã chạy sẵn một app Node khác (ví dụ CASA Mầm non) với **Caddy** lo HTTPS.
App lớp chạy dưới **một người dùng Linux riêng** (`cva`), thư mục mã, thư mục dữ liệu,
cổng và dịch vụ riêng: không đụng gì tới app kia.

| | App lớp |
|---|---|
| Tên miền | `cva10a1.duckdns.org` |
| Người dùng Linux | `cva` (không đăng nhập được, chỉ để chạy app) |
| Mã nguồn | `/opt/cva` |
| Dữ liệu + bản sao lưu | `/var/lib/cva` (chỉ `cva` đọc được) |
| Cổng nội bộ | `3200` (chỉ nghe trên `127.0.0.1`, ra ngoài qua Caddy) |
| Dịch vụ systemd | `cva` |

> **Dán mỗi lần một khối lệnh nhỏ** (hoặc từng dòng), chờ dấu nhắc `$` hiện lại rồi mới dán tiếp.

---

## Bước 0. Trỏ tên miền về máy

1. Vào https://www.duckdns.org, đăng nhập, gõ `cva10a1` vào ô *sub domain* → **add domain**.
2. Ô *current ip* của dòng `cva10a1`: điền **đúng IP công khai của VPS** (cùng IP với tên miền
   của app kia) → **update ip**.
3. Trên máy chủ, kiểm tra hai tên ra cùng một IP:

```bash
getent hosts cva10a1.duckdns.org
getent hosts casa-school.duckdns.org
```

Ra khác nhau, hoặc dòng đầu không in gì: chờ 1–2 phút rồi thử lại. Không có IP đúng thì Caddy
không xin được chứng chỉ HTTPS.

## Bước 1. Kiểm tra nền có sẵn

Đăng nhập SSH như mọi lần bằng người dùng quản trị của máy (ví dụ `ssh casa@103.195.238.114`), rồi:

```bash
node -v                                                        # phải ra v22.x
systemctl is-active caddy                                      # phải ra active
ss -ltn | grep -q ':3200 ' && echo "CỔNG 3200 ĐANG BẬN" || echo "cổng 3200 trống"
```

Cổng 3200 bận thì chọn số khác (3300…) và thay ở Bước 4 và Bước 5.

## Bước 2. Người dùng riêng, thư mục riêng, lấy mã

```bash
sudo useradd --system --create-home --home-dir /home/cva --shell /usr/sbin/nologin cva
sudo mkdir -p /opt/cva /var/lib/cva
sudo chown cva:cva /opt/cva /var/lib/cva
sudo chmod 700 /var/lib/cva
```

```bash
sudo -u cva git clone https://github.com/pichu124/cva.git /opt/cva
cd /opt/cva
sudo -u cva -H npm ci --omit=dev
```

`npm ci` chết giữa chừng trên máy 1 GB RAM: bật swap (nếu chưa bật khi cài app kia) rồi chạy lại.

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## Bước 3. Tạo tài khoản giáo viên chủ nhiệm (trước khi mở ra Internet)

Tạo tài khoản bằng dòng lệnh để không ai khác kịp vào màn "Thiết lập lần đầu":

```bash
cd /opt/cva
sudo -u cva -H env DATA_DIR=/var/lib/cva npm run tao-gvcn -- cochunhiem "Cô Nguyễn Thị A"
```

Thay `cochunhiem` và họ tên cho đúng. Lệnh in **mật khẩu tạm**: chép lại. Lần đầu đăng nhập app
buộc đổi mật khẩu. Quên mật khẩu về sau: chạy lại đúng lệnh này để cấp mật khẩu tạm mới.

## Bước 4. Dịch vụ tự chạy, tự bật lại khi khởi động máy

```bash
sudo tee /etc/systemd/system/cva.service >/dev/null <<'UNIT'
[Unit]
Description=Cong thong tin lop 10A1
After=network.target

[Service]
User=cva
Group=cva
WorkingDirectory=/opt/cva
ExecStart=/usr/bin/node server.js
Environment=NODE_ENV=production
Environment=DATA_DIR=/var/lib/cva
Environment=PORT=3200
Environment=HOST=127.0.0.1
Environment=FORCE_HTTPS=1
Environment=PUBLIC_URL=https://cva10a1.duckdns.org
UMask=0077
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/cva

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now cva
sudo journalctl -u cva -n 10 --no-pager
```

Dòng cuối phải thấy *"Cổng thông tin lớp đang chạy"*. Kiểm tra ngay trên máy:

```bash
curl -s http://127.0.0.1:3200/healthz        # phải ra: ok
```

- `HOST=127.0.0.1`: app chỉ nghe trong máy, Caddy là cửa duy nhất ra Internet.
- `PUBLIC_URL`: khai với dịch vụ thông báo đẩy (Apple bắt buộc có địa chỉ liên hệ thật).
- `ProtectSystem=strict` + `ReadWritePaths`: app chỉ ghi được vào `/var/lib/cva`.

## Bước 5. Thêm tên miền vào Caddy (giữ nguyên khối của app kia)

**Thêm vào cuối** tệp Caddyfile. Không dùng lệnh ghi đè, kẻo mất cấu hình của app kia.

```bash
sudo cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.truoc-cva
sudo tee -a /etc/caddy/Caddyfile >/dev/null <<'CADDY'

cva10a1.duckdns.org {
    encode zstd gzip
    reverse_proxy localhost:3200
}
CADDY
sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
```

Thấy `Valid configuration` thì nạp lại. Dùng `reload`, không dùng `restart`, để app kia không bị ngắt:

```bash
sudo systemctl reload caddy
sleep 20
curl -I https://cva10a1.duckdns.org/healthz          # phải ra HTTP/2 200
curl -I https://casa-school.duckdns.org/healthz      # app kia vẫn chạy bình thường
```

Lần đầu Caddy cần vài chục giây xin chứng chỉ. Lỗi chứng chỉ thì chờ thêm một phút rồi thử lại.
Vẫn lỗi thì xem `sudo journalctl -u caddy -n 30 --no-pager`: gần như luôn do tên miền chưa trỏ
đúng IP (Bước 0). `validate` báo lỗi thì trả lại tệp cũ:
`sudo cp /etc/caddy/Caddyfile.truoc-cva /etc/caddy/Caddyfile`.

## Bước 6. Sao lưu hằng đêm

```bash
echo '15 2 * * * cd /opt/cva && DATA_DIR=/var/lib/cva BACKUP_DIR=/var/lib/cva/backups /usr/bin/node scripts/backup.js >> /var/lib/cva/backup.log 2>&1' | sudo crontab -u cva -
sudo crontab -u cva -l
cd /opt/cva && sudo -u cva env DATA_DIR=/var/lib/cva BACKUP_DIR=/var/lib/cva/backups node scripts/backup.js
```

Dòng cuối chạy thử một lần, phải in *"Đã sao lưu: /var/lib/cva/backups/lop-….db"*. Lịch chạy
lúc 2:15 mỗi đêm, giữ 30 bản gần nhất. Bản sao lưu chứa cả khóa thông báo đẩy, nên khôi phục
xong thì điện thoại của phụ huynh vẫn nhận tin, không phải bật lại.

Thỉnh thoảng nên chép một bản về máy tính, phòng trường hợp mất cả VPS. Trên VPS:

```bash
F=$(sudo sh -c 'ls -1 /var/lib/cva/backups/lop-*.db | tail -1') && sudo cp "$F" /tmp/lop-moi-nhat.db && sudo chown "$USER" /tmp/lop-moi-nhat.db
```

Rồi trên máy tính (PowerShell): `scp casa@103.195.238.114:/tmp/lop-moi-nhat.db .` (thay người dùng / IP nếu khác)
Chép xong thì xóa tệp đó trên VPS: `rm /tmp/lop-moi-nhat.db`.

## Bước 7. Bắt đầu dùng

1. Mở `https://cva10a1.duckdns.org` trên điện thoại, đăng nhập bằng tài khoản ở Bước 3, đổi mật khẩu.
2. *Quản lý lớp → Cài đặt*: tên lớp, trường, năm học, giờ nhắc / giờ yên lặng.
3. *Quản lý lớp → Học sinh*: dán danh sách lớp → **Xem trước** → sửa tên gọi → Thêm (nhầm thì bấm Hoàn tác). *Môn học*: thêm môn.
4. *Quản lý lớp → Tài khoản*: **Tạo cho mọi phụ huynh chưa có** → in / chụp danh sách mật khẩu tạm
   gửi phụ huynh. Tạo tài khoản Ban cán sự cho bạn phụ trách và bạn kiểm duyệt.
5. Thử thông báo: *Tài khoản → Bật thông báo → Gửi thử*. iPhone phải "Thêm vào MH chính" và mở
   app từ biểu tượng trước (app có sẵn hướng dẫn).

---

## Xóa dữ liệu chạy thử trước khi dùng thật

Giữ lại tài khoản giáo viên chủ nhiệm và phần Cài đặt, xóa hết học sinh, các tài khoản khác và mọi bài đã đăng:

```bash
cd /opt/cva
sudo -u cva env DATA_DIR=/var/lib/cva BACKUP_DIR=/var/lib/cva/backups node scripts/backup.js
sudo -u cva env DATA_DIR=/var/lib/cva node scripts/xoa-du-lieu-thu.js          # xem trước
sudo -u cva env DATA_DIR=/var/lib/cva node scripts/xoa-du-lieu-thu.js --xoa    # xóa thật (thêm --giu-mon-hoc để giữ môn học)
sudo systemctl restart cva
```

## Cập nhật khi có bản mới

```bash
cd /opt/cva
sudo -u cva env DATA_DIR=/var/lib/cva BACKUP_DIR=/var/lib/cva/backups node scripts/backup.js
sudo -u cva git pull
sudo -u cva -H npm ci --omit=dev
sudo systemctl restart cva
curl -I https://cva10a1.duckdns.org/healthz
```

Ra `HTTP/2 200` là xong. Điện thoại đã cài app tự lên bản mới ở lần mở sau.

## Khi có sự cố

| Hiện tượng | Xem / làm |
|---|---|
| Trang báo **502** | App không chạy: `sudo systemctl status cva --no-pager`, `sudo journalctl -u cva -n 50 --no-pager` |
| Lỗi chứng chỉ / không vào được | Tên miền chưa trỏ đúng IP (Bước 0); `sudo journalctl -u caddy -n 30 --no-pager` |
| Quên mật khẩu giáo viên | Chạy lại lệnh ở Bước 3 với đúng tên đăng nhập |
| Phụ huynh quên mật khẩu | Cô vào *Quản lý lớp → Tài khoản* → bánh răng → **Cấp lại mật khẩu** |
| Khôi phục bản sao lưu | `sudo systemctl stop cva`, rồi `sudo -u cva cp /var/lib/cva/backups/lop-<ngày>.db /var/lib/cva/lop.db`, `sudo -u cva rm -f /var/lib/cva/lop.db-wal /var/lib/cva/lop.db-shm`, rồi `sudo systemctl start cva` |
| Đổi IP máy (tạo lại máy) | Vào duckdns.org sửa IP của `cva10a1` |

Gỡ hẳn app lớp (app kia không bị ảnh hưởng): `sudo systemctl disable --now cva`, xóa khối
`cva10a1.duckdns.org { … }` trong `/etc/caddy/Caddyfile`, `sudo systemctl reload caddy`.
**Sao lưu `/var/lib/cva` trước** nếu còn cần dữ liệu.
