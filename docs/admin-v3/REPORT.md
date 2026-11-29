# ADMIN V3 — Báo cáo triển khai 28/11/2026

## Cơ sở và phạm vi
- Mã nguồn: nguyenkhanhduyit2.rar; đối chiếu hai bản cập nhật Admin/login/typing đã gửi. Giữ nguyên React/Vite, Vercel KV/Redis, Cloudinary, route công khai và package.json/package-lock.json.
- Tham chiếu dự án nguyen_thi_hue_1939926_1793602523.zip: bố cục quản trị, toolbar lưu/thoát, CKEditor/CodeMirror/CKFinder trong CMS PHP/Blade. Không sao chép backend PHP hoặc thư viện cũ từ dự án mẫu.
- Đây là đợt tái thiết kế shell và các luồng ưu tiên, không phải tái viết hoặc nghiệm thu tất cả 17 module.

## Thay đổi thực tế
- Sidebar nhóm nghiệp vụ, SVG icon nội bộ ở shell, trạng thái active, breadcrumb, dashboard tổng quan từ dữ liệu quản trị đã xác minh (chưa xác minh thì hiển thị dấu gạch ngang).
- Design system CSS admin-v3: card, input, table, toolbar, button, responsive drawer, giao diện tối/sáng; không thay CSS website công khai ngoài hotfix đã có.
- Dashboard chặn tương tác khi chưa xác minh phiên và dữ liệu; lỗi có trạng thái và nút thử lại; menu đang chọn không làm sập nội dung.
- Blog: tìm theo tiêu đề, slug, keyword, mô tả ngắn (không phải full-text nội dung); lọc nháp/đã xuất bản, phân trang 10 mục; xử lý lỗi lưu trạng thái. Giữ các sửa lỗi lưu tại trang và API đọc riêng Admin/public.
- HTML editor: textarea thật, số dòng, chế độ HTML/Visual/Preview, preview desktop/tablet/mobile, toàn màn hình, chọn ảnh từ media; panel tô màu cú pháp riêng chỉ đọc bằng Prism MIT vendored, không phải tô màu ngay trong vùng nhập. Sanitizer giữ HTML/inline style hợp lệ theo allowlist; không cho style/script tùy ý hoặc iframe. Chưa hỗ trợ scoped CSS, autosave hoặc CodeMirror tương tác.
- Media: Grid/List, tìm không dấu, lọc loại, sắp xếp, phân trang, preview video, copy URL, hiển thị metadata nếu có; tạo DOM an toàn. Xóa chỉ gỡ khỏi danh sách quản trị, không xóa tài nguyên thật trên Cloudinary. Giới hạn upload phía client: 15 MB ảnh/100 MB video; backend/dịch vụ vẫn có thể có giới hạn thấp hơn. Chưa hoàn thiện quản lý thư mục, progress từng file hoặc kiểm tra toàn bộ tham chiếu.
- Giữ cơ chế auth/cookie, không reset Redis, không deploy. .env.example chỉ giữ tên biến; không đóng gói .env hoặc Git. Bỏ giá trị mật khẩu cố định trong audit script. Nếu khóa cũ từng lộ, cần xoay khóa.

## Kết quả kiểm tra thực hiện trong môi trường này
| Kiểm tra | Kết quả |
|---|---|
| Parse JavaScript/JSX/MJS/CJS bằng TypeScript parser | 136/136, PASS |
| Parse CSS bằng PostCSS | 19/19, PASS |
| Node test danh mục module và bộ lọc Blog | 8/8, PASS |
| Chromium kiểm tra trường HTML native, sanitizer và helper Media trên fixture | 14/14, PASS |
| Chromium kiểm tra không tràn ngang viewport của 3 fixture x 6 kích thước 320/390/768/1024/1440/1920 | 18/18, PASS |
| Build Vite / React runtime / E2E | BLOCKED: thiếu Vite/dependencies; npm registry không truy cập được trong môi trường kiểm thử |
| Audit tích hợp sẵn | BLOCKED: thiếu @vercel/kv |
| CRUD của 17 module, Redis/Cloudinary/Vercel production, accessibility, performance | NOT TESTED |

