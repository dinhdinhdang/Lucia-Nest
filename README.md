# Lucia Nest – Storefront (giai đoạn 1)

Website bán túi xách, phần giao diện khách hàng. HTML/CSS/JS thuần, không cần cài đặt hay build.

## Chạy thử trên máy
Mở file `index.html` bằng trình duyệt (Chrome, Edge, Safari) là chạy.

## Các file
- `index.html` – khung trang (header, footer, giỏ hàng)
- `styles.css` – màu sắc, bố cục. Đổi màu chủ đạo ở dòng `--pink`, `--sun` trên cùng
- `data.js` – sản phẩm, danh mục, mã giảm giá, phí ship, tài khoản ngân hàng VietQR (dữ liệu mẫu)
- `app.js` – logic: menu, tìm kiếm, bộ lọc, trang sản phẩm, giỏ hàng, thanh toán, tài khoản
- `admin.js` – trang quản trị: mở `index.html#admin`
- `qrcode.js` – thư viện tạo mã QR (MIT)
- `config.js` – địa chỉ máy chủ Supabase (để trống = chế độ thử)
- `cloud.js` – nối web với Supabase: lưu sản phẩm, đơn hàng, kho; đăng nhập Admin
- `supabase/schema.sql` – tạo bảng và quy tắc bảo mật trên Supabase

## Trang quản trị (Admin)
Mở đường dẫn web kèm `#admin`. Có: Tổng quan, Đơn hàng, Sản phẩm & kho (biến thể, tồn kho, ảnh, CSV), Mã giảm giá, Giao diện, Trang nội dung, Cài đặt.
Khi `config.js` còn trống: dữ liệu chỉ lưu trong trình duyệt đang dùng và Admin không cần mật khẩu (chế độ thử).
Khi đã điền Supabase: Admin phải đăng nhập, mọi thay đổi và đơn hàng lưu trên máy chủ.

## Bật dữ liệu thật + mật khẩu Admin (Supabase, miễn phí)
1. Vào https://supabase.com, đăng ký, bấm **New project**. Chọn vùng **Southeast Asia (Singapore)**, đặt mật khẩu cơ sở dữ liệu và cất kỹ.
2. Vào **SQL Editor** → **New query**, dán toàn bộ file `supabase/schema.sql`, bấm **Run**.
3. Vào **Authentication → Users → Add user → Create new user**: nhập email và mật khẩu admin, tick **Auto Confirm User**.
4. Quay lại **SQL Editor**, chạy dòng sau (thay email):
   `insert into public.admins (email) values ('email-cua-ban@gmail.com');`
5. Vào **Authentication → Sign In / Providers**, tắt **Allow new users to sign up** (không ai tự tạo tài khoản được).
6. Vào **Project Settings → API**, chép **Project URL** và **anon public key** vào `config.js`. Không dùng `service_role key`.
7. Mở web với `#admin`, đăng nhập. Lần đầu, dữ liệu cửa hàng trong trình duyệt được đưa lên máy chủ.

Cách hoạt động:
- Khách đặt hàng: máy chủ tự kiểm tra tồn kho, tính lại giá, phí ship, mã giảm giá và tạo mã đơn. Hàng được giữ ngay cho đơn, khách khác không mua trùng được.
- Khi admin mở trang quản trị (và mỗi phút khi đang mở), đơn mới được ghi nhận vào kho: trừ tồn, tính giá vốn FIFO, cộng lượt dùng mã giảm giá.
- Khách tra đơn bằng mã đơn + số điện thoại. Khách không xem được đơn của người khác.
- Token hãng vận chuyển, khoá SePay/Casso và dữ liệu kho (giá vốn) chỉ admin đọc được.
- Ảnh tải lên trong Admin được cất ở Supabase Storage (bucket `images`).
- Gói miễn phí của Supabase tạm dừng dự án nếu 7 ngày không có ai truy cập; vào supabase.com bấm **Restore** là chạy lại.

## Trước khi bán thật
1. Đổi tài khoản ngân hàng trong Admin → Cài đặt (hoặc `BANK` trong `data.js`).
2. Logo "Lucia Nest" (biểu tượng tổ chim) nằm trong `index.html`, phần `<a class="logo">`.
3. Giai đoạn 2 (Admin + backend) sẽ thay `data.js` bằng cơ sở dữ liệu, thêm ảnh thật, đăng nhập OTP/Google/Facebook, cổng MoMo/ZaloPay/VNPay/thẻ, API GHN/GHTK.

## Đưa lên mạng miễn phí, gắn domain sau
- **GitHub Pages** (kho đang để Public): Settings → Pages → Source: *Deploy from a branch* → Branch: `main`, thư mục `/ (root)` → Save. Web chạy ở `https://dinhdinhdang.github.io/Lucia-Nest/`.
- Hoặc **Cloudflare Pages** (chạy được cả khi kho Private): dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git → chọn kho, Build command để trống, Output directory `/`. Có link `ten-shop.pages.dev`.
Mua domain rồi gắn vào sau.

## Tài khoản và API cần đăng ký trước khi chạy thật
Hầu hết cổng thanh toán yêu cầu giấy phép kinh doanh (hộ kinh doanh hoặc công ty).

| Việc | Đăng ký ở đâu | Thông tin cần đưa vào Admin/backend |
|---|---|---|
| SPX Express | Liên hệ SPX (spx.vn) để xin API đối tác, hoặc nối qua nền tảng trung gian có hỗ trợ SPX | Token/API key. Chưa có API thì tạo đơn trên web SPX rồi dán mã vận đơn vào Admin |
| GHN | khachhang.ghn.vn | Token API, Shop ID |
| GHTK | khachhang.giaohangtietkiem.vn | Token API |
| Viettel Post | viettelpost.vn (tài khoản khách hàng doanh nghiệp) | Tài khoản/mật khẩu API để lấy token |
| J&T Express | Liên hệ J&T ký hợp đồng đối tác | API key, mã khách hàng |
| MoMo | business.momo.vn | Partner Code, Access Key, Secret Key |
| ZaloPay | merchant.zalopay.vn | App ID, Key1, Key2 |
| VNPay (QR + thẻ nội địa/quốc tế) | vnpay.vn, ký hợp đồng | TMN Code, Hash Secret |
| Tự xác nhận chuyển khoản (đang dùng) | SePay hoặc Casso, dùng được với tài khoản ngân hàng cá nhân | Webhook/API key |
| Shopee | open.shopee.com (Shopee Open Platform), tạo app và chờ duyệt | Partner ID, Partner Key, Shop ID |
| TikTok Shop | partner.tiktokshop.com (Partner Center), tạo app và chờ duyệt | App Key, App Secret |
| Lượt truy cập | Google Analytics 4 | Measurement ID G-XXXX |
| Tên miền | Nhà đăng ký .vn / .com | Trỏ DNS về hosting |
| SEO | Google Search Console | Xác minh tên miền, gửi sitemap.xml |
