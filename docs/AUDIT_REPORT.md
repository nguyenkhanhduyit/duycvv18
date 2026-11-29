# BÁO CÁO KIỂM TRA & NÂNG CẤP — NGUYỄN KHÁNH DUY

**Ngày:** 22/11/2026  
**Nguồn yêu cầu:** File TXT do chủ dự án cung cấp, *MASTER PROMPT 2026 — Deep Research, Full Code Audit, Bug Fix & System Upgrade*.  
**Nguồn mã:** `nguyenkhanhduyit.rar`.  
**Kết luận:** **ĐÃ CHỈNH SỬA MÃ NGUỒN; CHƯA NGHIỆM THU PRODUCTION — KHÔNG TUYÊN BỐ 100%.**

## A. Tổng quan kiến trúc và phạm vi

- React 19, React Router 7, Vite 8; JavaScript/JSX; quản trị tích hợp, Serverless Functions Vercel, Vercel KV/Upstash, Cloudinary.
- Routing: 4 mẫu URL công khai chính (`/`, `/blog`, `/blog/category/:categorySlug`, `/blog/:slug`) có bản địa hóa với tiền tố `en`, `zh`, `ja`, `ko`; 3 route quản trị (`/admin`, `/admin/dashboard`, `/admin/dashboard/blog/:id`); NotFound fallback; một số endpoint API.
- Phạm vi kiểm tra cú pháp: **129/129 JS/JSX/MJS/CJS** và **18/18 CSS** thuộc mã nguồn và script hiện có.
- Đã đọc và truy vết mã những luồng chính: Website sections, API data, auth, site lock, Cloudinary sign, media picker, rich editor, middleware SEO, sitemap, footer, routes.
- **Không có dữ liệu đủ để khẳng định đã xác minh toàn bộ mỗi input/button hoặc mọi luồng CRUD.**

## B. Ma trận thay đổi chính

| ID | Phân hệ | Sửa đổi | Trạng thái mã | Mức xác minh |
|---|---|---|---|---|
| UI-01 | Dịch Vụ | Carousel mobile + pagination dots | ĐÃ SỬA | Static PASS; E2E chưa test |
| UI-02 | Tại Sao Chọn | Carousel mobile + pagination dots | ĐÃ SỬA | Static PASS; E2E chưa test |
| UI-03 | Dự Án | Carousel mobile; bỏ phân trang section public, giữ filter và dữ liệu | ĐÃ SỬA | Static PASS; E2E chưa test |
| UI-04 | Đánh Giá | Carousel mobile; typing viewport/reduced-motion | ĐÃ SỬA | Static PASS; E2E chưa test |
| UI-05 | Blog Preview | Carousel mobile ở trang chủ | ĐÃ SỬA | Static PASS; E2E chưa test |
| UI-06 | `/blog` | Carousel mobile giữ phân trang danh sách | ĐÃ SỬA | Static PASS; crawl/browser chưa test |
| UI-07 | Footer | Bỏ SSL/Google Partner/Top Rated, căn giữa | ĐÃ SỬA | Static PASS |
| ADM-01 | Admin | Bỏ 3 tiện ích không dùng và quick-nav trùng lặp | ĐÃ SỬA | Static PASS; browser chưa test |
| ADM-02 | Blog Editor | Visual/HTML Source/Preview; sanitizer | ĐÃ SỬA | Parse PASS; browser & XSS suite chưa test |
| DATA-01 | KV | API không báo thành công sai khi KV lỗi | ĐÃ SỬA | Static PASS; KV thực chưa test |
| DATA-02 | Media | Nếu lưu metadata không thành công phải báo lỗi | ĐÃ SỬA | Static PASS; Cloudinary thật chưa test |
| SEC-01 | Admin Auth | Signed HttpOnly cookies, không công khai password/hash | ĐÃ SỬA | Logic & local API PASS; production chưa test |
| SEC-02 | Password | Đổi mật khẩu sang hash scrypt, logout xóa cookie | ĐÃ SỬA | Logic & local API PASS |
| SEC-03 | Cloudinary | Bỏ hardcoded API secret/key | ĐÃ SỬA | Static PASS; signed upload chưa test |
| PERF-01 | Loading | Bỏ loading delay giả, bỏ hide-on-scroll card | ĐÃ SỬA | Static PASS; Lighthouse chưa đo |
| SEO-01 | HTTP status | Trả 404 cho public route không tồn tại nếu CMS data khả dụng | ĐÃ SỬA | Parse PASS; live middleware chưa test |
| SEO-02 | Sitemap | Sanitize `lastmod` date/`changefreq` | ĐÃ SỬA | Parse PASS; live sitemap chưa test |

