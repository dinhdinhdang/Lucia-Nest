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
- `video.js` – Studio Video trong Admin (bỏ giọng Trung, nhạc nền, che chữ Trung, phụ đề Việt, xuất video)
- `viral.js` – Video viral trong Admin (bảng hot, tìm, kho, thống kê video Douyin/RedNote, chuyển thẳng sang Studio Video)
- `supabase/viral.sql` – bảng dữ liệu cho Video viral
- `social.js` – Đăng bài trong Admin (soạn bài, AI viết nội dung + hashtag, đăng ngay hoặc hẹn giờ lên 6 trang mạng xã hội)
- `supabase/social.sql` – bảng bài đăng, tài khoản và đồng hồ hẹn giờ
- `supabase/functions/social/index.ts` – hàm trên Supabase giữ kết nối và đăng bài
- `viral-worker/` – máy thu thập chạy trên máy tính của bạn (Python + Edge/Chrome)
- `luyen-noi/` – trang luyện nói tiếng Anh với Gemini, tách riêng khỏi cửa hàng, không có link từ trang bán hàng. Mở bằng địa chỉ web kèm `luyen-noi/`. Khóa Gemini do người dùng tự dán, chỉ lưu trong trình duyệt, không bao giờ ghi vào mã nguồn. Tên mẫu Gemini nằm ở đầu `luyen-noi/gemini.js`
- `supabase/functions/ai/index.ts` – hàm AI trên Supabase: dịch phụ đề, đọc chữ Trung (Claude), giọng đọc tiếng Việt (Google Cloud)

## Trang quản trị (Admin)
Mở đường dẫn web kèm `#admin`. Các mục chia thành 4 cụm, bấm tên cụm ở trên cùng (điện thoại: cạnh dưới) để chuyển:
- **Bán hàng**: Tổng quan, Đơn hàng, Sản phẩm, Kho hàng, Kênh bán hàng, Mã giảm giá, Báo cáo
- **Video**: Chủ đề hot, Tìm video, Kho video, Thống kê, Studio Video
- **Đăng bài**: Soạn bài, Lịch và bài đã đăng, Kết nối trang
- **Website**: Giao diện, Trang nội dung, Blog, SEO

Cài đặt nằm riêng ở cuối menu trái.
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

## Video viral Douyin / RedNote (Admin → Video)
Tìm video đang viral trên Douyin và RedNote (Xiaohongshu), lưu vào kho, so sánh chủ đề, rồi tải bản không watermark và mở thẳng trong Studio Video để sửa.

Douyin và RedNote chặn máy chủ nước ngoài và hay hỏi captcha, nên phần lấy dữ liệu chạy trên **máy tính của bạn** bằng trình duyệt Edge/Chrome thật đã đăng nhập. Trang Admin chỉ gửi lệnh và hiển thị kết quả:
```
Admin → Video ──lệnh──▶ Supabase (viral_jobs) ◀──nhận lệnh── Máy thu thập (viral-worker, máy tính của bạn)
                     ◀──kết quả, video── (viral_videos, viral_hot, Storage 'viral') ◀──ghi── 
```
Cài một lần:
1. Supabase → **SQL Editor** → dán toàn bộ `supabase/viral.sql` → **Run**.
2. Tải thư mục `viral-worker` về máy Windows, đặt cạnh `config.js` (tải cả kho code dạng ZIP là được). Nếu để chỗ khác thì đổi tên `worker.env.example` thành `worker.env` và điền địa chỉ Supabase.
3. Bấm đúp `viral-worker/cai-dat.bat`, chờ hiện "Xong!".
4. Bấm đúp `viral-worker/bat-tu-dong.bat`, nhập email + mật khẩu admin của web (chỉ hỏi lần đầu; máy chỉ lưu phiên đăng nhập, không lưu mật khẩu). Máy thu thập chạy ngầm, không có cửa sổ, và tự bật mỗi khi mở máy Windows, nên không cần mở `chay.bat` nữa.
   - Tắt hẳn: `tat-tu-dong.bat`. Xem lỗi: `xem-nhat-ky.bat` (mở file `worker.log`).
   - Muốn xem nó đang làm gì: chạy `tat-tu-dong.bat` rồi mở `chay.bat` (có cửa sổ đen). Hai chế độ không chạy cùng lúc được.
   - Máy tính phải đang bật (không ngủ) thì lệnh từ Admin mới chạy; lệnh gửi lúc máy tắt sẽ chờ và tự chạy khi máy bật lại.
5. Vào Admin → Video, bấm **Mở cửa sổ đăng nhập Douyin/RedNote**, quét QR bằng app điện thoại. Đăng nhập được giữ cho các lần sau.

