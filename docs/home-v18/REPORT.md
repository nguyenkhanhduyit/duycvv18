# HOME V18 — Google Dịch, giao diện tìm kiếm và SEO

## Phạm vi và kết luận
Nền: DUY_HOME_V17_SOURCE.zip (382 file). V18 là bản cập nhật ứng viên kiểm thử, **NOT PRODUCTION READY**. Không deploy hay ghi Redis/Cloudinary Production. Không thay dependencies, không thay nhận diện Luxury/NASANI, không xóa bản dịch lưu trữ cũ. Không xác nhận hoàn tất các hạng mục còn mở trong Master Audit V16.

## Tính năng
- Admin → Ngôn ngữ: Google Dịch có switch Bật/Tắt, lưu riêng khỏi danh sách 194 lựa chọn. Bản cũ thiếu `enabled` được đọc là bật. Tiếng Việt luôn bắt buộc. Không trở lại chế độ nhập tay. Tắt vẫn cho phép sửa danh sách, bật lại giữ nguyên. Trường `enabled` phải là boolean nếu được gửi; request cũ không có trường này không tự bật lại tính năng đã tắt.
- Website: menu ngôn ngữ chỉ hiện khi dữ liệu đã được xác minh, Google Dịch bật và có ngoại ngữ được phép. Khi tắt, API dịch từ chối HTTP 403 trước khi đọc cache hoặc gọi provider; cả 193 URL ngoại ngữ hợp lệ chuyển 302 về bản Việt (route client cũng xử lý), không sử dụng bản dịch cũ. Tải lại để nhận cấu hình mới trên thiết bị khác. Sự kiện đồng bộ lưu CMS chỉ hỗ trợ trong cùng trình duyệt; không phải realtime toàn cầu.
- Tìm kiếm: control dùng chung cho danh mục Admin và menu website; icon, nút xóa, focus, tên tiếng Việt không dấu/mã ngôn ngữ; bộ lọc Tất cả/Đã chọn, đếm kết quả, trạng thái trống, chọn kết quả mà không mất lựa chọn ngoài bộ lọc. Menu có tìm kiếm khi trên 5 lựa chọn. Thanh tìm kiếm Admin tổng thể được chỉnh chiều cao, căn nút đóng và giới hạn chiều rộng. Chưa nghiệm thu visual trên ứng dụng thật.
- Giữ ghi nhận Google theo điều khoản Cloud Translation; không khôi phục banner dài. Chưa gọi API thật.

## SEO / AEO / GEO
- `effectiveRobots` và `restrictToNoindex`: bảo toàn chỉ thị hạn chế như nofollow, nosnippet, noimageindex khi áp dụng robots của trang hoặc noindex cho Preview/bản dịch. Chính sách sitemap tiếng Việt giữ nguyên, URL ngoại ngữ dịch tự động không index.
- `api/sitemap.js`: kiểm tra URL ảnh hợp lệ và loại trùng.
- `lib/serverContent.js`: khai báo thời gian xuất bản và cập nhật nếu hợp lệ, khác nhau. Hai thay đổi này mới được kiểm tra cú pháp và hồi quy SEO chung; chưa có bài kiểm thử chuyên biệt riêng cho mọi biên dữ liệu ảnh/ngày.
- Giữ server-generated HTML, structured data, canonical, redirect 301, sitemap và xác minh Google đã có. Cache bản dịch được kiểm tra theo đường dẫn, nội dung nguồn, format và dữ liệu đích; cache hỏng/sai nội dung được tạo lại. Không tạo nội dung, schema, tác giả hoặc kết quả dự án giả.
- Google Search Central: https://developers.google.com/search/docs/appearance/ai-features ; https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag ; https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl . SEO kỹ thuật là nền tảng, không có bảo đảm index/ranking/AI citation. Chưa truy cập được domain, sitemap/robots công khai qua công cụ hiện tại; chưa có dữ liệu Search Console, đối thủ, Core Web Vitals. Chưa triển khai SSR hydration hoàn chỉnh hay landing page dịch vụ mới, không tự ý đổi chiến lược nội dung.

