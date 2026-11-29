# HOME V8 — Phân trang Dự Án Tiêu Biểu

Nền: DUY_HOME_V7_SOURCE.zip. Không sửa backend, Admin, Redis, Cloudinary, SEO infrastructure, typing hoặc animation feedback.

## Root cause
PortfolioSection.jsx map toàn bộ filteredItems. Desktop sử dụng grid 3 cột (tablet 2 cột), do đó số hàng tăng theo tổng dự án. Mobile sử dụng horizontal scroll snap.

## Thay đổi
- Desktop >1024px: 3 dự án/trang; tablet 769–1024px: 2 dự án/trang. Một hàng trên mỗi kích thước.
- Mobile <=768px: giữ carousel vuốt ngang, nút trước/sau, số mục và thanh tiến độ; không tạo phân trang dọc thứ hai.
- Lọc danh mục trước khi phân trang; đổi danh mục về trang 1. Clamp trang hiện tại khi số lượng giảm, reset về trang 1 khi đổi breakpoint. Nút trang đầu/cuối, trước/sau, số trang giới hạn và dấu ba chấm; thông tin khoảng bản ghi và tổng số. Tự ẩn phân trang khi chỉ có một trang. Không reload website.
- Desktop/tablet chỉ mount các card thuộc trang hiện tại. Mobile giữ các dự án trong DOM cho carousel. Dữ liệu toàn bộ vẫn được bảo toàn; các trang dự án không được cấp URL độc lập trong bản này. Không thay đổi SEO metadata hay sitemap.
- Giữ nguyên native lazy loading ảnh và cơ chế quan sát viewport hiện có.

## File cập nhật
- src/components/home/PortfolioSection.jsx
- src/utils/pagination.js
- src/styles/home-experience.css
- scripts/audit/home-v8-portfolio-check.mjs
- scripts/audit/home-v8-portfolio-browser.py
- docs/home-v8/REPORT.md

## Bằng chứng
- Logic pagination: 14/14 PASS (bao gồm 25 item, lọc, trang cuối, danh sách rỗng, giảm số bản ghi, ranh giới breakpoint).
- Chromium CSS fixture từ helper thật: 8/8 viewport PASS (320, 390, 768, 769, 1024, 1025, 1440, 1920). Một hàng, không tràn ngang toàn trang; mobile track cuộn ngang. Không phải React E2E.
- TypeScript parser kiểm tra cú pháp hai file JS/JSX đã sửa: PASS.
- Regression V7 SEO 14/14, V6 typing 13/13, NASANI pagination 10/10: PASS.
- Build/React E2E: BLOCKED, npm ci --offline thiếu cache Vite 8.0.16. Chưa xác nhận production.

## Cách áp dụng
Sao lưu dự án. Giải nén patch vào thư mục gốc V7 và ghi đè đúng các file được liệt kê. Nếu có chỉnh sửa riêng, so sánh trước khi ghi đè. Không ghi đè .env.

```powershell
node scripts/audit/home-v8-portfolio-check.mjs
npm run build
npm run dev:local
```

Kiểm tra trên máy thật: đổi danh mục, trang đầu/giữa/cuối, đổi kích thước, quay lại mobile, vuốt đến dự án cuối. Trên desktop, khi sang trang khác, chỉ card thuộc trang đó được tạo; các dự án vẫn nằm trong dữ liệu gốc và được quản trị như trước.