Dùng:
- **Chủ đề hot**: lấy bảng hot search của Douyin/RedNote, xem chủ đề nào lên/xuống hạng so với lần trước, dịch sang tiếng Việt (cần hàm AI), bấm "Lấy video viral →" để gom video của chủ đề đó.
- **Tìm video**: gõ từ khoá tiếng Trung (hoặc bấm gợi ý), chọn số bài 30–200.
- **Kho video**: lọc theo chủ đề, nền tảng, lượt thích, ngày đăng; sắp xếp theo thích, tương tác (thích + bình luận×3 + chia sẻ×5 + lưu×2), bình luận, chia sẻ, lưu. Bấm **Tải và sửa trong Studio**: máy thu thập tải bản không watermark nét nhất, đưa lên web, rồi trang tự mở video đó trong Studio Video.
- **Thống kê**: so sánh chủ đề (tổng thích, trung bình mỗi video, cao nhất) và 30 hashtag nổi bật.

Lưu ý:
- Giữ cửa sổ trình duyệt của công cụ mở khi đang tìm hoặc tải (cửa sổ này tự hiện khi có lệnh). Nếu trang hỏi captcha, giải trong cửa sổ đó (công cụ chờ 60 giây).
- Máy thu thập tự giãn mỗi lần tìm cách nhau ít nhất 30 giây để tránh bị khoá tài khoản. Nên dùng tài khoản Douyin/RedNote phụ.
- Gói miễn phí Supabase cho 1 GB và tối đa 50 MB mỗi file. Video lớn hơn chỉ nằm trên máy tính (`Downloads\ViralVideos`). Sửa xong nên bấm **Xoá file** để giải phóng chỗ (tab Thống kê có hiện dung lượng đang dùng).
- RedNote thường không cho biết ngày đăng trong kết quả tìm, nên lọc theo ngày chỉ chính xác với Douyin.
- Ảnh bìa Douyin là link có hạn, có thể mất sau một thời gian; bấm "Tìm lại" chủ đề để làm mới.
- Douyin/RedNote đổi web thường xuyên; nếu một chức năng ngừng chạy, cửa sổ đen sẽ ghi lỗi để sửa.
- Chỉ dùng video để tham khảo xu hướng. Muốn đăng lại video của người khác cần xin phép tác giả.

## Studio Video (Admin → Video → Studio Video)
Sửa video gốc Douyin/1688 thành video tiếng Việt để đăng TikTok, Reels, Facebook. Mọi thứ chạy ngay trong trình duyệt (nên dùng Chrome hoặc Edge trên máy tính), video lưu trong trình duyệt của máy đang dùng, không tải lên máy chủ.
1. **Tải video gốc lên** (mp4, mov, webm; nên 15–90 giây).
2. **Âm thanh & nhạc**: bỏ hết âm thanh gốc (mặc định, hết giọng Trung), hoặc lọc giọng giữ nhạc nền gốc (thử nghiệm). Chọn nhạc nền: 4 kiểu nhạc do web tự soạn (không dính bản quyền) hoặc tải file nhạc của bạn.
3. **Che chữ Trung**: kéo chuột vẽ khung quanh chữ Trung trên video, chọn làm mờ hoặc phủ dải màu, che suốt video hoặc theo khoảng thời gian.
4. **Phụ đề**: bấm "Đọc chữ Trung" để máy đọc chữ trong khung đã vẽ và tự chia dòng theo thời gian. Sau đó dịch sang tiếng Việt và sửa lại. Chữ Việt hiện đúng chỗ chữ Trung cũ, chỉnh được cỡ, màu, viền, nền.
5. **Xuất video**: chọn 9:16, 1:1, 4:5, 16:9 hoặc giữ gốc, 720p hoặc 1080p, gắn tên shop lên góc. Máy phát lại video để quay (mất đúng bằng độ dài video, giữ nguyên tab), rồi bấm tải về. Tải được cả file phụ đề .srt.

