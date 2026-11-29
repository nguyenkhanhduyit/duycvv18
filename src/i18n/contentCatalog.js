/**
 * Per-item CMS translations keyed by link, title, or description.
 */

export function normalizeContentKey(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function domainFromLink(link) {
  if (!link || typeof link !== 'string') return '';
  try {
    const url = link.startsWith('http') ? link : `https://${link}`;
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return link.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].toLowerCase();
  }
}

const LOCALE_FIELDS = ['en', 'zh', 'ja', 'ko'];

function entry(translations) {
  return translations;
}

const PORTFOLIO_BY_DOMAIN = {
  'dunanailhairwash.com': entry({
    en: { description: '81/14 Nguyen Huu Cau, Tan Dinh, Ho Chi Minh City (former District 1)' },
    zh: { description: '胡志明市新定区阮友州街81/14号' },
    ja: { description: 'ホーチミン市タンドイン区グエンフーキャウ通り81/14' },
    ko: { description: '호치민시 탄딘구 응우옌후카우 거리 81/14' },
  }),
  'kimspabeautyrelax.com': entry({
    en: { description: 'Spa by Ms. Van' },
    zh: { description: 'Van女士的SPA会所' },
    ja: { description: 'VanさんのSPA' },
    ko: { description: 'Van 님의 SPA' },
  }),
  'vutrufitclub.com': entry({
    en: { description: 'Fitness by Ms. Ngoc' },
    zh: { description: 'Ngọc女士的健身中心' },
    ja: { description: 'Ngọcさんのフィットネス' },
    ko: { description: 'Ngọc 님의 피트니스' },
  }),
  'spazenymoc.com': entry({
    en: { description: 'Spa by Ms. Trang' },
    zh: { description: 'Trang女士的SPA会所' },
    ja: { description: 'TrangさんのSPA' },
    ko: { description: 'Trang 님의 SPA' },
  }),
  'billiardsthangloidian.com': entry({
    en: { description: 'Billiards by Mr. Loi' },
    zh: { description: 'Lợi先生的台球馆' },
    ja: { description: 'Loiさんのビリヤード' },
    ko: { description: 'Loi 님의 당구장' },
  }),
};

/** Match by normalized title or description (stable across CMS edits). */
const PORTFOLIO_BY_KEY = {
  'duna-nail-hair-wash': PORTFOLIO_BY_DOMAIN['dunanailhairwash.com'],
  'kim-spa-beauty-relax': PORTFOLIO_BY_DOMAIN['kimspabeautyrelax.com'],
  'vu-tru-fit-club': PORTFOLIO_BY_DOMAIN['vutrufitclub.com'],
  'zeny-moc-spa': PORTFOLIO_BY_DOMAIN['spazenymoc.com'],
  'thang-loi-billiard': PORTFOLIO_BY_DOMAIN['billiardsthangloidian.com'],
  'nha-khoa-diamond': entry({
    en: {
      title: 'Diamond Dental Clinic',
      description: 'Diamond Dental Clinic — Pham Van Dong St., Binh Thanh, Ho Chi Minh City',
    },
    zh: { title: 'Diamond牙科诊所', description: 'Diamond牙科诊所 — 胡志明市平盛郡范文同街' },
    ja: { title: 'Diamond歯科', description: 'Diamond歯科 — ホーチミン市ビンタイン区ファムヴァンドン通り' },
    ko: { title: 'Diamond 치과', description: 'Diamond 치과 — 호치민시 빈탄군 팜반동 거리' },
  }),
  'nha-khoa-diamond-pham-van-dong-binh-thanh': entry({
    en: { description: 'Diamond Dental Clinic — Pham Van Dong St., Binh Thanh, Ho Chi Minh City' },
    zh: { description: 'Diamond牙科诊所 — 胡志明市平盛郡范文同街' },
    ja: { description: 'Diamond歯科 — ホーチミン市ビンタイン区ファムヴァンドン通り' },
    ko: { description: 'Diamond 치과 — 호치민시 빈탄군 팜반동 거리' },
  }),
  'elite-gym': entry({
    en: { description: 'Viet Sing Gym — Binh Duong' },
    zh: { description: '越新健身房 — 平阳省' },
    ja: { description: 'Viet Singジム — ビンズオン省' },
    ko: { description: 'Viet Sing 헬스장 — 빈즈엉성' },
  }),
  'gym-viet-sing': entry({
    en: { description: 'Viet Sing Gym — Binh Duong' },
    zh: { description: '越新健身房 — 平阳省' },
    ja: { description: 'Viet Singジム — ビンズオン省' },
    ko: { description: 'Viet Sing 헬스장 — 빈즈엉성' },
  }),
  'duong-sinh-spa': entry({
    en: { title: 'Wellness Spa', description: 'Home Spa by Ms. Da, District 12' },
    zh: { title: '养生SPA', description: 'Dạ女士的第12区家庭SPA' },
    ja: { title: '養生スパ', description: 'Daさんの第12区ホームスパ' },
    ko: { title: '웰니스 스파', description: 'Da 님의 12군 홈 스파' },
  }),
  'home-spa-chi-da-quan-12': entry({
    en: { description: 'Home Spa by Ms. Da, District 12' },
    zh: { description: 'Dạ女士的第12区家庭SPA' },
    ja: { description: 'Daさんの第12区ホームスパ' },
    ko: { description: 'Da 님의 12군 홈 스파' },
  }),
};

