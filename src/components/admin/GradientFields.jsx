import {DEFAULT_BRAND_COLORS} from '../../../lib/brandColors.js';
export default function GradientFields({prefix,description,example}) {
  return <div className="nas-gradient-panel" data-gradient-prefix={prefix}>
    <p className="nas-gradient-description">{description}</p>
    <div className="nas-gradient-grid">
      {['start','end'].map((key)=><div className="nas-gradient-field" key={key}>
        <label htmlFor={`${prefix}-${key}`}>{key==='start'?'Màu bắt đầu':'Màu kết thúc'}</label>
        <div className="nas-gradient-input"><input type="color" id={`${prefix}-${key}`} defaultValue={DEFAULT_BRAND_COLORS[key]} aria-label={key==='start'?'Chọn màu bắt đầu':'Chọn màu kết thúc'}/><input type="text" id={`${prefix}-${key}-hex`} defaultValue={DEFAULT_BRAND_COLORS[key]} maxLength={7} spellCheck={false} aria-label={key==='start'?'Mã HEX bắt đầu':'Mã HEX kết thúc'}/></div>
      </div>)}
      <div className="nas-gradient-example"><span>Xem trước</span><div id={`${prefix}-preview`} className="nas-gradient-swatch" style={{background:'linear-gradient(135deg,#c9a96e,#e5c98a)'}}>{example}</div></div>
    </div>
    <div className="nas-gradient-footer"><button type="button" className="nas-btn nas-neutral" data-gradient-reset={prefix}>Khôi phục mặc định</button><small>Áp dụng lên website sau khi lưu thay đổi.</small></div>
  </div>;
}
