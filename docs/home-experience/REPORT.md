# BẢN NÂNG CẤP HOME EXPERIENCE & VIEWPORT LOADING

## Nền dự án
`DUY_NASANI_UI_SEO_SOURCE_2026-11-28.zip`. Giữ Admin NASANI, API ghi dữ liệu, Redis, Cloudinary, màu gradient và chính sách SEO từ bản trước. Bản này sửa giao diện public, lớp đọc dữ liệu phía client và middleware cung cấp snapshot trang chủ.

## Phạm vi triển khai
- **Carousel:** dùng scroll-snap; desktop giữ grid hiện có (khu vực testimonials có overflow vẫn có điều hướng). Mobile <=768px: một hàng, nhìn được một phần thẻ kế tiếp, nút trước/sau 44px, chỉ số, chấm tối đa 6 hoặc thanh tiến độ; bộ lọc dự án chuyển thành dải ngang. Không auto-play; không loại card hoặc liên kết khỏi DOM. Có phím mũi tên/Home/End khi focus track.
- **Hover/touch:** card, ảnh, icon, nút, badge, thống kê, link và footer được điều chỉnh hiệu ứng nhấc nhẹ/viền/đổ bóng; touch không giữ hiệu ứng tilt, nút phản hồi khi nhấn. Dùng màu thương hiệu đã cấu hình. Bỏ tải hiệu ứng cursor sinh hạt liên tục. Tắt hiệu ứng fade-in làm Hero bị ẩn lúc đầu và animation ảnh/halo/stars liên tục.
- **Menu:** drawer <=1100px theo champagne/cream hiện có, brand header, liên kết đánh số, trạng thái active, chuyển ngôn ngữ dưới cùng, nền che màn hình, đóng bằng toggle/overlay/Escape, trap focus bằng bàn phím, trả focus khi đóng, khóa cuộn có cleanup. Các link section có URL fragment thật. Không đổi menu nghiệp vụ.
- **Typing:** Hero giữ khoảng trống cho cụm từ dài nhất, xử lý grapheme, dừng timer khi ra khỏi viewport hoặc tab ẩn. Description của Ưu điểm, Dự án, Blog Preview và review dùng component ViewportTyping, nội dung hiển thị tăng dần, không hiện sẵn rồi chồng chữ. Giữ nội dung đầy đủ trong DOM và kích thước; có prefers-reduced-motion; review chạy một lần. Khi quay lại Hero, vòng typing bắt đầu lại. Các H1/H2 và CTA không bị ẩn để chờ animation.
- **First render:** middleware đã đọc dữ liệu KV, bổ sung snapshot trang chủ chỉ với dữ liệu công khai, tối đa 3 bài nổi bật đã xuất bản/hiển thị; loại settings, media library, bài nháp, dữ liệu bài viết trong bản dịch; giới hạn JSON 180.000 ký tự. Trang chủ đọc snapshot đúng pathname, render ngay khi React khởi tạo; request đầy đủ vẫn chạy nền để cập nhật dữ liệu, cache chỉ nhận payload đầy đủ đã xác nhận API. Nếu thiếu snapshot, skeleton trong layout thay cho overlay toàn màn hình; production nếu API thất bại không giả vờ tải vô hạn mà hiển thị thông báo thử lại. Timeout request 10s. Không phải SSR/SSG; vẫn cần JS và middleware hoạt động. Snapshot có thể khác dữ liệu API nếu Admin cập nhật giữa hai lần đọc; không bảo đảm CLS bằng 0.
- **Loading theo viewport:** Hero profile vẫn loading=eager/fetchPriority=high, có width/height; logo header eager; ảnh card/iframe giữ src thật, native lazy loading, IO nâng loading thành eager trong rootMargin 420px dọc/100px ngang; Save-Data và 2G giảm vùng chuẩn bị còn 140px, không promote iframe. Browser vẫn tự quyết thời điểm tải native lazy; đây không phải chặn tuyệt đối request ngoài viewport. MutationObserver chỉ quét khi thêm node ảnh/iframe, cleanup khi unmount. Blog route tách bundle theo route. Không loại SEO text/link khỏi DOM, không dùng delayed render phụ thuộc click/swipe. Không đổi robots/sitemap/canonical.