**Các file chính:**
`src/components/common/MobileCarousel.jsx`, `src/styles/mobile-carousel.css`, 5 component home, `src/pages/BlogPage.jsx`, `src/components/layout/Footer.jsx`, `src/components/admin/RichTextEditor.jsx`, `src/utils/sanitizeHtml.js`, `src/admin/services/adminCore.js`, `src/admin/services/mediaPicker.js`, `api/data.js`, `api/admin-login.js`, `api/admin-logout.js`, `api/admin-password.js`, `api/site-lock.js`, `api/cloudinary-sign.js`, `lib/adminAuth.js`, `lib/adminCredentials.js`, `lib/apiSecurity.js`, `middleware.js`, `vercel.json`, `.env.example`.

## C. Admin Function Coverage

**Đã xác định 17 nhóm quản trị trong yêu cầu, nhưng chưa test đầy đủ UI/E2E từng thành phần.** Không đánh dấu PASS tổng thể cho module nào chỉ dựa trên code changes.

| Module | Kiểm kê code / phạm vi | E2E thực tế |
|---|---|---|
| Trang Chủ | Có trong Admin | NOT TESTED |
| Dịch Vụ | Có, liên kết CMS/public | NOT TESTED |
| Ưu Điểm | Có, liên kết CMS/public | NOT TESTED |
| Dự Án | Có, liên kết CMS/public | NOT TESTED |
| Đánh Giá | Có, liên kết CMS/public | NOT TESTED |
| Quản Lý Blog | Editor đã nâng cấp | NOT TESTED |
| Danh Mục Blog | Có | NOT TESTED |
| Footer | Public badge đã sửa | NOT TESTED |
| Khoá Trang Chủ | API lưu lỗi 503 | NOT TESTED |
| SEO Onpage | Có | NOT TESTED |
| SEO Cấu Hình Chung | Có | NOT TESTED |
| Điều Hướng Link | Có | NOT TESTED |
| Hotline | Có | NOT TESTED |
| Thanh MXH | Có | NOT TESTED |
| Popup | HTML output có sanitizer | NOT TESTED |
| Thư Viện Media | Đã sửa false-save | NOT TESTED |
| Cấu Hình | Đăng nhập/đổi mật khẩu mới | NOT TESTED |

## D. UI/UX và Responsive

Mobile carousel sử dụng CSS scroll-snap/native pointer swipe, pagination dots và phím mũi tên. Đã ngăn animation cũ đặt `opacity:0` khiến card không hiện trên viewport khi chưa vuốt. Desktop tiếp tục sử dụng layout đang có. **Chưa có ảnh chụp thực nghiệm viewport; chưa đạt điều kiện nghiệm thu đa thiết bị.**

## E. Performance

- Đã bỏ delay loading giả và một phần hiệu ứng card nặng; tối ưu theo hướng ưu tiên nội dung nhìn thấy.
- **LCP, INP, CLS, Lighthouse, kích thước bundle trước/sau:** **NOT MEASURED**. Không công bố điểm đo giả.
- **Build production:** **BLOCKED** vì RAR chỉ đóng gói Rolldown binding cho Windows, môi trường Linux hiện tại thiếu `@rolldown/binding-linux-x64-gnu` và không thể tải package bổ sung từ registry. Cần `npm ci` ở môi trường có kết nối Internet và nền tảng mục tiêu.

## F. SEO / AEO / GEO

- Có middleware server-side sinh metadata/JSON-LD, hreflang và sitemap trên kiến trúc gốc. Đã bổ sung xử lý trạng thái 404 route không tồn tại và validate dữ liệu sitemap.
- Carousel blog giữ liên kết thật và pagination; không cố tình khóa bài viết sau thao tác swipe.
- **Chưa xác minh qua Google Search Console, Rich Results Test, Googlebot rendering, site production, crawl/index hoặc kết quả AI search.** Chưa chứng minh đạt thứ hạng từ khóa hay đủ chuẩn mọi tiêu chí SEO/AEO/GEO.
- Cần rà soát thêm canonical, JSON-LD từng URL, trang 404 thực tế, hiệu suất serverless middleware và chính sách index/noindex.

