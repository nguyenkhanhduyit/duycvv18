import { resolveRedirectTarget } from '../../lib/redirectMatch.js';
import { normalizeSocialList } from '../../lib/socialLinks.js';

export function applyRedirects(redirects) {
  if (typeof window === 'undefined') return;
  const target=resolveRedirectTarget(window.location.href,redirects);
  if(target)window.location.replace(target);
}

export function deviceOffsets(cfg, isMobile) {
  const d = isMobile ? cfg?.mobile : cfg?.desktop;
  if (!d || d.enabled === false) return null;
  return {
    left: parseInt(d.left, 10) || 0,
    right: parseInt(d.right, 10) || 0,
    bottom: Number.isFinite(parseInt(d.bottom,10))?parseInt(d.bottom,10):40,
  };
}

export function applyPosition(el, cfg, isMobile) {
  const pos = deviceOffsets(cfg, isMobile);
  if (!pos) {
    el.style.display = 'none';
    return false;
  }
  el.style.display = '';
  el.style.left = pos.left ? `${pos.left}px` : 'auto';
  el.style.right = pos.right ? `${pos.right}px` : 'auto';
  el.style.bottom = `${pos.bottom}px`;
  return true;
}

/** Màu luxury cố định — không tùy chỉnh từ admin */
export const LUXURY_WIDGET_THEME = {
  hotlineIcon: '#C9A962',
  hotlineIconDark: '#9A7B3C',
  socialBarBg: 'rgba(255, 252, 247, 0.94)',
  socialColors: {
    zalo: '#C9A962',
    phone: '#9A7B3C',
    messenger: '#9A7B3C',
    facebook: '#7A6230',
    tiktok: '#7A6230',
    youtube: '#9A7B3C',
    email: '#9A7B3C',
    custom: '#9A7B3C',
  },
};

export function getLuxurySocialColor(type) {
  return LUXURY_WIDGET_THEME.socialColors[type] || LUXURY_WIDGET_THEME.socialColors.custom;
}

export function buildDefaultSocialItems(footer) {
  const phone = footer?.phone?.replace(/\s/g, '') || '0332672619';
  return [
    { type: 'zalo', url: 'https://zalo.me/nguyenkhanhduyit', enabled: true },
    { type: 'phone', url: `tel:${phone}`, enabled: true },
    {
      type: 'facebook',
      url: normalizeSocialList(footer?.socials).find(item=>item.type==='facebook'&&item.enabled)?.url || 'https://facebook.com',
      enabled: true,
    },
  ];
}

export const SOCIAL_ICONS = {
  zalo: 'fab fa-comment-dots',
  phone: 'fas fa-phone',
  messenger: 'fab fa-facebook-messenger',
  facebook: 'fab fa-facebook-f',
  tiktok: 'fab fa-tiktok',
  youtube: 'fab fa-youtube',
  email: 'fas fa-envelope',
};

export function parseHotlinePhones(h) {
  return (h.phones || h.phone || '')
    .split(/[-,|]/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function shouldShowWidget(cfg, isMobile) {
  if (isMobile && cfg?.mobile?.enabled === false) return false;
  if (!isMobile && cfg?.desktop?.enabled === false) return false;
  return true;
}

export function getSocialBarItems(bar, footer) {
  return bar.items?.length
    ? normalizeSocialList(bar.items).filter((i) => i.enabled !== false)
    : buildDefaultSocialItems(footer);
}
