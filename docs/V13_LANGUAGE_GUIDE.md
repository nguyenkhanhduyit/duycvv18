# V13 — Quản lý ngôn ngữ tập trung

## Cách kích hoạt
1. Tạo/chọn project Google Cloud, bật billing và Cloud Translation API (https://console.cloud.google.com/apis/library/translate.googleapis.com).
2. Tạo API key tại https://console.cloud.google.com/apis/credentials, giới hạn key cho Cloud Translation API. Không đưa key vào frontend, Git hoặc gửi qua chat.
3. Trong Vercel → Project → Settings → Environment Variables, thêm `GOOGLE_TRANSLATE_API_KEY` và tùy chọn `GOOGLE_TRANSLATE_DAILY_LIMIT=100000` (giới hạn số ký tự nguồn mới/ngày UTC của ứng dụng, không phải hạn mức miễn phí Google). Đặt thêm quota/budget alerts của Google Cloud, kiểm tra giá tại https://cloud.google.com/translate/pricing. Deploy lại.
4. Admin → Cấu Hình Hệ Thống → Ngôn ngữ website: bật dịch tự động, chọn ngôn ngữ, Lưu Cấu Hình. Tiếng Việt luôn bật. Chỉnh nội dung tiếng Việt như trước.
5. Mở website, chọn ngôn ngữ, xác minh nội dung, liên kết, Blog, fallback và badge Powered by Google Translate. Kiểm tra đủ các ngôn ngữ trên Vercel Preview trước production. Badge chính thức được tải từ tài liệu Google; nếu không hiện, cần kiểm tra truy cập ảnh hoặc tải badge chính thức từ https://docs.cloud.google.com/translate/attribution và lưu cục bộ trước khi phát hành.

## Kiến trúc và SEO
Cloud Translation Basic v2 chính thức; server chỉ dịch trường văn bản công khai đã định nghĩa, giữ nguyên URL, ID, ảnh và dữ liệu bí mật. Cache KV theo nội dung nguồn và ngôn ngữ, quota ứng dụng, timeout. API lỗi thì giữ tiếng Việt và thông báo. Giao diện và văn bản CMS được xử lý riêng; ảnh/video nhúng không được dịch. Tắt chế độ tự động để quay về bản dịch thủ công đã lưu. Chế độ mặc định giữ nguyên manual. URL bản dịch tự động: noindex, canonical VI, bỏ khỏi sitemap/hreflang; ngôn ngữ tắt redirect 302. Việc bật có thể ảnh hưởng xếp hạng URL ngoại ngữ cũ. Không bật production trước khi đánh giá Search Console nếu đang SEO ngoại ngữ.

## Kiểm thử
`npm ci` → `node scripts/audit/home-v13-translation-check.mjs` → `npm run build` → `npm run dev:local`.
Để thử Google thật ở local, đặt biến GOOGLE_TRANSLATE_API_KEY trong môi trường PowerShell của tiến trình chạy local (không commit key). Backend local không sử dụng Redis production.

## Kết quả và giới hạn
181 JS/JSX/MJS/CJS qua kiểm tra cú pháp TypeScript transpile; 12/12 test mới dùng API/middleware thật với KV và Google provider giả lập; V12 API 7/7, V11 SEO 18/18. Chromium kiểm thử component TranslationSettings, SectionLocaleBar, Header/Hero, hook dịch bằng React 18 thay thế, router/fetch giả lập; nút lưu trên ảnh đọc form, không phải toàn bộ CMS, API persistence được test riêng. Ảnh dùng dữ liệu mẫu dự án và phản hồi tiếng Anh mô phỏng. Chưa gọi Google API thật, chưa xác minh chất lượng bản dịch, badge Google tải từ mạng, Redis/Vercel production hoặc full React 19/Vite 8 build. `npm ci --offline` bị ENOTCACHED Vite 8.0.16. Không có key thật trong gói.
