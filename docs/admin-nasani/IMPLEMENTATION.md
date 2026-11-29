# ADMIN REACT — ĐỒNG BỘ THEO MẪU NASANI

## Phạm vi và nguồn tham chiếu
Base React: DUY_ADMIN_V3_SOURCE_2026-11-28.zip. Mẫu thiết kế: nguyen_thi_hue_1939926_1793602523.zip. Đã mở và đọc trực tiếp các file liên quan sau trong mẫu:

- `src/Views/admin/layout.blade.php`, `layout/menu.blade.php`, `layout/navbar.blade.php`, `layout/css.blade.php`, `layout/head.blade.php`, `layout/footer.blade.php`, `index/index.blade.php` (các đường dẫn tương đối dưới `src/Views/admin/`).
- `component/buttonMan.blade.php`, `buttonAdd.blade.php`, `buttonAction.blade.php`, `inputSearch.blade.php`, `content.blade.php`, `component/cksource/index.blade.php` (cùng cây Views admin).
- `news/man/man.blade.php`, `news/man/add.blade.php`, `news/list/man.blade.php`, `pagination/bootstrap-5.blade.php`.
- `src/Controllers/Admin/NewsController.php`.
- `assets/admin/js/config.js`, `assets/admin/css/main.css`, `assets/admin/vendor/css/rtl/core.css`, `assets/admin/vendor/css/rtl/theme-default.css`, `assets/admin/ckeditor/config.js`.

Không chuyển backend sang PHP; không thay đổi public website, API, Redis, Cloudinary hoặc cấu hình deploy so với base V3. Không truy cập hay sửa dữ liệu production. Không chép logo NASANI hoặc nội dung khách hàng trong dự án mẫu.

## Đối chiếu và thay đổi
| Hạng mục | Mẫu NASANI | Bản React này | Giới hạn |
|---|---|---|---|
| Khung | Sidebar dọc 260px, navbar rời, khoảng cách 24px, nền #f8f7fa | CSS riêng admin-nasani, sidebar sáng, navbar rời, bỏ hero V3 | Chưa đo pixel từ hai ứng dụng chạy thật |
| Màu | color-4 mặc định, #e01617, #10cd5b, #12af51, #f3f3f3, #d12727 | Áp dụng palette mẫu | Font có fallback; giữ nhận diện riêng dự án |
| Danh sách Blog | Toolbar, checkbox, STT, tiêu đề, danh mục, ảnh, trạng thái, hành động | Danh sách lên trước cài đặt, bổ sung các cột và chọn/xóa nhiều, tìm kiếm/lọc, lưới/bảng | Giữ các trường SEO riêng; STT là số thứ tự, không phải input sắp xếp; chưa sao chép bộ lọc ngày và toolbar thứ hai |
| Phân trang | 10/20/50/100/200, tổng và khoảng bản ghi, đầu/trước/số/sau/cuối | Bộ dùng chung cho Blog, danh mục, Media, dịch vụ, ưu điểm, dự án, đánh giá; clamp trang khi dữ liệu giảm | Select native; bộ lọc Blog được lưu trong sessionStorage; chưa chạy toàn app |
| Form Blog | Thanh nút Lưu, Lưu tại trang, Làm lại, Thoát; 8/4 cột | Toolbar và cột theo mẫu; giữ các handler lưu hiện có | Chưa kiểm thử luồng lưu qua Redis thực tế |
| Editor | CKEditor mặc định Visual, Nguồn HTML, CodeMirror, chiều cao 510px | Visual mặc định, nút Nguồn HTML rõ ràng, vùng source sáng, giữ HTML và sanitizer | Không cài CKEditor/CodeMirror; chưa hỗ trợ mọi plugin mẫu, chưa E2E React |
| Media | CKFinder | Giữ Cloudinary, lưới/danh sách và phân trang theo mẫu | Chưa tái tạo toàn bộ UI CKFinder, folder tree/upload progress chưa hoàn thiện |
| Dịch vụ/ưu điểm/dự án/đánh giá | Danh sách và form | Bảng tìm kiếm/phân trang và thao tác nối với handler hiện có; chặn xóa dữ liệu stale | Form vẫn nằm dưới danh sách; thêm mới dùng cơ chế lưu placeholder của base; thêm/xóa cấu trúc giới hạn tiếng Việt để tránh sai danh sách đa ngôn ngữ; chưa refactor ID/đồng bộ locale hoàn toàn |
| Dashboard | Có khối đơn hàng tùy nghiệp vụ | Bỏ hero tự thiết kế; chỉ dùng số liệu có thật trong React | Không tạo module đơn hàng giả để sao chép màn hình |