## Kiểm thử đã thực hiện
- 20/20 bộ Node.js chạy được đều exit 0 (xem final-regression.txt). Không phải toàn bộ tất cả loại kiểm thử.
- V18: 200/200 ca unit, contract và static. Gồm 193 ngoại ngữ từ chối truy cập provider/cache khi tắt. Test dữ liệu cache lỗi/sai nội dung, tìm kiếm và robots. Kiểm tra source không chứng minh UI thực tế.
- Tích hợp V13–V18: 18/18 ca API và middleware, sử dụng KV/Google mô phỏng; gồm chuyển hướng 193 URL, lưu/bật lại, bảo toàn archive, lưu cũ không bật lại, validation và robots.
- HTTP local V16–V18: 8/8 ca thực tế với backend local, không phải Redis thật.
- V16 deep QA: 797/797 trong môi trường test. V17: 200/200, điều chỉnh kỳ vọng kiểm thử công tắc theo yêu cầu thay đổi từ luôn bật sang cho phép tắt; không bỏ kiểm tra cũ không liên quan.
- Phân tích cú pháp JS/JSX/MJS/CJS và đường dẫn import tương đối: 196 file, không lỗi parse/import path. CSS: 23 file, không lỗi parse cấp stylesheet.
- Log cuối đính kèm. Các lượt kiểm thử trung gian thất bại được giữ trong evidence (không xem là kết quả cuối cùng).

## Blocker và Release gate
- npm ci offline thất bại ENOTCACHED vite-8.0.16.tgz, thử online không hoàn tất trong giới hạn thời gian, build `vite: not found`. Không hạ Vite/React. Chưa đo bundle, LCP/INP/CLS.
- Full React 19 E2E, thao tác từng item 19 module, responsive/cross-browser, WCAG, Redis CAS trên production/staging, Google Translate thật và Cloudinary thật chưa xác minh. Không kết luận Frontend/Backend hoàn chỉnh, không có ảnh production hoặc kết quả Lighthouse giả.
- Các rủi ro V16 chưa được nghiệm thu đầy đủ vẫn còn mở. Không phê duyệt phát hành nếu chưa build và kiểm tra staging.

## Cập nhật
Sao lưu mã nguồn và dữ liệu, sử dụng Full Source V18 hoặc giải nén patch đè lên V17. Giữ `.env` thật ngoài Git. Không cần đổi tên biến môi trường. `GOOGLE_TRANSLATE_API_KEY` vẫn bắt buộc khi bật dịch. Chạy `npm ci`, `node scripts/audit/home-v18-language-seo-check.mjs`, `node scripts/audit/home-v13-translation-check.mjs`, `node scripts/audit/v16-local-http-check.mjs`, `npm run build`, `npm run dev:local`. Không sử dụng database production để kiểm thử ghi. Kiểm tra bật/tắt, reload, 2 tab, menu tìm kiếm, dịch thực tế, sitemap và URL Inspection trên staging/production đúng phạm vi. Dùng `node scripts/audit/seo-live-check.mjs https://www.nguyenkhanhduyit.site 12` sau deploy. Bản V17 khi rollback không hiểu trạng thái tắt mới; cần xem xét trước khi rollback. Không ghi song song từ phiên bản cũ.

## Danh sách 32 file thay đổi hoặc thêm mới
- `api/data.js`
- `api/sitemap.js`
- `api/translate.js`
- `lib/formatRobotsMeta.js`
- `lib/googleTranslation.js`
- `lib/seoPolicy.js`
- `lib/serverContent.js`
- `lib/translationConfig.js`
- `middleware.js`
- `scripts/audit/home-v13-translation-check.mjs`
- `scripts/audit/home-v17-language-check.mjs`
- `scripts/audit/home-v18-language-seo-check.mjs`
- `scripts/audit/v16-local-http-check.mjs`
- `scripts/dev/dev-stub-server.mjs`
- `src/admin/services/adminCore.js`
- `src/admin/services/translationForm.js`
- `src/components/admin/TranslationSettings.jsx`
- `src/components/common/LanguageSearch.jsx`
- `src/components/layout/SiteLocaleSwitcher.jsx`
- `src/components/layout/TranslationStatus.jsx`
- `src/components/routing/LocaleRouting.jsx`
- `src/hooks/useLocalizedWebsiteData.js`
- `src/hooks/useSeo.js`
- `src/hooks/useWebsiteData.js`
- `src/pages/BlogPage.jsx`
- `src/pages/BlogPostPage.jsx`
- `src/pages/HomePage.jsx`
- `src/styles/admin-nasani.css`
- `src/styles/translation.css`
- `src/utils/dataService.js`
- `src/utils/localizeData.js`
- `src/utils/seoUtils.js`
