export default function LoadingScreen({ loading = false }) {
  // Giao diện chờ chỉ hiển thị khi dữ liệu thật sự đang tải.
  if (!loading) return null;
  return (
    <div id="loading-screen" className="loading-screen" role="status" aria-live="polite" aria-label="Đang tải nội dung">
      <div className="loader" aria-hidden="true" />
    </div>
  );
}
