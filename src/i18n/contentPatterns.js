/** Fallback translation for Vietnamese CMS portfolio text. */

import { getPortfolioCatalogEntry, normalizeContentKey } from './contentCatalog.js';

const PORTFOLIO_DESC_PATTERNS = [
  {
    re: /^SPA\s+CỦA\s+CHỊ\s+(.+)$/i,
    en: (n) => `Spa by Ms. ${n.trim()}`,
    zh: (n) => `${n.trim()}女士的SPA会所`,
    ja: (n) => `${n.trim()}さんのSPA`,
    ko: (n) => `${n.trim()} 님의 SPA`,
  },
  {
    re: /^FITNESS\s+CỦA\s+CHỊ\s+(.+)$/i,
    en: (n) => `Fitness by Ms. ${n.trim()}`,
    zh: (n) => `${n.trim()}女士的健身中心`,
    ja: (n) => `${n.trim()}さんのフィットネス`,
    ko: (n) => `${n.trim()} 님의 피트니스`,
  },
  {
    re: /^BILLIARD\s+ANH\s+(.+)$/i,
    en: (n) => `Billiards by Mr. ${n.trim()}`,
    zh: (n) => `${n.trim()}先生的台球馆`,
    ja: (n) => `${n.trim()}さんのビリヤード`,
    ko: (n) => `${n.trim()} 님의 당구장`,
  },
  {
    re: /^BIDA\s+ANH\s+(.+)$/i,
    en: (n) => `Billiards by Mr. ${n.trim()}`,
    zh: (n) => `${n.trim()}先生的台球馆`,
    ja: (n) => `${n.trim()}さんのビリヤード`,
    ko: (n) => `${n.trim()} 님의 당구장`,
  },
  {
    re: /^Home\s+Spa\s+chị\s+(.+?)\s+quận\s*(\d+)$/i,
    en: (_, name, q) => `Home Spa by Ms. ${name.trim()}, District ${q}`,
    zh: (_, name, q) => `${name.trim()}女士的第${q}区家庭SPA`,
    ja: (_, name, q) => `${name.trim()}さんの第${q}区ホームスパ`,
    ko: (_, name, q) => `${name.trim()} 님의 ${q}군 홈 스파`,
  },
  {
    re: /^NHA\s+KHOA\s+DIAMOND\s+(.+)$/i,
    en: (_, loc) => `Diamond Dental Clinic — ${formatLocation(loc, 'en')}`,
    zh: (_, loc) => `Diamond牙科诊所 — ${formatLocation(loc, 'zh')}`,
    ja: (_, loc) => `Diamond歯科 — ${formatLocation(loc, 'ja')}`,
    ko: (_, loc) => `Diamond 치과 — ${formatLocation(loc, 'ko')}`,
  },
  {
    re: /^GYM\s+VIỆT\s+SING$/i,
    en: () => 'Viet Sing Gym — Binh Duong',
    zh: () => '越新健身房 — 平阳省',
    ja: () => 'Viet Singジム — ビンズオン省',
    ko: () => 'Viet Sing 헬스장 — 빈즈엉성',
  },
];

const TITLE_PATTERNS = [
  {
    re: /^Dưỡng\s+Sinh\s+Spa$/i,
    en: 'Wellness Spa',
    zh: '养生SPA',
    ja: '養生スパ',
    ko: '웰니스 스파',
  },
  {
    re: /^NHA\s+KHOA\s+DIAMOND$/i,
    en: 'Diamond Dental Clinic',
    zh: 'Diamond牙科诊所',
    ja: 'Diamond歯科',
    ko: 'Diamond 치과',
  },
];

function formatLocation(raw, locale) {
  const loc = (raw || '').trim();
  const map = {
    en: [
      [/PHẠM\s+VĂN\s+ĐỒNG/gi, 'Pham Van Dong St.'],
      [/BÌNH\s+THẠNH/gi, 'Binh Thanh'],
      [/QUẬN\s*(\d+)/gi, 'District $1'],
    ],
    zh: [
      [/PHẠM\s+VĂN\s+ĐỒNG/gi, '范文同街'],
      [/BÌNH\s+THẠNH/gi, '平盛郡'],
      [/QUẬN\s*(\d+)/gi, '第$1区'],
    ],
    ja: [
      [/PHẠM\s+VĂN\s+ĐỒNG/gi, 'ファムヴァンドン通り'],
      [/BÌNH\s+THẠNH/gi, 'ビンタイン区'],
      [/QUẬN\s*(\d+)/gi, '第$1区'],
    ],
    ko: [
      [/PHẠM\s+VĂN\s+ĐỒNG/gi, '팜반동 거리'],
      [/BÌNH\s+THẠNH/gi, '빈탄군'],
      [/QUẬN\s*(\d+)/gi, '$1군'],
    ],
  };
  let out = loc;
  (map[locale] || map.en).forEach(([re, repl]) => {
    out = out.replace(re, repl);
  });
  return out.replace(/\s+/g, ' ').trim();
}

export function isLikelyVietnameseText(text) {
  if (!text) return false;
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]|quận|phường|chị|anh|CỦA|NHA\s*KHOA|Home\s+Spa|VIỆT|BÌNH\s+THẠNH|PHẠM\s+VĂN|Dưỡng\s+Sinh|GYM\s+VIỆT/i.test(
    text
  );
}

function applyPatterns(text, locale, patterns) {
  const trimmed = (text || '').trim();
  if (!trimmed) return null;

  for (const pattern of patterns) {
    const match = trimmed.match(pattern.re);
    if (!match) continue;
    const loc = pattern[locale];
    if (loc) return typeof loc === 'function' ? loc(...match) : loc;
  }
  return null;
}

export function translatePortfolioTitle(title, locale, item) {
  if (!title || locale === 'vi') return title;

  const catalog = item ? getPortfolioCatalogEntry(item, locale) : null;
  if (catalog?.title && catalog.title !== title) return catalog.title;

  const hit = applyPatterns(title, locale, TITLE_PATTERNS);
  if (hit) return hit;

  if (isLikelyVietnameseText(title)) {
    return formatLocation(title, locale);
  }

  return title;
}

export function translatePortfolioDescription(description, locale, item) {
  if (!description || locale === 'vi') return description;

  const catalog = item ? getPortfolioCatalogEntry(item, locale) : null;
  if (catalog?.description && catalog.description !== description) {
    return catalog.description;
  }

  const patternHit = applyPatterns(description, locale, PORTFOLIO_DESC_PATTERNS);
  if (patternHit) return patternHit;

  if (isLikelyVietnameseText(description)) {
    const key = normalizeContentKey(description);
    const catalogByDesc = getPortfolioCatalogEntry(
      { title: '', description, link: item?.link || '' },
      locale
    );
    if (catalogByDesc?.description) return catalogByDesc.description;
    return formatLocation(description, locale);
  }

  return description;
}

export function translatePortfolioField(value, locale, field, item) {
  if (field === 'title') return translatePortfolioTitle(value, locale, item);
  if (field === 'description') return translatePortfolioDescription(value, locale, item);
  return value;
}
