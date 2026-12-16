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

## Trang quản trị (Admin)
Mở đường dẫn web kèm `#admin`. Có: Tổng quan, Đơn hàng, Sản phẩm & kho (biến thể, tồn kho, ảnh, CSV), Mã giảm giá, Giao diện, Trang nội dung, Cài đặt.
Bản này lưu thay đổi trong trình duyệt đang dùng (localStorage) và chưa có mật khẩu admin. Giai đoạn backend sẽ chuyển sang cơ sở dữ liệu trên máy chủ và thêm đăng nhập.

## Trước khi bán thật
1. Đổi tài khoản ngân hàng trong Admin → Cài đặt (hoặc `BANK` trong `data.js`).
2. Logo "Lucia Nest" (biểu tượng tổ chim) nằm trong `index.html`, phần `<a class="logo">`.
3. Giai đoạn 2 (Admin + backend) sẽ thay `data.js` bằng cơ sở dữ liệu, thêm ảnh thật, đăng nhập OTP/Google/Facebook, cổng MoMo/ZaloPay/VNPay/thẻ, API GHN/GHTK.

## Đưa lên mạng miễn phí, gắn domain sau
Kéo thả cả thư mục vào https://app.netlify.com/drop (hoặc Cloudflare Pages / Vercel). Có link dạng `ten-shop.netlify.app` ngay, mua domain rồi gắn vào sau.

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
