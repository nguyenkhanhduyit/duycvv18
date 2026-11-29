import { DEFAULT_BRAND_COLORS } from './brandColors.js';
// Public home appearance: fixed allowlist, no arbitrary CSS or URL values.
export const HOME_THEME_GROUPS = [
  { label:'Nền trang và từng khu vực', fields:[
    ['pageBackground','Nền tổng thể','#fffcf7'], ['heroBackground','Nền Hero','#fffcf7'],
    ['servicesBackground','Nền dịch vụ','#fffcf7'], ['benefitsBackground','Nền ưu điểm','#f7f3eb'],
    ['portfolioBackground','Nền dự án','#fffcf7'], ['testimonialsBackground','Nền đánh giá','#f7f3eb'],
    ['blogBackground','Nền kiến thức / Blog','#fffcf7'], ['mapBackground','Nền bản đồ','#f7f3eb'],
  ]},
  { label:'Khung nội dung và chữ', fields:[
    ['cardBackground','Nền card / khung','#ffffff'], ['text','Chữ chính / tiêu đề','#2d2a26'],
    ['mutedText','Chữ mô tả / phụ','#6b6560'], ['border','Viền khung','#d9cdb7'],
    ['badgeBackground','Nền badge / icon / nút phụ','#f4ead5'], ['badgeText','Chữ badge / icon','#76591e'],
  ]},
  { label:'Gradient thương hiệu dùng chung và màu nhấn', fields:[
    ['accentStart','Gradient thương hiệu – bắt đầu','#9a7b3c'], ['accentEnd','Gradient thương hiệu – kết thúc','#c9a962'],
    ['accentText','Chữ nhấn / link / typing','#76591e'], ['buttonText','Chữ nút chính','#1a1208'],
    ['star','Sao đánh giá','#b08932'],
  ]},
  { label:'Header, menu và Footer', fields:[
    ['headerBackground','Nền header / menu','#fffcf7'], ['headerText','Chữ header / menu','#2d2a26'],
    ['footerBackground','Nền footer','#ebe4d8'], ['footerText','Chữ footer','#453d32'],
  ]},
];
export const HOME_THEME_FIELDS = HOME_THEME_GROUPS.flatMap(group=>group.fields);
export const DEFAULT_HOME_COLORS = Object.freeze(Object.fromEntries(HOME_THEME_FIELDS.map(([key,,value])=>[key,value])));
export const isThemeHex = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value.trim());
export function normalizeHomeTheme(value, legacyGradient) {
  const colors = Object.fromEntries(HOME_THEME_FIELDS.map(([key,,fallback])=>{
    const old = key === 'accentStart' ? legacyGradient?.start : key === 'accentEnd' ? legacyGradient?.end : null;
    const candidate = value?.colors?.[key];
    return [key,isThemeHex(candidate) ? candidate.trim().toLowerCase() : isThemeHex(old) ? old.trim().toLowerCase() : fallback];
  }));
  return {enabled:value?.enabled === true,colors,...(value?.sharedGradient===true?{sharedGradient:true}:{})};
}
// V12: a single editor for global brand gradient and home-only surfaces.
// Legacy records keep rendering as before until the administrator saves this editor.
// If home customisation was active, retain the effective home gradient; otherwise
// retain the global brand gradient (or the old hero gradient if no brand was set).
export function appearanceEditorTheme(data) {
  const current = normalizeHomeTheme(data?.homeTheme, data?.hero?.titleGradient);
  if (current.enabled || current.sharedGradient) return current;
  const old = data?.footer?.brandColor || data?.hero?.titleGradient || DEFAULT_BRAND_COLORS;
  if (isThemeHex(old?.start)) current.colors.accentStart = old.start.trim().toLowerCase();
  if (isThemeHex(old?.end)) current.colors.accentEnd = old.end.trim().toLowerCase();
  return current;
}
export function applySharedBrandGradient(data, value) {
  if (!validateHomeTheme(value)) throw new Error('Cấu hình màu trang chủ không hợp lệ.');
  const theme = normalizeHomeTheme({...value,sharedGradient:true});
  const gradient = {start:theme.colors.accentStart,end:theme.colors.accentEnd};
  return {...data,homeTheme:theme,hero:{...data.hero,titleGradient:gradient},footer:{...data.footer,brandColor:{...gradient}}};
}
export function validateHomeTheme(value) {
  return !!value && typeof value.enabled === 'boolean' && !!value.colors && HOME_THEME_FIELDS.every(([key])=>isThemeHex(value.colors[key]));
}
export function homeThemeStyle(value) {
  const theme = normalizeHomeTheme(value);
  if (!theme.enabled) return undefined;
  return Object.fromEntries(Object.entries(theme.colors).map(([key,color])=>[`--home-${key.replace(/[A-Z]/g, c=>`-${c.toLowerCase()}`)}`,color]));
}
function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
export function contrastRatio(a,b) {
  if (!isThemeHex(a)||!isThemeHex(b)) return 0;
  const values=[luminance(a.trim()),luminance(b.trim())].sort((x,y)=>y-x);
  return (values[0]+.05)/(values[1]+.05);
}
export function homeContrastWarnings(theme) {
  const c=normalizeHomeTheme(theme).colors;
  const pairs=[['Chữ chính trên nền card','text','cardBackground'],['Chữ phụ trên nền card','mutedText','cardBackground'],['Chữ nhấn trên nền card','accentText','cardBackground'],['Chữ trên header','headerText','headerBackground'],['Chữ trên footer','footerText','footerBackground'],['Chữ badge','badgeText','badgeBackground'],['Chữ nút (đầu gradient)','buttonText','accentStart'],['Chữ nút (cuối gradient)','buttonText','accentEnd']];
  for(const [key,label] of HOME_THEME_GROUPS[0].fields) {
    pairs.push([`Chữ chính – ${label}`,'text',key],[`Chữ phụ – ${label}`,'mutedText',key],[`Chữ nhấn – ${label}`,'accentText',key]);
  }
  return pairs.filter(([,a,b])=>contrastRatio(c[a],c[b])<4.5).map(([label])=>label);
}
