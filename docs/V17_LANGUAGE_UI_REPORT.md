# HOME V17 — Ngôn ngữ tự động và giao diện Admin

## Phạm vi
Bản nâng cấp từ V16, không thao tác trên Redis production. Giữ giao diện Luxury/NASANI, revision CMS, phiên đăng nhập và các bản vá V16. Không đổi dependency.

- Tiếng Việt là nguồn nhập duy nhất. Bỏ tab nhập ngoại ngữ tại các module và Blog Editor. Dữ liệu bản dịch cũ vẫn lưu trữ. Cấu hình cũ được chuẩn hóa sang Google khi đọc; server từ chối ghi chế độ thủ công.
- Module Ngôn ngữ riêng trong sidebar (Hệ thống), chỉ chọn/bỏ chọn các ngôn ngữ; tiếng Việt bắt buộc. Giữ danh sách đang bật, không tự bật tất cả 194 lựa chọn.
- 194 chỉ báo ngôn ngữ: 163 lựa chọn ánh xạ đến 94 ảnh PNG cờ đại diện nội bộ; 31 dùng biểu tượng trung tính vì không có quốc kỳ duy nhất phù hợp. Tài liệu giấy phép tài nguyên tại docs/FLAG-ASSET-LICENSE.txt.
- Bỏ banner trạng thái dịch và nhãn Translate with Google. Giữ badge nhận diện Google bắt buộc cạnh bản dịch thành công, thông tin miễn trừ trong mục mở rộng. Nếu ảnh badge không tải, dùng chữ thay thế. Không giả vờ dịch thành công nếu API lỗi; quay lại tiếng Việt.
- Công tắc màu trang chủ bố trí hàng riêng, mô tả bên trái và công tắc bên phải; tự xếp trên màn hình nhỏ. Giữ logic lưu và gradient dùng chung. Xóa khối nhắc màu thương hiệu dư thừa ở Footer Admin.

## Kiểm thử thực hiện
- 19/19 bộ kiểm thử Node có sẵn và mới (không gồm kiểm tra SEO live). full-qa: 797/797, V17: 200/200 (193 đích dịch mock và 7 kiểm tra chung), V16 HTTP local: 7/7. Không cộng số ca vì có thể chồng lặp.
- 192 file JS/JSX/MJS được phân tích cú pháp TypeScript, không có diagnostics cú pháp. Không phải kiểm tra build, type checking hoặc toàn bộ lint.
- Chromium fixture trích markup/CSS công tắc: click, phím Space, không tràn ngang tại 320, 390, 768, 1024, 1440 px. Hai ảnh chụp minh họa fixture, không phải toàn bộ React chạy thật.
- 94 ảnh PNG giải mã được bằng Pillow; kiểm tra ánh xạ 194 lựa chọn trong test.
- Các test cũ về manual mode, module và từ điển được cập nhật expected theo yêu cầu nghiệp vụ mới; không tuyên bố manual mode vẫn được hỗ trợ. Lần kiểm tra fixture đầu gặp vấn đề tải file URL và thẻ span tự đóng khi dựng HTML, đã sửa harness.

## Giới hạn / Release gate
- npm ci offline thiếu vite-8.0.16.tgz; build báo vite not found. Không hạ phiên bản để ép build. Chưa chạy toàn bộ React E2E, Google API thật hoặc Redis production. Không xác nhận chất lượng dịch từng ngôn ngữ, RTL toàn bộ UI hay badge Google tải được trên mạng thật.
- V16 chưa được phê duyệt production; V17 vẫn NOT PRODUCTION READY. Các rủi ro/checklist V16 chưa xác minh vẫn mở.
- Google Cloud yêu cầu ghi nhận nguồn dịch. Bỏ toàn bộ attribution không phải phương án được hỗ trợ. Tham khảo https://cloud.google.com/translate/attribution .
- Khi nâng cấp, các URL ngoại ngữ chuyển sang bản dịch tự động noindex, canonical tiếng Việt. URL ngoại ngữ từng được index có thể mất thứ hạng. Không xóa bản dịch cũ, nhưng cần quyết định chiến lược SEO ngoại ngữ trước khi deploy.

## Cập nhật
Sao lưu source và Redis bằng quy trình V16; dùng full source hoặc ghi đè patch trên đúng V16. Không ghi đè .env thật. GOOGLE_TRANSLATE_API_KEY phải hợp lệ ở server để dịch ngoại ngữ; GOOGLE_TRANSLATE_DAILY_LIMIT giữ cấu hình hiện có. Không cần biến mới. Chạy npm ci, node scripts/audit/home-v17-language-check.mjs, npm run build, npm run dev:local. Kiểm thử Google thật trên staging riêng trước khi deploy. Khi rollback dùng source V16 đồng bộ, không rollback dữ liệu production tùy tiện; dữ liệu bản dịch thủ công cũ được bảo toàn. Hướng dẫn V13/V14 là tài liệu lịch sử; mô hình manual không còn áp dụng V17.

## Danh sách thay đổi
122 file thay đổi/bổ sung trước khi thêm báo cáo; 0 file bị loại khỏi bộ source so với archive gốc.

- `.env.example`
- `docs/FLAG-ASSET-LICENSE.txt`
- `lib/googleTranslation.js`
- `lib/languageFlags.js`
- `lib/translationConfig.js`
- `scripts/audit/admin-v3-check.mjs`
- `scripts/audit/home-v11-seo-check.mjs`
- `scripts/audit/home-v13-translation-check.mjs`
- `scripts/audit/home-v14-language-check.mjs`
- `scripts/audit/home-v17-language-check.mjs`
- `src/admin/components/moduleCatalog.js`
- `src/admin/services/adminCore.js`
- `src/admin/services/translationForm.js`
- `src/components/admin/AdminHeader.jsx`
- `src/components/admin/AdminLocaleTabs.jsx`
- `src/components/admin/HomeThemeFields.jsx`
- `src/components/admin/SectionLocaleBar.jsx`
- `src/components/admin/TranslationSettings.jsx`
- `src/components/common/FlagIcon.jsx`
- `src/components/layout/SiteLocaleSwitcher.jsx`
- `src/components/layout/TranslationStatus.jsx`
- `src/hooks/useAdminLocale.js`
- `src/i18n/siteI18n.js`
- `src/pages/admin/AdminBlogEditorPage.jsx`
- `src/pages/admin/AdminDashboardBody.jsx`
- `src/styles/admin-nasani.css`
- `src/styles/translation.css`
- `src/utils/localeSync.js`
- 94 ảnh `public/img/flags/*.png`.
