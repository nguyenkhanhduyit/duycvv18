# V14 — Mở rộng danh mục ngôn ngữ

Cập nhật từ V13. 194 lựa chọn (tiếng Việt gốc + 193 đích, gồm biến thể ngôn ngữ) dựa trên bảng NMT được công bố tại https://cloud.google.com/translate/docs/languages, đối chiếu ngày 29/11/2026. Đây là danh mục tĩnh, không phải danh sách được lấy trực tiếp từ tài khoản Google Cloud. Mã /zh hiện tại được giữ và gửi zh-CN; /zh-tw gửi zh-TW, /pt-br gửi pt-BR. Các mã trùng nghĩa được gộp. Chưa xác minh trực tiếp 193 đích bằng API key thật. Chế độ thủ công chỉ hỗ trợ 5 ngôn ngữ cũ; bật dịch Google để mở danh mục. Không tự bật tất cả khi nâng cấp. Dữ liệu đã lưu và bản dịch cũ được bảo toàn.

Admin > Cấu Hình Hệ Thống > Ngôn ngữ website: bật dịch tự động, tìm tên hoặc mã, chọn các ngôn ngữ muốn dùng, hoặc xóa ô tìm kiếm và nhấn Chọn kết quả để chọn toàn bộ. Chỉ đã chọn giúp kiểm tra danh sách. Lưu Cấu Hình. Tiếng Việt luôn bắt buộc. Lọc/tìm kiếm không làm mất lựa chọn ngoài vùng hiển thị. Menu công khai có tìm kiếm khi hơn 5 ngôn ngữ; chỉ hiện lựa chọn được lưu. Các ngôn ngữ ngoài nhóm cũ có biểu tượng quả địa cầu thay vì gán sai quốc kỳ. Một số tên ít phổ biến dùng nhãn tiếng Anh khi trình duyệt thiếu ICU.

API Google Cloud Translation Basic (NMT) giữ nguyên biến GOOGLE_TRANSLATE_API_KEY và GOOGLE_TRANSLATE_DAILY_LIMIT. Không tự dịch 193 ngôn ngữ cùng lúc, chỉ gọi khi người dùng chọn và chưa có bản dịch cache tương ứng. Lưu ý API tính phí theo lượng ký tự; theo dõi quota và billing trong Google Cloud. Tài liệu API: https://cloud.google.com/translate/docs/reference/rest/v2/translate và https://cloud.google.com/translate/docs/reference/rest/v2/languages. Không cần tạo một key cho từng ngôn ngữ.

V14 mở rộng cả routing, cấu hình CMS, kiểm tra API, menu, bản dịch các nhãn tSite cho ngôn ngữ mới. Giữ chính sách canonical tiếng Việt/noindex đối với bản dịch tự động và sitemap tiếng Việt. Nội dung gốc, ảnh, URL bài viết và bản dịch nhập tay không bị ghi đè. Hỗ trợ dir RTL cho main content đã dịch, nhưng chưa kiểm thử toàn diện bố cục RTL trên mọi module. Không tuyên bố mọi chuỗi giao diện hard-code, nội dung nhúng hoặc mọi định dạng đều đã dịch chính xác.

## Kiểm thử
- `node scripts/audit/home-v14-language-check.mjs`: 7/7 PASS (catalog, route, tên/mã, config, target Google mock, UI/cache, disabled/RTL).
- `node scripts/audit/home-v13-translation-check.mjs`: 15/15 PASS (12 hồi quy + 3 nhóm V14, API/middleware thật với KV và Google giả lập; lưu 194, HTTP/noindex/canonical/sitemap, tắt ngôn ngữ).
- Syntax transpile JS/JSX/MJS/CJS: 183 file, không lỗi cú pháp.
- Chromium chạy các component React thật với runtime React 18 thay thế và router/API mô phỏng: tìm không dấu, chọn qua bộ lọc, đọc form 194, bỏ chọn, không tràn ngang ở 390px, menu chỉ hiện cấu hình, chọn tiếng Pháp hiển thị Hero và navigation từ dữ liệu dịch mô phỏng. Không phải bản dịch Google thực tế. Một số ảnh, icon/font ngoài không tải được.
- Build production BLOCKED: npm ci --offline lỗi ENOTCACHED vite 8.0.16. Chưa chạy E2E React 19/Vite 8, Redis thật, Google Cloud thật hoặc toàn bộ ngôn ngữ.

## Chạy trên máy
```
npm ci
node scripts/audit/home-v14-language-check.mjs
node scripts/audit/home-v13-translation-check.mjs
npm run build
npm run dev:local
```
Local API offline không cung cấp bản dịch Google thật. Kiểm tra dịch trên Vercel Preview với môi trường server được cấu hình và quota phù hợp trước khi bật Production.