## Kiểm thử thực hiện
- Parser TypeScript/PostCSS: 148 JS/JSX/MJS/CJS, 21 CSS, 0 lỗi parse. Đây không phải Typecheck/build.
- `node scripts/audit/home-experience-check.mjs`: 12/12 logic bootstrap và geometry; thêm 3 kiểm tra route snapshot/dedup/cache thất bại PASS.
- `python scripts/audit/home-experience-browser.py`: 16/16 nhóm kiểm tra CSS/DOM fixture trên Chromium 320/390/414/768/1024/1440px: overflow, carousel 24 mục, dải filter 15 mục, item cuối/trước, kích thước drawer, hover Desktop. Fixture dùng dữ liệu minh họa và helper thật, không chạy React.
- `python scripts/audit/home-viewport-browser.py`: 2 assertion PASS trên Chromium độc lập: hero eager, ảnh gần eager, ảnh xa lazy ban đầu; khi cuộn đến gần, ảnh xa được promote. Test kết hợp ban đầu chưa ổn định trong môi trường headless, nên tách trang kiểm thử độc lập; không đo network bytes hoặc latency.
- Regression: admin-ui-seo-check 24/24 PASS, nasani-pagination-check 10/10 PASS, admin-v3-check 8/8 PASS.
- Build: `npm ci --offline` BLOCKED (ENOTCACHED Vite 8.0.16); `npm run build` BLOCKED (vite not found). React E2E, keyboard focus thực tế, chuyển ngôn ngữ, typing runtime, Vercel/Redis thật, Lighthouse và CWV field: NOT TESTED. Chưa xác nhận đạt mục tiêu tốc độ, điểm Google hay hoàn thiện tuyệt đối.
- Ảnh PNG: chụp Chromium fixture HTML/CSS, không phải screenshot website production, không phải ảnh AI.

## Cách cập nhật
Sao lưu source hiện tại và cấu hình `.env` trước. Patch áp dụng trực tiếp lên bản NASANI UI SEO gần nhất. Không thay đổi secrets, database, tài nguyên Cloudinary. Nếu có chỉnh tay, merge diff trước khi ghi đè. Dùng Node >=22.12; `npm ci`, `node scripts/audit/home-experience-check.mjs`, `npm run build`, `npm run dev`. Để kiểm tra luồng dữ liệu local có thể chạy `npm run dev:api:stub` ở terminal khác theo tài liệu dự án. Kiểm tra DevTools network (API, ảnh LCP, lazy), Lighthouse Mobile, mở menu, swipe/filter, review typing, reload và Blog. Chỉ deploy production sau staging pass. Middleware cần deploy cùng frontend để snapshot có tác dụng.

## File thay đổi từ bản gốc
- `lib/pageBootstrap.js`
- `middleware.js`
- `scripts/audit/home-experience-browser.py` [NEW]
- `scripts/audit/home-experience-check.mjs` [NEW]
- `scripts/audit/home-viewport-browser.py` [NEW]
- `src/App.jsx`
- `src/components/BrandIcon.jsx`
- `src/components/common/MobileCarousel.jsx`
- `src/components/common/SectionHeading.jsx`
- `src/components/common/ViewportTyping.jsx` [NEW]
- `src/components/home/BenefitsSection.jsx`
- `src/components/home/BlogPreviewSection.jsx`
- `src/components/home/HeroSection.jsx`
- `src/components/home/PortfolioSection.jsx`
- `src/components/home/TestimonialsSection.jsx`
- `src/components/layout/Header.jsx`
- `src/components/layout/ScrollProgress.jsx`
- `src/components/layout/SectionLink.jsx`
- `src/hooks/useMobileNav.js`
- `src/hooks/useNearViewportAssets.js` [NEW]
- `src/hooks/useTheme.js`
- `src/hooks/useWebsiteData.js`
- `src/main.jsx`
- `src/pages/HomePage.jsx`
- `src/styles/home-experience.css` [NEW]
- `src/styles/mobile-carousel.css`
- `src/styles/mobile-nav-luxury.css`
- `src/utils/carouselViewport.js` [NEW]
- `src/utils/dataService.js`
- `src/utils/localeSync.js`
- `src/utils/nearViewportAssets.js` [NEW]
