# HOME V9 — Màu sắc toàn bộ trang chủ

Nền: DUY_HOME_V8_SOURCE.zip. Thay mục Màu Tiêu Đề Trang Chủ bằng Màu Sắc Toàn Bộ Trang Chủ (Admin > Trang chủ). Có 23 trường HEX, color picker đồng bộ, preview bảng màu, cảnh báo tương phản và bật/tắt tùy chỉnh. Màu riêng cho các nền section; màu card, chữ, viền, badge và gradient dùng chung. Header/footer có nền và chữ riêng. Màu gradient dùng cho tiêu đề, thống kê, CTA và các nút chính. Màu sao đánh giá riêng; không thay đổi logic animation, phân trang, SEO hay viewport. Khi bật, bảng màu trang chủ được ưu tiên hơn gradient thương hiệu Footer ở các widget trong trang chủ. Trang Blog riêng giữ màu cũ; ảnh, video, bản đồ nhúng và nội dung do bên thứ ba render không bị đổi màu.

## Cách sử dụng
1. Sao lưu source và giữ file .env hiện tại. Ghi đè PATCH theo đường dẫn (nền V8) hoặc dùng SOURCE.
2. Chạy `npm ci` nếu chưa cài thư viện. `npm run build` rồi `npm run dev:local` để thử website và Admin local.
3. Vào Admin > Trang chủ > Màu Sắc Toàn Bộ Trang Chủ. Chọn màu hoặc nhập mã HEX #RRGGBB. Nhập mã hợp lệ sẽ tự bật tùy chỉnh; có thể tắt bằng checkbox. Nhấn Lưu của Trang chủ và mở lại trang công khai để kiểm tra.
4. Khôi phục mặc định đặt lại các ô màu và tắt tùy chỉnh. Lưu để trả về giao diện V8 (giữ gradient tiêu đề cũ đã lưu trước đây). Không cần sửa Redis, Cloudinary hoặc biến môi trường.

## Luồng dữ liệu
`homeTheme` nằm ở root website_data, chung mọi ngôn ngữ. Admin thu thập/sanitize vào payload; API chỉ nhận danh sách HEX cố định; giữ giá trị cũ nếu request cũ không có homeTheme. Home bootstrap mang homeTheme, public React đọc snapshot hoặc API, áp dụng CSS variables trong wrapper riêng. Không thêm class hoặc biến màu vào Admin, Blog riêng. API local dùng cùng logic validation.

## Bằng chứng
- `node scripts/audit/home-v9-theme-check.mjs`: 13/13 PASS, gồm dữ liệu, scope, locale, bootstrap, HEX, contrast.
- `node scripts/audit/home-v9-theme-api-check.mjs`: 6/6 nhóm PASS, HTTP thật trên local stub và DB file tạm, KV bị chặn. Không dùng production.
- `python scripts/audit/home-v9-theme-browser.py`: 6/6 nhóm PASS, Chromium DOM/CSS fixture và form JS thật; kiểm tra palette từng section, card, viền, text, star, gradient, header/footer, phạm vi áp dụng, đồng bộ input, invalid HEX, reset, 320/390/768/1440px. Không mount toàn bộ React.
- JSX: 4 file sửa/thêm parse thành công; CSS: 2 file parse thành công; JS kiểm tra cú pháp 5 file chính thành công.
- Regression: V8 phân trang 14/14, V7 SEO 14/14, V6 typing 13/13.
- Build BLOCKED: npm ci --offline báo ENOTCACHED Vite 8.0.16. Chưa kiểm thử React E2E, Redis/Vercel production. Cảnh báo tương phản chỉ kiểm tra các cặp màu cơ bản, không phải chứng nhận WCAG. Preview là bảng màu minh họa chứ không phải toàn bộ trang thực.