Cách đọc chữ và dịch:
- **Miễn phí trên máy**: đọc chữ bằng Tesseract (tải về trình duyệt lần đầu khoảng 20 MB). Đọc được phụ đề rõ, chữ kiểu cách hay nền rối thì hay sai vài chữ, bạn sửa tay.
- **Dịch**: nếu chưa cài AI, web thử trình dịch có sẵn của Chrome, không được thì mở bảng "Dán bản dịch tay" (có nút mở Google Dịch).
- **AI Gemini (miễn phí, chính xác hơn nhiều)**: nếu đã có khoá `GEMINI_API_KEY` (xem phần giọng mô phỏng bên dưới) mà chưa có khoá Claude, hàm `ai` tự dùng Gemini của Google để đọc chữ Trung và dịch. Gói miễn phí của Google AI Studio đủ dùng cho vài chục video mỗi ngày, chỉ cần dán lại hàm `ai` bản mới rồi bấm **Deploy**. Lưu ý: ở gói miễn phí, Google có thể dùng nội dung gửi lên để cải thiện sản phẩm.
- **AI Claude (chính xác hơn nhiều, trả phí)**: có khoá Claude thì hàm `ai` ưu tiên dùng Claude. đọc chữ và dịch giọng văn bán hàng. Cần cài hàm `ai` trên Supabase một lần:
  1. Lấy khoá API ở https://console.anthropic.com → API Keys (cần nạp tiền; đọc chữ và dịch một video 1 phút tốn khoảng vài nghìn đồng).
  2. Supabase → **Edge Functions → Secrets** → thêm `ANTHROPIC_API_KEY` = khoá vừa lấy.
  3. Supabase → **Edge Functions → Deploy a new function → Via Editor**, đặt tên `ai`, dán toàn bộ file `supabase/functions/ai/index.ts`, bấm **Deploy**.
  Hoặc dùng Supabase CLI: `supabase secrets set ANTHROPIC_API_KEY=...` rồi `supabase functions deploy ai`.
  Chỉ tài khoản admin đã đăng nhập mới gọi được hàm này; khoá Claude nằm trên Supabase, không lộ ra trình duyệt.

**Giọng AI Gemini** (tab Âm thanh & nhạc, mặc định): 30 giọng nam nữ có sẵn của Gemini đọc được tiếng Việt, chỉ cần khoá `GEMINI_API_KEY` (cách lấy ở phần giọng mô phỏng bên dưới), không cần gắn thẻ Google Cloud. Nếu chưa có khoá `GOOGLE_TTS_KEY`, web tự ẩn các giọng Google Cloud.

**Giọng đọc Google Cloud** (không bắt buộc): đọc từng dòng phụ đề tiếng Việt thành giọng nói bằng Google Cloud, đặt đúng thời điểm, nhạc tự nhỏ lại khi đang đọc. Dòng nào đọc dài hơn phụ đề sẽ được báo, có nút kéo dài phụ đề cho vừa. Giọng WaveNet miễn phí 4 triệu ký tự mỗi tháng (một video ngắn chỉ vài trăm ký tự). Cần cài một lần:
  1. Vào https://console.cloud.google.com, đăng nhập Gmail, tạo dự án mới (Select a project → New project), rồi gắn thẻ thanh toán (Billing). Google chỉ thu tiền khi dùng quá phần miễn phí.
  2. Ô tìm kiếm trên cùng gõ **Cloud Text-to-Speech API**, mở ra và bấm **Enable**.
  3. Vào **APIs & Services → Credentials → Create credentials → API key**, sao chép khoá. Bấm vào khoá vừa tạo, phần **API restrictions** chọn **Restrict key** và chỉ tick **Cloud Text-to-Speech API**, bấm Save.
  4. Supabase → **Edge Functions → Secrets** → thêm `GOOGLE_TTS_KEY` = khoá vừa sao chép.
  5. Nếu đã tạo hàm `ai` trước đó: mở hàm `ai` trong Supabase, dán lại toàn bộ file `supabase/functions/ai/index.ts` bản mới, bấm **Deploy**. Chưa tạo thì làm theo bước 3 ở trên.

**Giọng mô phỏng giọng thật** (cùng chỗ với giọng AI): ghi âm giọng của bạn khoảng 10–30 giây và đọc một câu đồng ý, Google (Gemini) tạo ra một giọng nghe giống bạn để đọc phụ đề. Trong ô chọn giọng, chọn **+ Tạo giọng mô phỏng mới...**, ghi âm ngay trên web (hoặc tải file ghi âm), tick ô xác nhận, bấm **Tạo giọng**. Giọng đã tạo nằm trong nhóm "Giọng của bạn" và lưu trên trình duyệt đang dùng. Chỉ dùng giọng của chính mình hoặc người đã đồng ý. Chi phí ước khoảng vài trăm đến 1.000đ cho mỗi phút giọng đọc. Cần cài một lần:
  1. Vào https://aistudio.google.com, đăng nhập Gmail, bấm **Get API key → Create API key**. Nên chọn cùng dự án Google Cloud đã gắn thẻ thanh toán ở trên. Sao chép khoá.
  2. Supabase → **Edge Functions → Secrets** → thêm `GEMINI_API_KEY` = khoá vừa sao chép.
  3. Mở hàm `ai` trong Supabase, dán lại toàn bộ file `supabase/functions/ai/index.ts` bản mới, bấm **Deploy**.

Chưa có ở bản này: xoá chữ bằng AI vẽ lại nền (cần máy chủ GPU), nghe lời nói Trung (không có phụ đề trên hình). Video xuất xong bấm **Đăng lên mạng xã hội** để chuyển sang phần Đăng bài. Video lấy từ Admin → Video được đưa thẳng vào Studio (xem phần trên).