function lookupByKeys(keys, locale) {
  for (const key of keys) {
    const hit = PORTFOLIO_BY_KEY[key]?.[locale];
    if (hit) return hit;
  }
  return null;
}

function collectMatchKeys(item) {
  const keys = new Set();
  const titleK = normalizeContentKey(item.title);
  const descK = normalizeContentKey(item.description);
  if (titleK) keys.add(titleK);
  if (descK) keys.add(descK);

  if (/diamond/i.test(item.title || '') || /nha\s*khoa/i.test(item.description || '')) {
    keys.add('nha-khoa-diamond');
    keys.add('nha-khoa-diamond-pham-van-dong-binh-thanh');
  }
  if (/elite\s*gym/i.test(item.title || '')) keys.add('elite-gym');
  if (/viet\s*sing/i.test(item.description || '')) keys.add('gym-viet-sing');
  if (/duong\s*sinh|dưỡng\s*sinh/i.test(item.title || '')) keys.add('duong-sinh-spa');
  if (/home\s*spa/i.test(item.description || '')) keys.add('home-spa-chi-da-quan-12');

  return [...keys];
}

export function getPortfolioCatalogEntry(item, locale) {
  if (!item || locale === 'vi') return null;

  const domain = domainFromLink(item.link);
  if (domain && PORTFOLIO_BY_DOMAIN[domain]?.[locale]) {
    return PORTFOLIO_BY_DOMAIN[domain][locale];
  }

  return lookupByKeys(collectMatchKeys(item), locale);
}

/** @deprecated use normalizeContentKey */
export function titleKey(str) {
  return normalizeContentKey(str);
}

const DEFAULT_PORTFOLIO_KEYS = [
  'duna-nail-hair-wash',
  'kim-spa-beauty-relax',
  'vu-tru-fit-club',
  'zeny-moc-spa',
  'thang-loi-billiard',
  'nha-khoa-diamond',
  'elite-gym',
  'duong-sinh-spa',
];

const DEFAULT_CATEGORIES = {
  en: ['Nail & Hair Wash', 'Spa', 'Fitness', 'Spa', 'Billiard', 'Dentistry', 'Gym', 'Spa'],
  zh: ['美甲美发', '水疗', '健身', '水疗', '台球', '牙科', '健身房', '水疗'],
  ja: ['ネイル・ヘア', 'スパ', 'フィットネス', 'スパ', 'ビリヤード', '歯科', 'ジム', 'スパ'],
  ko: ['네일·헤어', '스파', '피트니스', '스파', '당구', '치과', '헬스장', '스파'],
};

/** Default portfolio rows per locale (merge by index when CMS item count matches). */
export function getDefaultPortfolioItems(locale) {
  const cats = DEFAULT_CATEGORIES[locale] || DEFAULT_CATEGORIES.en;
  return DEFAULT_PORTFOLIO_KEYS.map((key, index) => {
    const hit = PORTFOLIO_BY_KEY[key]?.[locale] || {};
    return {
      category: hit.category || cats[index],
      title: hit.title,
      description: hit.description || '',
    };
  });
}
