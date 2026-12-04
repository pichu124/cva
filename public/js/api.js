// Gọi API JSON. Lỗi ném Error(message tiếng Việt); 401 đưa về màn đăng nhập.
window.API = (() => {
  async function request(method, path, body) {
    let res;
    try {
      res = await fetch(path, {
        method,
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        credentials: 'same-origin',
      });
    } catch (_) {
      const e = new Error('Không có kết nối mạng. Vui lòng kiểm tra lại.');
      e.matMang = true;
      throw e;
    }
    let data = null;
    try { data = await res.json(); } catch (_) { /* không phải JSON */ }
    if (res.status === 401 && !path.startsWith('/api/auth/')) {
      App.veDangNhap();
      throw new Error('Phiên đăng nhập đã hết hạn');
    }
    if (res.status === 403 && data && data.phaiDoiMatKhau) {
      App.veDoiMatKhau(true);
      throw new Error(data.error);
    }
    if (!res.ok) {
      const e = new Error((data && data.error) || `Lỗi ${res.status}`);
      e.status = res.status;
      throw e;
    }
    return data;
  }
  return {
    get: (p) => request('GET', p),
    post: (p, b) => request('POST', p, b || {}),
    put: (p, b) => request('PUT', p, b || {}),
    del: (p) => request('DELETE', p, {}),
  };
})();