## Kiểm thử
- Cú pháp: 137 file JS/JSX/MJS/CJS trong src/api/lib/scripts, 20 file CSS: PASS (parse tĩnh).
- `node scripts/audit/nasani-pagination-check.mjs`: 10/10 PASS.
- `node scripts/audit/admin-v3-check.mjs`: 8/8 PASS.
- `python scripts/audit/nasani-browser-check.py`: 15/15 PASS, Chromium Linux, component bảng và phân trang độc lập với dữ liệu kiểm thử/callback mô phỏng, không phải toàn bộ app React. Kiểm tra viewport 320, 390, 768, 1440.
- `npm ci`: bị chặn do không lấy được dependencies trong môi trường này. `npm run build`: BLOCKED (exit 127, vite not found).
- Chưa chạy PHP NASANI, chưa có ảnh đối chiếu hai app thực, chưa chạy React E2E, CRUD 17 module, Redis, Cloudinary hoặc Vercel production. Không xác nhận pixel-perfect hay hoàn thành toàn diện.
- Log kiểm thử được lưu cùng báo cáo. Không dùng ảnh fixture làm bằng chứng ứng dụng production.

## Cài đặt
Nếu đang dùng đúng Admin V3 đã bàn giao, sao lưu/commit rồi ghi đè patch theo đường dẫn. Nếu dùng bản cũ, dùng full source. Không ghi đè .env thật, không reset KV. Nếu có chỉnh code riêng sau V3 cần merge thay vì ghi đè mù.

Node.js 22.12+ (theo yêu cầu Vite của base):

```sh
npm ci
node scripts/audit/nasani-pagination-check.mjs
node scripts/audit/admin-v3-check.mjs
npm run build
npm run dev
```

Trước production, xác minh đăng nhập, tìm kiếm/lọc, đổi số bản ghi, xóa bản ghi cuối trang, giữ bộ lọc, lưu tại trang, lưu và thoát, nhập HTML và reload, upload/chọn media, hiển thị website public. Dùng môi trường staging và dữ liệu thử nghiệm cho thao tác ghi/xóa.

## Danh sách file thay đổi/bổ sung

- `docs/admin-nasani/BROWSER_TEST.txt`
- `docs/admin-nasani/BUILD_TEST.txt`
- `docs/admin-nasani/IMPLEMENTATION.md`
- `docs/admin-nasani/MODULE_TEST.txt`
- `docs/admin-nasani/PAGINATION_TEST.txt`
- `scripts/audit/nasani-browser-check.py`
- `scripts/audit/nasani-pagination-check.mjs`
- `src/admin/components/moduleCatalog.js`
- `src/admin/components/nasaniPagination.js`
- `src/admin/components/nasaniRecordList.js`
- `src/admin/services/adminCore.js`
- `src/admin/services/adminVip.js`
- `src/components/admin/AdminHeader.jsx`
- `src/components/admin/AdminIcon.jsx`
- `src/components/admin/AdminOverview.jsx`
- `src/components/admin/AdminSidebar.jsx`
- `src/components/admin/RichTextEditor.jsx`
- `src/pages/admin/AdminBlogEditorPage.jsx`
- `src/pages/admin/AdminDashboardBody.jsx`
- `src/pages/admin/AdminDashboardPage.jsx`
- `src/styles/admin-nasani.css`
