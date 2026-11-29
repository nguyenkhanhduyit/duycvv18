# NASANI Admin — UI, Gradient & Technical SEO | 28/11/2026

## Phạm vi và cơ sở
Bản nền DUY_ADMIN_NASANI_SOURCE_2026-11-28.zip. Giữ nhận diện NASANI đỏ/trắng, sidebar, phân trang, API và dữ liệu. Không chuyển framework, không cài thêm dependencies, không deploy hoặc ghi dữ liệu production. Audit tập trung vào các luồng người dùng yêu cầu và các điểm SEO trong source; không phải kiểm chứng toàn bộ website production hay từng thao tác của 17 module.

## UI/UX
- Media: thumbnail `c_fit`/object-fit contain, tên và metadata, grid/list, thanh tìm kiếm/sắp xếp/reset, tổng số và phân trang, nút upload ngang, thao tác Xem/Sao chép/Gỡ rõ ràng. Gỡ là gỡ danh sách quản trị, không xóa asset Cloudinary; xác nhận trước khi gỡ.
- Checkbox: kích thước 18px native, accent đỏ NASANI, focus/disabled; không can thiệp input checkbox ẩn của switch. Sửa min-width 220px từ CSS cũ gán nhầm cho cột checkbox Blog (nay 48px). Chọn tất cả theo trang và trạng thái indeterminate.
- Nút xóa: phân biệt với thao tác thường; đổi nhãn Xóa tất cả thành Xóa đã chọn để phản ánh chính xác nghiệp vụ Blog. Giữ xác nhận xóa hiện có. Tìm kiếm/reset chuẩn hóa cho thanh header, Blog, danh mục, danh sách nội dung và Media. Sửa reset Blog để giữ danh mục đang chọn.
- Khung trang: sửa tiêu đề tĩnh Media lệch và các nút upload quá rộng.

## Màu trang chủ / footer
Bản cũ không có control gradient riêng của Hero; màu Footer có control nhưng `saveWebsiteData()` không serialize `brandColor` và `brandIcon`. Sửa cả client serializer, merge locale và API bảo toàn khi payload cũ thiếu các trường. Thêm `hero.titleGradient` dùng chung ngôn ngữ; dòng tiêu đề thứ hai Hero lấy gradient từ dữ liệu. Footer gradient cung cấp CSS variables cho các thành phần thương hiệu đã được BrandThemeProvider quản lý: icon, hotline, popup CTA và nút lên đầu trang. Không phải chức năng đổi toàn bộ nền website. Khi chưa lưu gradient Hero, giao diện public vẫn dùng CSS gốc; khi dùng reset và lưu, áp dụng palette gold mặc định #C9A96E/#E5C98A. Hai panel nhập HEX + color picker đồng bộ, preview, reset, kiểm tra #RRGGBB. Màu tùy chọn cực sáng/tối cần người dùng chọn để chữ/icon có độ tương phản phù hợp; chưa đo WCAG toàn bộ website.

## SEO kỹ thuật
- Đồng nhất origin canonical với chuyển hướng www hiện có (domain nguyenkhanhduyit.site); canonical riêng theo route, không kế thừa canonical Home cho Blog.
- Metadata server/client, ngôn ngữ, hreflang bài viết chỉ dựa vào bản dịch có title/content, bản chưa dịch canonical về bản tiếng Việt. Global noindex có ưu tiên. Không để bài nháp/bài ẩn xuất hiện ở danh sách công khai/sitemap/feed; noindex cho URL không tồn tại. Kiểm tra trạng thái 404 trong logic middleware, 503 nếu KV đọc thất bại. Redirect 301 danh mục Blog cũ.
- Sitemap XML escape, canonical hợp lệ, loại bài không index, lastmod theo ngày thực tế nếu có (không tự tạo ngày mới); không đưa URL quản trị. Mở robots cho /api/data và /api/site-lock cần cho render; public API trả X-Robots-Tag noindex, vẫn giữ quyền Admin. Header noindex cho Admin.
- Public Blog: link phân trang href ?page=N để bot khám phá; canonical mỗi trang và invalid page không index. H2 cho title card.
- Structured data: giữ loại dữ liệu thực tế, JSON-LD escape ký tự nguy hiểm, tránh lặp schema server/client, không tự tạo dữ liệu license/hình ảnh giả. Không cam kết rich result.
- Chưa chuyển CSR sang SSR/SSG; initial HTML vẫn phụ thuộc JavaScript cho nội dung chính, dù metadata server và bootstrap bài viết có sẵn. Đây là điểm cần đánh giá tiếp với Google URL Inspection. Không chứng minh được index/ranking, Core Web Vitals, Lighthouse hay chất lượng nội dung/E-E-A-T qua kiểm tra source đơn thuần. Không có quyền Search Console.

