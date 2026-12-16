// ---------- Kết nối máy chủ Supabase ----------
// Để trống: web chạy chế độ thử (dữ liệu chỉ lưu trong trình duyệt, Admin không cần mật khẩu).
// Điền 2 dòng dưới (lấy ở Supabase → Project Settings → API) để bật dữ liệu thật + đăng nhập Admin.
// "anon public key" được phép để công khai: quyền truy cập do các quy tắc trong supabase/schema.sql quyết định.
// TUYỆT ĐỐI KHÔNG dán "service_role key" vào đây.
window.LUCIA_CONFIG = {
  supabaseUrl: '',      // ví dụ: 'https://abcdxyz.supabase.co'
  supabaseAnonKey: ''   // ví dụ: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....'
};
