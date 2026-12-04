// Đăng nhập, thiết lập lần đầu, đổi mật khẩu
App.views.login = {
  async render(root) {
    let tt = {};
    try { tt = await API.get('/api/auth/trang-thai'); } catch (_) { /* hiện màn đăng nhập */ }
    if (tt.canThietLap) return this.thietLap(root);
    root.innerHTML = `<div class="login-wrap"><form class="card login-card" autocomplete="on">
      <div class="logo-big">${UI.icon('school', 30)}</div>
      <h1>${tt.ten_lop ? UI.esc(tt.ten_lop) : 'Cổng thông tin lớp'}</h1>
      <p class="sub">${tt.truong ? `Cổng thông tin lớp · ${UI.esc(tt.truong)}` : 'Thông báo · Nề nếp · Bài tập · Lịch thi · Kết quả'}</p>
      ${TB.laTrongZalo() ? `<div class="notice-bar" style="margin:0 0 12px">${UI.icon('info', 18)}<div class="small">Bạn đang mở trong Zalo. Nên bấm <b>⋯</b> (góc trên) → <b>Mở bằng trình duyệt</b> để lưu mật khẩu, cài app và nhận thông báo.</div></div>` : ''}
      <div class="err-text hidden"></div>
      <label class="field"><span>Tên đăng nhập</span><input name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></label>
      <label class="field"><span>Mật khẩu</span>${UI.oMatKhau('mat_khau', 'current-password')}<div class="hint">Phân biệt chữ hoa, chữ thường.</div></label>
      <button class="btn primary block" type="submit">Đăng nhập</button>
      <p class="muted small center" style="margin-top:14px">Chưa có tài khoản hoặc quên mật khẩu? Nhắn cô chủ nhiệm để được cấp mật khẩu tạm mới.</p>
    </form></div>`;
    const f = root.querySelector('form');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('button');
      btn.disabled = true;
      try {
        App.me = await API.post('/api/auth/login', { username: f.username.value, mat_khau: f.mat_khau.value });
        if (!location.hash || location.hash === '#/') location.hash = '#/homnay';
        await App.batDau();
      } catch (err) {
        const el = f.querySelector('.err-text');
        el.textContent = err.message;
        el.classList.remove('hidden');
      } finally { btn.disabled = false; }
    };
  },

  thietLap(root) {
    root.innerHTML = `<div class="login-wrap"><form class="card login-card">
      <div class="logo-big">${UI.icon('school', 30)}</div>
      <h1>Thiết lập lần đầu</h1>
      <p class="sub">Tạo tài khoản giáo viên chủ nhiệm. Sau đó cô thêm học sinh và cấp tài khoản cho phụ huynh.</p>
      <div class="err-text hidden"></div>
      <label class="field"><span>Tên lớp</span><input name="ten_lop" placeholder="Lớp 10 Anh 1"></label>
      <label class="field"><span>Họ tên giáo viên chủ nhiệm</span><input name="ho_ten" placeholder="Cô Nguyễn Thị A" required></label>
      <label class="field"><span>Tên đăng nhập</span><input name="username" autocapitalize="none" placeholder="cochunhiem" required></label>
      <label class="field"><span>Mật khẩu</span>${UI.oMatKhau('mat_khau', 'new-password')}<div class="hint">Ít nhất 8 ký tự, có cả chữ và số.</div></label>
      <button class="btn primary block" type="submit">Tạo tài khoản và bắt đầu</button>
    </form></div>`;
    const f = root.querySelector('form');
    f.onsubmit = async (e) => {
      e.preventDefault();
      try {
        App.me = await API.post('/api/auth/thiet-lap', { ten_lop: f.ten_lop.value, ho_ten: f.ho_ten.value, username: f.username.value, mat_khau: f.mat_khau.value });
        location.hash = '#/quanly';
        await App.batDau();
      } catch (err) {
        const el = f.querySelector('.err-text');
        el.textContent = err.message;
        el.classList.remove('hidden');
      }
    };
  },
};

App.views.doimk = {
  // Đổi mật khẩu khi đang dùng app: hộp thoại có nút Hủy, không rời màn hiện tại
  moHop() {
    UI.formModal({
      title: 'Đổi mật khẩu',
      fields: [
        { name: 'cu', label: 'Mật khẩu hiện tại', type: 'password', required: true },
        { name: 'moi', label: 'Mật khẩu mới', type: 'password', required: true, hint: 'Ít nhất 8 ký tự, có cả chữ và số.' },
        { name: 'moi2', label: 'Nhập lại mật khẩu mới', type: 'password', required: true },
      ],
      submitText: 'Lưu mật khẩu',
      onSubmit: async (v) => {
        if (v.moi !== v.moi2) throw new Error('Hai lần nhập mật khẩu mới không khớp');
        App.me = await API.post('/api/auth/doi-mat-khau', { mat_khau_cu: v.cu, mat_khau_moi: v.moi });
        UI.toast('Đã đổi mật khẩu. Các máy khác đang đăng nhập tài khoản này sẽ phải đăng nhập lại.');
      },
    });
  },

  render(root, batBuoc) {
    root.innerHTML = `<div class="login-wrap"><form class="card login-card">
      <div class="logo-big">${UI.icon('key', 28)}</div>
      <h1>Đổi mật khẩu</h1>
      <p class="sub">${batBuoc ? 'Đây là lần đầu đăng nhập bằng mật khẩu tạm. Vui lòng đặt mật khẩu riêng.' : ''}</p>
      <div class="err-text hidden"></div>
      <label class="field"><span>Mật khẩu hiện tại${batBuoc ? ' (mật khẩu tạm cô gửi)' : ''}</span>${UI.oMatKhau('cu', 'current-password')}</label>
      <label class="field"><span>Mật khẩu mới</span>${UI.oMatKhau('moi', 'new-password')}<div class="hint">Ít nhất 8 ký tự, có cả chữ và số. Ví dụ: <b>nhat2026</b></div></label>
      <label class="field"><span>Nhập lại mật khẩu mới</span>${UI.oMatKhau('moi2', 'new-password')}</label>
      <button class="btn primary block" type="submit">Lưu mật khẩu</button>
      <button class="btn ghost block" type="button" data-out style="margin-top:8px">Đăng xuất</button>
    </form></div>`;
    const f = root.querySelector('form');
    f.querySelector('[data-out]').onclick = () => App.dangXuat();
    f.onsubmit = async (e) => {
      e.preventDefault();
      const el = f.querySelector('.err-text');
      try {
        if (f.moi.value !== f.moi2.value) throw new Error('Hai lần nhập mật khẩu mới không khớp');
        App.me = await API.post('/api/auth/doi-mat-khau', { mat_khau_cu: f.cu.value, mat_khau_moi: f.moi.value });
        UI.toast('Đã đổi mật khẩu');
        location.hash = '#/homnay';
        await App.batDau();
      } catch (err) {
        el.textContent = err.message;
        el.classList.remove('hidden');
      }
    };
  },
};
