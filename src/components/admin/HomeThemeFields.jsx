import { HOME_THEME_GROUPS } from '../../../lib/homeTheme.js';

export default function HomeThemeFields() {
  return <div className="nas-gradient-panel home-theme-editor" id="home-theme-editor">
    <p className="nas-gradient-description">Một nơi quản lý bảng màu trang chủ và gradient thương hiệu. Nền, chữ và khung chỉ áp dụng trên trang chủ; gradient dùng chung cho tiêu đề Hero, biểu tượng thương hiệu, Hotline, nút trở về đầu trang và CTA Popup. Không đổi màu Admin hay nền và chữ Blog.</p>
    <div className="home-theme-switch-row">
      <div className="home-theme-switch-description"><strong id="home-theme-toggle-title">Bật giao diện màu tùy chỉnh</strong><p id="home-theme-toggle-hint">Tùy chỉnh nền, chữ và khung trang chủ. Gradient thương hiệu luôn dùng chung.</p></div>
      <label className="home-theme-switch" htmlFor="home-theme-enabled"><input type="checkbox" role="switch" id="home-theme-enabled" aria-labelledby="home-theme-toggle-title" aria-describedby="home-theme-toggle-hint"/><span className="home-theme-switch-track" aria-hidden="true"/><span className="home-theme-switch-label" aria-hidden="true"/></label>
    </div>
    <p className="appearance-migration-note">Lần lưu đầu tiên: ưu tiên gradient trang chủ nếu đang bật tùy chỉnh; nếu đang tắt, dùng gradient thương hiệu hiện tại. Hãy kiểm tra hai mã gradient trước khi lưu.</p>
    <div className="home-theme-editor-layout">
      <div className="home-theme-groups">
        {HOME_THEME_GROUPS.map(group=><fieldset key={group.label} className="home-theme-group">
          <legend>{group.label}</legend>
          <div className="home-theme-fields">
            {group.fields.map(([key,label,value])=><div className="nas-gradient-field" key={key}>
              <label htmlFor={`home-theme-${key}`}>{label}</label>
              <div className="nas-gradient-input"><input type="color" id={`home-theme-${key}`} defaultValue={value} aria-label={`Chọn ${label.toLowerCase()}`} /><input type="text" id={`home-theme-${key}-hex`} defaultValue={value.toUpperCase()} maxLength={7} spellCheck={false} aria-label={`HEX ${label}`} /></div>
            </div>)}
          </div>
        </fieldset>)}
      </div>
      <aside className="home-theme-preview-column">
        <strong>Xem trước bảng màu</strong>
        <div id="home-theme-preview" className="home-theme-preview" data-enabled="false">
          <div className="ht-preview-header">Logo · Trang chủ · Dịch vụ</div>
          <div className="ht-preview-hero"><span className="ht-preview-badge">MARKETING</span><h4>Tiêu đề trang chủ<br/><span>Gradient thương hiệu</span></h4><p>Mô tả và nội dung <b>typing</b></p><span className="ht-preview-button">Xem thêm</span></div>
          {HOME_THEME_GROUPS[0].fields.slice(2).map(([key,label])=><div className="ht-preview-section" data-surface={key} key={key}><strong>{label.replace('Nền ','')}</strong><div className="ht-preview-card"><span className="ht-preview-badge">●</span> <b>Khung nội dung</b><p>Mô tả nội dung {key==='testimonialsBackground'&&<span className="ht-preview-stars">★★★★★</span>}</p></div></div>)}
          <div className="ht-preview-footer">Footer · Thông tin liên hệ</div>
        </div>
        <small id="home-theme-status" role="status">Chưa bật tùy chỉnh.</small>
        <p id="home-theme-contrast" className="home-theme-contrast" role="status" />
      </aside>
    </div>
    <div className="nas-gradient-footer"><button type="button" className="nas-btn nas-neutral" id="home-theme-reset">Khôi phục mặc định</button><small>Nhấn Lưu ở mục Trang chủ để áp dụng. Tắt tùy chỉnh khôi phục nền, chữ và khung mặc định; gradient thương hiệu đã chọn vẫn được giữ.</small></div>
  </div>;
}
