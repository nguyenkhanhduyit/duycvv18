# HOME V12 – Giao diện & màu thương hiệu / Technical SEO

## Phạm vi
Bản V11 là nền. Giữ nguyên React, Vite, Vercel, Redis, Cloudinary, NASANI Admin, các sửa lỗi trước; không chỉnh dữ liệu production, không đổi dependencies hoặc biến môi trường.

## Màu sắc và migration
V11 có gradient Hero, homeTheme accentStart/End và footer.brandColor (các widget dùng chung). V12 gom chỉnh ở Admin → Trang chủ → Giao diện & màu thương hiệu. Footer chỉ có liên kết đến mục này, không có trường gradient trùng. Công tắc dạng switch, hỗ trợ bàn phím, trạng thái và mobile. 23 trường màu giữ nguyên, không tự bật khi đổi màu. Preview là bảng màu dự kiến, chỉ có hiệu lực public sau khi lưu. Lần lưu Trang chủ đầu tiên ưu tiên gradient home đang bật; nếu tắt ưu tiên gradient thương hiệu Footer cũ (hoặc Hero khi không có). Sau đó đồng bộ homeTheme (sharedGradient:true), hero.titleGradient và footer.brandColor để tương thích cũ. Không tự ghi KV khi deploy. Tắt tùy chỉnh trả nền/chữ/khung về mặc định, gradient chung vẫn áp dụng. Header/Footer và widget dùng chung có thể nhận màu nhấn mới ngoài trang chủ; nền và chữ trang Blog riêng, Admin không đổi. Reset khôi phục preset nền/chữ và gradient thương hiệu mặc định, tắt tùy chỉnh, cần nhấn Lưu. Nên sao lưu KV trước migration; nếu hai gradient cũ khác nhau, kiểm tra màu muốn giữ trước khi lưu. Không thay đổi nội dung bài, avatar, icon hoặc dữ liệu Cloudinary.

## SEO thực thi
- Khi VERCEL_ENV là production/preview và chưa có CMS hợp lệ, public HTML, API data, sitemap, RSS trả 503 thay vì đưa dữ liệu mẫu indexable. Admin có thể khởi tạo CMS. Lỗi tạm thời cần sửa sớm, không dùng 503 để đóng website dài ngày.
- Tự tạo redirect 301 khi đổi slug của bài đã xuất bản có ID ổn định và vẫn công khai. Tạo cho URL ngôn ngữ đã có nội dung; URL dịch bị bỏ chuyển về bản mặc định. Hợp nhất đích ở runtime khi đổi slug nhiều lần; nếu có redirect thủ công xung đột, từ chối lưu thay vì ghi đè. Trả danh sách redirect đã lưu cho Admin. Không tạo redirect tự động cho bài nháp/xóa/ẩn hay bài cũ thiếu ID. Kiểm tra trước khi sửa redirect đã sinh.
- Chuẩn hóa /blog?page=1 về /blog, giữ query khác; page trùng hoặc không hợp lệ trả 404. Đồng bộ slug canonical và hreflang giữa server và client.
- Preview: noindex ở header và meta; tránh client ghi đè, bỏ schema/hreflang và gắn noindex cho sitemap/feed trong preview.
- Bổ sung max-image-preview:large mặc định nếu chính sách robots không hạn chế, không ghi đè quy định rõ ràng đã lưu. Không bảo đảm Google hiện thumbnail.
- HTML khởi tạo phía server bổ sung số liệu có trong CMS và liên kết/footer/contact thật; giữ cơ chế server-generated HTML V11 (chưa phải React SSR/hydration đầy đủ). Không đưa dữ liệu giả hoặc riêng tư vào HTML, không dùng cloaking.
- Sửa thiếu import extractGoogleVerification trong api/data.js làm lưu trường Google Webmaster lỗi 500 khi có giá trị; kiểm thử trực tiếp handler.

