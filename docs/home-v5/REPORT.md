# HOME EXPERIENCE V5 — Loop Typing & Viewport Rendering

Cơ sở: DUY_HOME_EXPERIENCE_SOURCE_2026-11-28.zip (214 file). Không sửa Admin NASANI, API, Redis, Cloudinary, biến môi trường hoặc middleware.

## 1. Carousel
- Bỏ hoàn toàn copy "Vuốt để xem thêm" và tương đương trong các locale.
- Giữ nút trước/sau, số item ở giữa, chấm khi ít item, thanh tiến độ khi nhiều item. Compact filter chỉ dùng thanh tiến độ.

## 2. Typing
- Dùng state machine chung cho Hero, mô tả Ưu điểm/Dự án/Blog, đánh giá.
- 65 ms mỗi grapheme nhập; 42 ms mỗi grapheme xóa; giữ trọn câu tối thiểu 3.2 s, dài hơn tùy độ dài (tối đa 10 s); đợi 500 ms khi trống rồi lặp. Một câu cũng lặp, nhiều câu Hero luân phiên.
- Không tăng số ký tự mỗi tick; không tự reset khi đổi trạng thái viewport/tab. Dừng timer ngoài viewport, tab ẩn, reduced motion. Hover chuột trên text tạm dừng và hiện đầy đủ để đọc. Mobile không bị khóa do hover giả lập. Giữ văn bản đầy đủ trong DOM và kích thước khi gõ/xóa.

## 3. Viewport
- Intersection Observer phân riêng điều khiển hiển thị và ưu tiên tài nguyên. Các section dưới Hero, nhóm Hero, header section, card, controls, CTA, map, cột Footer ở xa bị ẩn bằng opacity. Giữ layout, văn bản, liên kết và src. Không sử dụng display:none, không unmount nội dung SEO.
- Vùng gần: pre-reveal 180 px theo trục dọc và 100 px theo root ngang, thêm scrollMargin 160 px ở scroller lồng nếu trình duyệt hỗ trợ. Trình duyệt cũ giữ clipping native trên carousel ngang để tránh card trắng. Không có fade-in che nội dung khi đi vào viewport. Header/menu sticky, nút điều hướng nổi không bị ẩn do cơ chế này.
- Section ở xa có content-visibility:auto khi hỗ trợ, với kích thước intrinsic đo từ chính section; bỏ containment và khôi phục opacity khi gần. Đo lại khi dữ liệu, cấu trúc DOM, font, hoặc viewport thay đổi đáng kể. Không đo lại theo từng tick typing hoặc mỗi thay đổi nhỏ chiều cao address bar.
- Tài nguyên img giữ src thật + native lazy loading; chuyển eager khi gần 420 px (mạng hạn chế 140 px), hỗ trợ scrollMargin ngang. Native lazy phụ thuộc trình duyệt; không tuyên bố mọi request ảnh ngoài viewport bị chặn tuyệt đối. Ảnh Hero vẫn eager/high priority.
- CompanyMap giữ khung theo tỷ lệ, chưa tạo iframe khi ở xa. Tạo iframe một lần khi đến vùng tải trước; giữ tài nguyên khi cuộn đi rồi quay lại. Nếu Intersection Observer không hỗ trợ thì fallback tải bình thường.
- Focus bàn phím và điều hướng tới section khôi phục khối đích; cleanup bỏ observer, listener, timer và thuộc tính trạng thái. HomeViewportController nằm trong nội dung đã qua SiteLockGuard để có thể mount/unmount khi trang khóa/mở.

## 4. Kiểm thử thực tế
- Parse JS/JSX/MJS/CJS bằng TypeScript parser: 152/152 file. Parse CSS bằng PostCSS: 21/21 file.
- node scripts/audit/home-v5-check.mjs: 10/10 PASS (state machine, Unicode, timing, code kiểm tra carousel và hook).
- python scripts/audit/home-v5-viewport-browser.py: 14/14 PASS trên Chromium với DOM fixture và helper thật, gồm geometry, offscreen, re-entry, horizontal, focus, cleanup, thời điểm tạo iframe local data URI. Không phải React E2E hoặc truy cập Google Maps thật.
- Regression home-experience-check: 15 PASS (12+3); admin-ui-seo-check: 24/24; nasani-pagination-check: 10/10; admin-v3-check: 8/8.
- Build: BLOCKED. npm run build báo vite not found; npm ci --offline --ignore-scripts báo ENOTCACHED vite-8.0.16.tgz. Không chạy React production, không đo Lighthouse/Core Web Vitals, không đảm bảo không có frame trắng trên mọi thiết bị; cần xác minh với website thật. Network iframe ngoài bị môi trường chặn, fixture chỉ dùng data URI.

## 5. Cập nhật
Sao lưu, ghi đè file PATCH đúng đường dẫn. Không ghi đè .env thật. Chạy `npm ci`, `node scripts/audit/home-v5-check.mjs`, `npm run build`, `npm run dev`. Test 2 chu kỳ typing, swipe card cuối, scroll nhanh đến footer và ngược lại, xem Network/Performance DevTools trên mobile/laptop. Không deploy nếu build thất bại.

Tham chiếu: https://developers.google.com/search/docs/crawling-indexing/javascript/lazy-loading ; https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/content-visibility ; https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/contain-intrinsic-block-size

## 6. Các file thay đổi / bổ sung

- `docs/home-v5/REPORT.md` (NEW)
- `scripts/audit/home-experience-browser.py`
- `scripts/audit/home-v5-check.mjs` (NEW)
- `scripts/audit/home-v5-viewport-browser.py` (NEW)
- `src/components/common/MobileCarousel.jsx`
- `src/components/common/ViewportTyping.jsx`
- `src/components/home/HeroSection.jsx`
- `src/components/layout/CompanyMap.jsx`
- `src/hooks/useLoopTyping.js` (NEW)
- `src/hooks/useNearViewportAssets.js`
- `src/pages/HomePage.jsx`
- `src/styles/home-experience.css`
- `src/styles/mobile-carousel.css`
- `src/utils/nearViewportAssets.js`
- `src/utils/scrollToSection.js`
- `src/utils/typingCycle.js` (NEW)
- `src/utils/viewportBlocks.js` (NEW)
