# NGUYỄN KHÁNH DUY — BẢN NÂNG CẤP REACT (22/11/2026)

> Bản vá mã nguồn theo tài liệu MASTER PROMPT 2026 đính kèm. **Đây không phải bản được xác nhận hoàn thành 100%**: môi trường hiện tại không có native binding Linux của Rolldown cho Vite 8 và không có quyền xác minh Vercel KV, Cloudinary, Search Console hay website production.

## Đã sửa trong mã nguồn

1. 6 carousel mobile: dịch vụ, ưu điểm, dự án, đánh giá, blog ở trang chủ và `/blog`; hỗ trợ touch native, nút chấm, keyboard, reduced motion, giữ lưới desktop. Phân trang chỉ bị xóa ở section Dự Án Tiêu Biểu; phân trang `/blog` vẫn tồn tại để giới hạn tải dữ liệu.
2. Footer: bỏ 3 huy hiệu SSL, Google Partner, Top Rated; chỉnh canh giữa.
3. Đánh giá: hiệu ứng chữ lần lượt khi card ở viewport, không tự xoay carousel và không ẩn nội dung thật khỏi cây DOM.
4. Editor: Visual / HTML Source / Preview; xem trước HTML đã lọc; lọc XSS trước khi hiển thị bài viết và popup.
5. Admin: bỏ tiện ích menu không sử dụng, loại bỏ các khối điều hướng dashboard trùng lặp; giữ nguyên các chức năng nghiệp vụ khác.
6. Data API, Site Lock, Media Picker: lỗi lưu trên KV không còn được báo thành công; media library báo lỗi khi persist thất bại; chuẩn hóa mã lỗi 503.
7. Đăng nhập Admin: chuyển xác thực từ password/token trong JavaScript trình duyệt sang cookie phiên HMAC `HttpOnly; SameSite=Strict`; bổ sung `/api/admin-password` để đổi mật khẩu sử dụng scrypt, `/api/admin-logout` để thoát phiên, sửa `vercel.json`, kiểm soát origin trước POST, không trả mật khẩu ở `GET /api/data`.
8. Cloudinary: bỏ API credentials mặc định/hardcoded; yêu cầu cấu hình Environment Variables trên máy chủ; giữ signed upload ở API.
9. Performance: bỏ độ trễ loading giả và các animation ẩn card có khả năng khiến card không xuất hiện khi swipe; không áp đặt lazy load lên LCP.
10. SEO Technical: middleware trả HTTP 404 đối với route công khai không tồn tại khi có dữ liệu CMS; chuẩn hóa ngày/chọn tần suất sitemap.
11. Local dev stub: hỗ trợ session cookie thực tế cho đăng nhập, đăng xuất, lưu dữ liệu, đổi mật khẩu và site lock ở localhost, không sử dụng password cố định.

## Trước khi deploy — BẮT BUỘC

### A. Sao lưu
- Sao lưu dữ liệu Vercel KV/Upstash hiện tại, Cloudinary và bản build production trước khi thay đổi.
- Không xóa database, tài nguyên Cloudinary hoặc URL đang hoạt động.

### B. Tạo Environment Variables trong Vercel

Dùng file `.env.example` làm danh sách. **Không điền secrets vào source, Vite variables hay commit Git.**

| Biến | Mục đích | Trạng thái |
|---|---|---|
| `ADMIN_SESSION_SECRET` | Secret HMAC ngẫu nhiên **ít nhất 32 ký tự**, mới hoàn toàn | Bắt buộc |
| `ADMIN_DEFAULT_PASSWORD` | Mật khẩu ban đầu, đặt mật khẩu mạnh riêng | Bắt buộc nếu KV chưa có mật khẩu |
| `KV_REST_API_URL` | Endpoint KV/Upstash Redis | Bắt buộc cho CMS có dữ liệu |
| `KV_REST_API_TOKEN` | Token KV/Upstash Redis | Bắt buộc cho CMS có dữ liệu |
| `CLOUDINARY_CLOUD_NAME` | Cloud Name | Bắt buộc cho upload |
| `CLOUDINARY_API_KEY` | API Key | Bắt buộc cho upload |
| `CLOUDINARY_API_SECRET` | API Secret chỉ ở server | Bắt buộc cho upload |
| `CLOUDINARY_UPLOAD_PRESET` | Preset đã cấu hình | Theo cấu hình Cloudinary |
| `SITE_URL` | Canonical origin | Khuyến nghị |

**Quan trọng:** Mã nguồn cũ đã từng chứa mật khẩu/tokens và Cloudinary secret. Cần **đổi mật khẩu Admin, rotate/thu hồi credential Cloudinary và các token đã lộ** trước khi đưa bản mới lên production. Chỉ xóa khóa khỏi source không thu hồi được các khóa đã rò rỉ.

### C. Cài đặt và kiểm tra
```sh
npm ci
npm run build
npm run dev
```

Với API cục bộ (dùng `.env` an toàn, không commit):
```sh
npm run dev:api:stub
```
Local stub chỉ lắng nghe `127.0.0.1:3000`, không phải backend production. Với production, sử dụng Vercel Functions và KV/Upstash.

Kiểm tra audit tĩnh (yêu cầu `typescript` và `postcss` có thể resolve được trong Node; `postcss` thường là phụ thuộc của Vite):
```sh
npm run test:audit
```

### D. Kiểm tra nghiệm thu sau deploy
- Kiểm tra `/api/admin-login?session=1` khi chưa/đã đăng nhập, thử sai mật khẩu và đăng xuất.
- Test CRUD các module Admin trên staging; lưu rồi refresh và mở URL công khai.
- Upload ảnh/video Cloudinary trên staging, kiểm tra metadata persist và preview.
- Kiểm tra các carousel ở 320/360/375/390/414/768/1024/1440/1920px và Chrome/Safari/Firefox.
- Run Lighthouse mobile, Playwright E2E và Search Console (sitemap, indexability, rendered HTML).
- Kiểm tra cache, redirect, noindex, schema với URL thực tế.

## Chưa xác minh / không khẳng định đã hoàn thành
- Production build Vite (`@rolldown/binding-linux-x64-gnu` không có trong RAR, môi trường ngoại tuyến không cài được dependency phù hợp).
- E2E trình duyệt thật, swipe touch iOS/Android và responsive screenshots.
- Vercel KV/Cloudinary production, backup/restore, quyền tài khoản Search Console.
- Audit UI/UX từng input/button Admin thực tế; chưa đủ bằng chứng để kết luận 17/17 module PASS.
- Core Web Vitals, Lighthouse, khả năng crawl/index và thay đổi thứ hạng Google thực tế.
- Kiểm định an ninh độc lập, bảo đảm 100% an toàn XSS/CSRF, audit dependencies.

Xem `AUDIT_REPORT.md` để biết danh sách công việc, kết quả test và tồn tại. Xem `STRUCTURE.md` để biết cấu trúc thư mục và cách dọn các file tạm trên máy Windows.