## G. Kết quả kiểm thử có bằng chứng

| Kiểm thử | Kết quả | Bằng chứng |
|---|---|---|
| Parse JavaScript/JSX/MJS/CJS | PASS 129/129 | `npm run test:audit` |
| Parse CSS | PASS 18/18 | `npm run test:audit` |
| Xác nhận carousel ở 6 khu vực | PASS static | `npm run test:audit` |
| Cấu hình 6 route API bắt buộc | PASS static | `npm run test:audit` |
| HMAC cookie ký/verify/tamper/logout | PASS logic | `npm run test:audit` |
| Hash scrypt: đúng/sai mật khẩu | PASS logic | `npm run test:audit` |
| Local API GET public không lộ credentials | PASS localhost | Manual HTTP smoke test |
| Local API POST chưa có phiên | 401 (PASS) | Manual HTTP smoke test |
| Local login sai mật khẩu | 401 (PASS) | Manual HTTP smoke test |
| Local login đúng mật khẩu, phiên GET | 200 (PASS) | Manual HTTP smoke test |
| Local API POST có phiên | 200 (PASS) | Manual HTTP smoke test |
| Local logout | 200 (PASS) | Manual HTTP smoke test |
| Vite production build | BLOCKED | Rolldown Linux native binary không có |
| E2E Playwright, browser thật | NOT TESTED | Không có browser/build hoàn chỉnh |
| KV/Cloudinary production | NOT TESTED | Không có credentials và staging |
| Lighthouse & Core Web Vitals | NOT TESTED | Chưa có lab/field measurement |
| Security pentest đầy đủ | NOT TESTED | Chưa có bộ kiểm thử độc lập |

**Lưu ý:** smoke test API chạy với dev stub local, không thay thế integration test serverless Vercel/KV thật.

## H. Remaining Issues và mức độ ưu tiên

| Ưu tiên | Vấn đề / ảnh hưởng | Điều kiện xử lý |
|---|---|---|
| P0 | Credential cũ từng nằm trong source; phải rotate mật khẩu/Cloudinary secrets/tokens | Quyền quản trị Vercel/Cloudinary, audit secret history |
| P0 | Cần cấu hình `ADMIN_SESSION_SECRET` mới, KV và Cloudinary env | Vercel Project Settings |
| P0 | Build và triển khai staging chưa kiểm tra | `npm ci` có registry, test deploy staging |
| P1 | Chưa kiểm thử CRUD toàn bộ 17 module; có thể còn bug ngoài phạm vi đã sửa | Browser + tài khoản staging + database backup |
| P1 | Chưa kiểm thử HTML Editor visual-source, XSS fuzzing/cross-browser | Browser tests, security suite |
| P1 | Chưa test upload ảnh/video thật và đồng bộ media Cloudinary | Cloudinary staging và credentials đúng |
| P1 | Mobile touch/overflow/desktop regression chưa chứng minh qua screenshot | Playwright/thiết bị iPhone Android |
| P1 | Chưa đo Core Web Vitals và Lighthouse | Website deploy + PageSpeed/CrUX |
| P1 | Chưa xác minh Google Crawl, Sitemap, 404, Canonical, rich results | Live URL + GSC + Google Rich Results Test |
| P2 | Chưa tối ưu hóa toàn diện UI/UX tất cả trang Admin | Inventory từng button/input + visual review |

**Tiêu chí DONE:** chỉ đánh dấu khi mã nguồn được sửa, chạy test tương ứng, lưu/đọc bền vững, có ảnh hưởng đúng trên website công khai và không gây regression.

## Tài liệu kỹ thuật nên dùng khi tiếp tục nghiệm thu

- React documentation: https://react.dev/
- Google JavaScript SEO: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- Google Search Essentials: https://developers.google.com/search/docs/essentials
- Web.dev Core Web Vitals: https://web.dev/articles/vitals
- CSS Scroll Snap: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll_snap
- Playwright: https://playwright.dev/
- Cloudinary upload API: https://cloudinary.com/documentation/image_upload_api_reference

**Trạng thái chung:** SOURCE PATCHED + STATIC/LOCAL TESTS PASS; PRODUCTION ACCEPTANCE BLOCKED / NOT TESTED.
