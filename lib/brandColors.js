export const DEFAULT_BRAND_COLORS = Object.freeze({start:'#c9a96e',end:'#e5c98a'});
export function normalizeHex(value, fallback = '#c9a96e') {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value.trim()) ? value.trim().toLowerCase() : fallback;
}
export function normalizeBrandColors(value, fallback = DEFAULT_BRAND_COLORS) {
  return {start:normalizeHex(value?.start,fallback.start),end:normalizeHex(value?.end,fallback.end)};
}
export function brandGradient(value) {
  const {start,end}=normalizeBrandColors(value);
  return `linear-gradient(135deg, ${start} 0%, ${end} 100%)`;
}
