import { HOME_THEME_FIELDS, normalizeHomeTheme, isThemeHex, homeThemeStyle, homeContrastWarnings, appearanceEditorTheme } from '../../../lib/homeTheme.js';
const element=id=>document.getElementById(id);
function refresh() {
  const preview=element('home-theme-preview');
  if (!preview) return;
  const theme=normalizeHomeTheme({enabled:element('home-theme-enabled')?.checked,colors:Object.fromEntries(HOME_THEME_FIELDS.map(([key])=>[key,element(`home-theme-${key}`)?.value]))});
  const styles=homeThemeStyle({...theme,enabled:true});
  for(const [key,value] of Object.entries(styles)) preview.style.setProperty(key,value);
  preview.dataset.enabled=String(theme.enabled);
  const status=element('home-theme-status');
  if(status) status.textContent=theme.enabled?'Bản xem trước tùy chỉnh · Nhấn Lưu để áp dụng.':'Đang xem bảng màu dự kiến · Tắt tùy chỉnh chỉ áp dụng gradient chung sau khi lưu.';
  const warning=element('home-theme-contrast');
  const warnings=homeContrastWarnings(theme);
  if(warning) warning.textContent=warnings.length?`Lưu ý tương phản chữ dưới 4,5:1: ${warnings.slice(0,5).join('; ')}${warnings.length>5?` và ${warnings.length-5} cặp khác`:''}. Nên điều chỉnh để dễ đọc.`:'Các cặp màu chữ được kiểm tra đạt tỷ lệ tương phản 4,5:1.';
}
export function writeHomeThemeForm(value, legacyGradient) {
  const theme=normalizeHomeTheme(value,legacyGradient);
  const toggle=element('home-theme-enabled');
  if(!toggle) return;
  toggle.checked=theme.enabled;
  for(const [key] of HOME_THEME_FIELDS) {
    const picker=element(`home-theme-${key}`), hex=element(`home-theme-${key}-hex`);
    if(picker) picker.value=theme.colors[key];
    if(hex) {hex.value=theme.colors[key].toUpperCase();hex.removeAttribute('aria-invalid');hex.setCustomValidity('');}
  }
  refresh();
}
export function readHomeThemeForm(fallback, legacyGradient) {
  const toggle=element('home-theme-enabled');
  if(!toggle) return normalizeHomeTheme(fallback,legacyGradient);
  const colors={};
  for(const [key,label] of HOME_THEME_FIELDS) {
    const hex=element(`home-theme-${key}-hex`);
    if(!hex || !isThemeHex(hex.value)) throw new Error(`${label}: mã màu phải có định dạng #RRGGBB.`);
    colors[key]=hex.value.trim().toLowerCase();
  }
  return normalizeHomeTheme({enabled:toggle.checked,colors});
}
export function bindHomeThemeForm(signal) {
  const root=element('home-theme-editor');
  if(!root) return;
  const toggle=element('home-theme-enabled');
  toggle.addEventListener('change',refresh,{signal});
  for(const [key] of HOME_THEME_FIELDS) {
    const picker=element(`home-theme-${key}`),hex=element(`home-theme-${key}-hex`);
    if(!picker||!hex) continue;
    picker.addEventListener('input',()=>{hex.value=picker.value.toUpperCase();hex.removeAttribute('aria-invalid');hex.setCustomValidity('');refresh();},{signal});
    hex.addEventListener('input',()=>{const valid=isThemeHex(hex.value);hex.setAttribute('aria-invalid',String(!valid));hex.setCustomValidity(valid?'':'Nhập mã #RRGGBB');if(valid){picker.value=hex.value.trim();refresh();}},{signal});
  }
  element('home-theme-reset')?.addEventListener('click',()=>writeHomeThemeForm(appearanceEditorTheme({})),{signal});
  refresh();
}