## Kiểm thử
- JS/JSX/MJS/CJS: 173 file parse không lỗi (TypeScript parser); CSS: 22 file parse không lỗi (PostCSS); không phải build/runtime.
- home-v12-check.mjs: 18/18 (logic theme, redirects, SEO policy, server HTML).
- home-v12-api-check.mjs: 7/7 nhóm, chạy handler api/data.js, middleware, sitemap, feed thật với KV in-memory cô lập; kiểm tra session ký, dữ liệu lưu, đổi slug liên tiếp, redirect conflict, Google verification, canonical, preview, empty CMS.
- Chromium component HomeThemeFields với React 18 runtime thay thế, CSS/form logic thật: 9/9 kiểm tra (pointer, bàn phím, sửa gradient khi tắt, HEX, reset, 4 viewport 320/390/768/1440). Ảnh không phải Admin production đầy đủ.
- Regression: V11 SEO 18/18; V9 theme 13/13; V9 API local 6/6; V10 7/7 nhóm; V7 SEO 14/14; Technical SEO 24/24.
- BLOCKED: cài dependencies offline thiếu Vite 8.0.16 (ENOTCACHED); chưa chạy production build, React 19 E2E, Redis/Cloudinary Vercel production. Công cụ truy cập domain công khai không thành công; không có quyền GSC hoặc dữ liệu CrUX/thứ hạng. Không khẳng định index, ưu tiên crawl, rich result hoặc tăng hạng.

## Nghiệm thu trước triển khai
1. Sao lưu mã nguồn và dữ liệu KV. Ghi đè PATCH từ V11 hoặc dùng Full Source, giữ .env của dự án.
2. npm ci; node scripts/audit/home-v12-check.mjs; node scripts/audit/home-v12-api-check.mjs; npm run build; npm run dev:local.
3. Admin → Trang chủ → Giao diện & màu thương hiệu. Kiểm tra switch, nhập màu, xem trước, lưu, reload, mở homepage, bật/tắt, kiểm tra gradient chung và các trang Blog; kiểm tra Footer cross-link.
4. Vercel Preview, test HTML/redirect/schema/noindex; không dùng Preview để yêu cầu index. Trên production kiểm tra domain canonical đúng và robots không noindex ngoài ý muốn.
5. node scripts/audit/seo-live-check.mjs https://www.nguyenkhanhduyit.site 12
6. GSC Domain Property DNS TXT hoặc URL Prefix chính xác, submit /sitemap.xml, URL Inspection → Test Live URL → Request Indexing cho URL quan trọng. Kiểm tra Google-selected canonical, Pages report và Performance. Không gửi index lặp để ép crawl.
7. Đánh giá tiếp keyword mapping, landing page dịch vụ độc lập, dự án thực tế, internal links theo search intent, E-E-A-T, Lighthouse/CrUX. V12 không tạo landing page giả, không tự bịa thông tin thương hiệu. Chưa thực hiện full SSR.

Tài liệu Google: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics ; https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls ; https://developers.google.com/search/docs/crawling-indexing/301-redirects ; https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag ; https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl ; https://developers.google.com/search/docs/appearance/ai-features .

## Danh sách file cập nhật

```text
api/data.js
api/feed.js
api/sitemap.js
docs/home-v12/REPORT.md
index.html
lib/blogSlugRedirects.js
lib/formatRobotsMeta.js
lib/homeTheme.js
lib/publicReadiness.js
lib/seoInjection.js
lib/seoPolicy.js
lib/serverContent.js
middleware.js
scripts/audit/home-v12-api-check.mjs
scripts/audit/home-v12-check.mjs
scripts/audit/home-v9-theme-browser.py
scripts/dev/dev-stub-server.mjs
src/admin/services/adminBridge.js
src/admin/services/adminCore.js
src/admin/services/homeThemeForm.js
src/components/admin/HomeThemeFields.jsx
src/hooks/useSeo.js
src/pages/admin/AdminBlogEditorPage.jsx
src/pages/admin/AdminDashboardBody.jsx
src/styles/admin-nasani.css
src/utils/localizeData.js
src/utils/seoUtils.js
```