## Kết quả kiểm thử
- Parse TypeScript JS/JSX/MJS/CJS: 141 file, 0 lỗi; PostCSS: 20 file, 0 lỗi. Không tương đương build.
- `node scripts/audit/admin-ui-seo-check.mjs`: 24/24 PASS (color validation, SEO pure logic, canonical, robots, hreflang, sitemap helpers, public posts, pagination, JSON-LD escaping).
- `node scripts/audit/nasani-pagination-check.mjs`: 10/10 PASS.
- Chromium fixture từ JSX/CSS thật và adminCore/adminBridge thật, với hook React mô phỏng và fetch lưu JSON giả lập: 4/4 PASS (Footer HEX → preview → save payload → đọc lại, Hero tương tự, HEX sai không lưu, reset). Không dùng Redis/Cloudinary thật. 7 screenshot desktop 1600x1000, dữ liệu minh họa. Không phải full React runtime; không xác nhận upload/delete/CRUD toàn bộ hoặc giao diện production.
- Build: BLOCKED. npm ci --offline thất bại ENOTCACHED cho vite-8.0.16. Chưa chạy npm build/Vercel E2E/Lighthouse. Không tuyên bố tất cả lỗi UI/UX đã được phát hiện.

## Cập nhật và kiểm tra
Sao lưu dự án và dữ liệu trước khi cập nhật. Patch dựa trên bản NASANI trước đó; nếu đã sửa local, so sánh diff trước khi ghi đè. Không ghi đè .env, không reset database. Node >=22.12; chạy npm ci, node scripts/audit/admin-ui-seo-check.mjs, node scripts/audit/nasani-pagination-check.mjs, npm run build, npm run dev. Sau khi chạy được trên staging, lưu màu Hero/Footer, reload Admin và public, kiểm tra URL /blog?page=2 (cần đủ bài), bài ẩn/nháp, 404, sitemap.xml, robots.txt và Search Console URL Inspection. Kiểm tra mobile, Media upload/gỡ, chọn nhiều, tất cả module. Chỉ deploy sau khi kiểm thử đạt.

## File thay đổi (29 file code/test)
- `api/data.js`
- `api/feed.js`
- `api/site-lock.js`
- `api/sitemap.js`
- `lib/brandColors.js`
- `lib/formatRobotsMeta.js`
- `lib/seoInjection.js`
- `lib/seoPolicy.js`
- `middleware.js`
- `public/robots.txt`
- `scripts/audit/admin-ui-seo-check.mjs`
- `src/admin/components/nasaniRecordList.js`
- `src/admin/services/adminCore.js`
- `src/admin/services/adminVip.js`
- `src/components/BrandThemeProvider.jsx`
- `src/components/admin/GradientFields.jsx`
- `src/components/home/BlogPreviewSection.jsx`
- `src/components/home/HeroSection.jsx`
- `src/hooks/useSeo.js`
- `src/pages/BlogPage.jsx`
- `src/pages/BlogPostPage.jsx`
- `src/pages/admin/AdminDashboardBody.jsx`
- `src/styles/admin-nasani.css`
- `src/styles/blog.css`
- `src/utils/blogPostSchema.js`
- `src/utils/localizeData.js`
- `src/utils/lockServerRobots.js`
- `src/utils/seoUtils.js`
- `vercel.json`

## Tài liệu Google
- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- https://developers.google.com/search/docs/appearance/ai-features
- https://developers.google.com/search/docs/crawling-indexing/http-network-errors