Ảnh preview là fixture dựng từ markup/CSS mới và dữ liệu minh họa; không phải ứng dụng React đang chạy hoặc production. Các bài test Chromium dùng helper trích từ source và dữ liệu giả lập; không chứng minh dữ liệu đã lưu thật. Không tự tuyên bố đạt 100%.

## Cài đặt an toàn
1. Backup hoặc commit code hiện tại. Tạo nhánh admin-v3. Giữ .env thật và cấu hình Vercel hiện có. Không sao chép giá trị từ .env.example vào production.
2. Dùng gói PATCH để ghi đè/ thêm đúng đường dẫn tương ứng (so sánh diff nếu đã tự sửa sau khi gửi RAR); hoặc giải nén gói SOURCE vào thư mục mới để so sánh. Không xóa .git hoặc node_modules của bản đang làm việc.
3. Dùng Node.js phù hợp Vite 8 (ví dụ 22.12+), npm ci, node scripts/audit/admin-v3-check.mjs, npm run build. Nếu lỗi npm, không deploy cho đến khi khắc phục.
4. Chạy trên staging có Redis/Cloudinary kiểm thử riêng; đăng nhập, mở đủ 17 module, tạo/sửa/lưu/xóa bản ghi thử, reload và đối chiếu website. Thử HTML/preview, đổi ngôn ngữ, upload và chọn media, hết phiên, lỗi mạng, thao tác đồng thời. Không dùng dữ liệu production để thử thao tác xóa.
5. Sau khi build và E2E thật đạt, commit rồi deploy qua nhánh phù hợp.

## Còn tồn tại
- Hệ thống lưu JSON tổng thể chưa có transaction/versioning chống mất cập nhật; việc lưu trang chủ giữ cache để bảo toàn nội dung chuyển ngôn ngữ, nên vẫn có rủi ro dữ liệu cũ khi nhiều người chỉnh đồng thời.
- Một số DOM imperative và CSS legacy vẫn được giữ để bảo toàn logic; chưa chuyển tất cả sang React component riêng; chưa có audit hoàn chỉnh từng input/nút/switch của 17 module.
- Chưa có CSS scoped bài viết, CodeMirror tích hợp, autosave, quản lý thư mục/progress upload, bảo vệ xóa theo tham chiếu và validation server theo từng bản ghi.
- Chưa đo Lighthouse, chưa xác minh SEO, chưa test production.

## Danh sách file thay đổi hoặc thêm mới so với RAR đã gửi
- `.env.example`
- `api/data.js`
- `docs/admin-v3/browser-results.json`
- `docs/admin-v3/syntax-results.json`
- `docs/admin-v3/unit-results.txt`
- `docs/history/HUONG_DAN_HOTFIX.txt`
- `docs/history/HUONG_DAN_VA_BAO_CAO.txt`
- `scripts/audit-check.mjs`
- `scripts/audit/admin-v3-check.mjs`
- `scripts/dev/dev-stub-server.mjs`
- `src/admin/components/moduleCatalog.js`
- `src/admin/services/adminBridge.js`
- `src/admin/services/adminCore.js`
- `src/admin/services/adminVip.js`
- `src/admin/services/mediaPicker.js`
- `src/admin/vendor/prism/LICENSE.txt`
- `src/admin/vendor/prism/prism-html.js`
- `src/components/admin/AdminHeader.jsx`
- `src/components/admin/AdminIcon.jsx`
- `src/components/admin/AdminOverview.jsx`
- `src/components/admin/AdminSidebar.jsx`
- `src/components/admin/RichTextEditor.jsx`
- `src/pages/admin/AdminBlogEditorPage.jsx`
- `src/pages/admin/AdminDashboardBody.jsx`
- `src/pages/admin/AdminDashboardPage.jsx`
- `src/styles/admin-blog-editor.css`
- `src/styles/admin-v3.css`
- `src/utils/sanitizeHtml.js`
- `docs/admin-v3/REPORT.md`
