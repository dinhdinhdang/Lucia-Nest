// ---------- Kết nối máy chủ Supabase ----------
// Để trống: web chạy chế độ thử (dữ liệu chỉ lưu trong trình duyệt, Admin không cần mật khẩu).
// Điền 2 dòng dưới (lấy ở Supabase → Project Settings → API) để bật dữ liệu thật + đăng nhập Admin.
// "anon public key" được phép để công khai: quyền truy cập do các quy tắc trong supabase/schema.sql quyết định.
// TUYỆT ĐỐI KHÔNG dán "service_role key" vào đây.
window.LUCIA_CONFIG = {
  supabaseUrl: 'https://mgvpxvlaknbxbhmqzbuv.supabase.co',
  supabaseAnonKey: 'sb_publishable_J_ETJ4yAhnuMmgtkrDw1Rw_O05WOCfI' // khoá publishable, được phép công khai
};