## Đăng bài mạng xã hội (Admin → Đăng bài)
Đăng một lần lên fanpage Facebook, Instagram, Threads, Pinterest, TikTok, YouTube. Lấy video vừa xuất từ Studio Video, tải ảnh/video khác lên, hoặc lấy ảnh sản phẩm. AI xem hình, phụ đề và thông tin sản phẩm rồi viết nội dung + hashtag riêng cho từng trang. Đăng ngay, hẹn giờ (không cần bật máy) hoặc lưu nháp.

Cài một lần:
1. Supabase → **SQL Editor** → dán toàn bộ `supabase/social.sql` → **Run**.
2. **Edge Functions → Deploy a new function → Via Editor**: đặt tên `social`, dán toàn bộ `supabase/functions/social/index.ts`, bấm **Deploy**.
3. Mở hàm `social` → Settings, **tắt Verify JWT** rồi Save. Đồng hồ hẹn giờ gọi vào không có phiên đăng nhập; hàm tự kiểm tra admin hoặc mã bí mật của đồng hồ.
4. Mở hàm `ai`, dán lại bản mới, bấm **Deploy** (thêm phần viết nội dung).
5. Admin → Đăng bài → **Kết nối trang**: bấm **Cài đặt** ở từng trang, làm theo các bước hiện ra. Mỗi trang cần một app nhà phát triển của riêng bạn (miễn phí).

| Trang | Đăng được | Lưu ý |
|---|---|---|
| Facebook (fanpage) | chữ, ảnh, nhiều ảnh, video | Video dọc 9:16 dài 3–90 giây thành Reel. App Meta phải ở chế độ Live thì khách mới thấy bài |
| Instagram | ảnh, nhiều ảnh, Reel | Cần tài khoản Business hoặc Creator, liên kết với fanpage thì tự kết nối cùng Facebook. Tối đa 5 hashtag |
| Threads | chữ, ảnh, nhiều ảnh, video | Tối đa 500 ký tự, 1 chủ đề |
| Pinterest | ảnh, tối đa 5 ảnh, video | App mức Trial tạo ghim chỉ mình bạn thấy; phải xin duyệt Standard |
| TikTok | video | Gửi vào Hộp thư trong app TikTok, bạn dán nội dung và bấm Đăng. TikTok không duyệt tự đăng công khai cho app nội bộ |
| YouTube | video (Shorts nếu dọc, tối đa 3 phút) | Bấm Publish app trên Google Cloud, để Testing thì 7 ngày phải kết nối lại |

- Mỗi file tối đa 50 MB (gói miễn phí Supabase). Video lớn hơn được nén bớt ngay trong trình duyệt. Nên dùng Chrome hoặc Edge trên máy tính.
- Mất kết nối đúng lúc bấm đăng thì web không tự đăng lại, để tránh trùng bài; bạn kiểm tra trang rồi bấm **Thử lại**.
- File tạm được dọn khỏi Supabase 7 ngày sau khi đăng xong (30 ngày nếu còn trang bị lỗi).
- **Xếp vào khung giờ trống**: chọn giờ gần nhất trong khung giờ của shop mà chưa có bài nào hẹn. Khung giờ và chữ ký được nhớ trên trình duyệt đang dùng.
- Lấy video từ Studio thì AI tự viết nội dung luôn. Bài cũ có nút **Đăng lại bài này** để soạn bài mới từ bài đó.
- Token và mã bí mật nằm trong bảng chỉ máy chủ đọc được.
- Chỉ đăng video, hình bạn có quyền dùng.

**Shopee Video:** Shopee chỉ mở API đăng video cho shop Yêu thích, shop Mall hoặc công ty phần mềm, nên người chỉ làm affiliate phải tự đăng trong app. Tick **Shopee Video** ở Soạn bài: AI viết nội dung, tới giờ bài hiện ở **Chờ bạn bấm đăng** với nút tải video, chép nội dung, mở sản phẩm cần gắn và đánh dấu đã đăng.

**Giỏ hàng TikTok:** TikTok dùng sản phẩm TikTok Shop, không dùng link Shopee. Ghi link hoặc tên sản phẩm ở tab TikTok; khi video vào Hộp thư, bạn gắn giỏ hàng trong app rồi bấm Đăng. Gắn tự động cần app trên TikTok Shop Partner Center (quyền `creator.video.write`), chưa làm.

**Link Shopee affiliate:** ở Soạn bài, gõ tên sản phẩm rồi bấm **Tìm trên Shopee**. Web mở trang Product Offer của Shopee Affiliate (tên đã chép sẵn), bạn bấm **Get Link** rồi dán link về. Dán link sản phẩm thường cũng được, web đổi thành link affiliate bằng Affiliate ID điền ở **Cài đặt Shopee Affiliate**. Có App ID và mã bí mật Open API thì kết quả hiện ngay trong web.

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
