# HOME V6 — Sửa tốc độ và kích hoạt Typing Animation

Nền: DUY_HOME_V5_SOURCE.zip. Không sửa Admin, API, SEO, dữ liệu, carousel hoặc cơ chế viewport V5. Không thêm dependencies.

## Nguyên nhân và thay đổi
- V5 nhập 65 ms/ký tự, xóa 42 ms/ký tự và giữ văn bản dài tối đa 10 giây. V6 nhập 34 ms/ký tự, xóa 17 ms/ký tự cho câu ngắn; câu dài tự thích nghi với ngân sách nhập khoảng 2.6 giây và xóa khoảng 1.1 giây. Tick tối thiểu 16 ms; đoạn rất dài có thể cập nhật nhiều grapheme cùng một frame để không tạo hàng trăm lần render/giây. Thời gian giữ 1.8–6 giây, nghỉ sau xóa 260 ms. Đây là thời gian lập lịch mục tiêu, không phải bảo đảm thời gian thực trên mọi thiết bị.
- V5 tạm dừng khi hover và hiện nguyên câu. V6 loại bỏ handler này; tiếp tục vòng lặp khi chuột ở trên chữ.
- V5 chưa bật typing cho mô tả Dịch Vụ và Đánh Giá. V6 bật cho cả năm mô tả section (nếu có nội dung), giữ typing Hero và nội dung từng đánh giá. Không áp dụng cho H1/H2, nút, mọi card dịch vụ/dự án hoặc blog; giữ nội dung chính đọc được và hạn chế chuyển động quá mức. Blog vẫn chỉ xuất hiện khi có bài nổi bật đã xuất bản.
- Bổ sung observer theo dõi marker data-viewport-away ở tổ tiên và đăng ký lại IO khi section/card được hiển thị. V5 chưa có bước này. IO vẫn tính clipping ngang của carousel; animation dừng ngoài màn hình, khi tab ẩn, tiếp tục khi quay lại. Giữ reduced-motion và fallback tĩnh khi không có IntersectionObserver.
- Tách HeroTyping khỏi HeroSection để cập nhật ký tự không gây render lại toàn bộ ảnh/khối thống kê Hero. Chuẩn hóa danh sách từ khóa rỗng trong Admin để dùng fallback ngôn ngữ.

## File ứng dụng (7)
- src/utils/typingCycle.js
- src/utils/typingVisibility.js (mới)
- src/hooks/useLoopTyping.js
- src/components/common/ViewportTyping.jsx
- src/components/home/HeroSection.jsx
- src/components/home/ServicesSection.jsx
- src/components/home/TestimonialsSection.jsx

## Kiểm thử
- 154 file JS/JSX/MJS/CJS và 21 CSS qua kiểm tra cú pháp.
- 13/13 test V6, 10/10 test V5 cập nhật, 12/12 test home experience (và 3 kiểm tra cache bổ sung), 24/24 test màu/SEO, 10/10 test phân trang.
- 8/8 kiểm tra Chromium độc lập: Hero, lặp khi hover Hero và feedback (chữ chưa gõ vẫn ẩn), tốc độ câu ngắn (599 ms ở lần chạy ghi log), cuộn dọc, carousel, re-arm observer khi bỏ marker, quay lại viewport. Dùng engine, observer và CSS thực tế trên DOM fixture với controller JavaScript, không phải React E2E.
- 14/14 kiểm tra viewport V5 trên Chromium fixture vẫn đạt.
- Build bị chặn vì không có vite (exit 127); chưa xác minh runtime React đầy đủ hay production. Không đo Core Web Vitals. Không khẳng định mọi trường hợp người dùng thấy lỗi đều đã được tái hiện.

## Cập nhật
Giải nén PATCH lên đúng thư mục dự án V5; giữ .env riêng. Chạy `node scripts/audit/home-v6-typing-check.mjs`, `npm ci`, `npm run build`, `npm run dev`. Kiểm tra Hero, mô tả Dịch Vụ/Ưu Điểm/Dự Án/Đánh Giá/Blog và các card đánh giá khi hover, cuộn, vuốt ngang. Nếu thiết bị bật giảm chuyển động, văn bản đầy đủ sẽ hiện tĩnh theo chủ đích.
