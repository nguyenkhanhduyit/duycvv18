import { CONTENT_LOCALES } from '../../i18n/localeConfig.js';
import { getDefaultLocaleContent } from '../../i18n/defaultLocaleContent.js';
import { getAdminEditingLocale } from '../../utils/localeSync.js';
import { resolveHeroStatLabels } from '../../utils/localizeData.js';

export function getEditingLocale() {
  return getAdminEditingLocale();
}

function mergeItemsByIndex(baseItems, patchItems) {
  if (!Array.isArray(baseItems)) return patchItems || [];
  return baseItems.map((item, index) => ({
    ...item,
    ...(patchItems?.[index] || {}),
  }));
}

function pickTextFields(item) {
  if (!item) return {};
  const out = {};
  ['title', 'description', 'features', 'text', 'author', 'role', 'category'].forEach((key) => {
    if (item[key] !== undefined) out[key] = item[key];
  });
  return out;
}

function mergeHeroSection(base, merged, data, locale) {
  merged.statLabels = resolveHeroStatLabels(base, locale, data?.i18n);
  merged.stats = { ...(base?.stats || {}) };
  if (base?.profile) {
    merged.profile = {
      ...base.profile,
      ...(merged.profile || {}),
      image: base.profile.image,
      zaloLink: base.profile.zaloLink,
    };
  }
  return merged;
}

export function getEditableSection(data, section) {
  const locale = getEditingLocale();
  const base = data?.[section] || {};

  if (locale === 'vi') {
    if (section === 'hero') {
      return mergeHeroSection(base, { ...base }, data, locale);
    }
    return base;
  }

  const defaults = getDefaultLocaleContent(locale)[section] || {};
  const patch = data?.i18n?.[locale]?.[section] || {};
  const merged = { ...defaults, ...patch };

  if (base.items) {
    merged.items = mergeItemsByIndex(base.items, merged.items);
  }

  if (section === 'hero') {
    return mergeHeroSection(base, merged, data, locale);
  }

  if (base.profile) {
    merged.profile = {
      ...base.profile,
      ...(merged.profile || {}),
      image: base.profile.image,
      zaloLink: base.profile.zaloLink,
    };
  }

  return merged;
}

/** Nhãn thống kê hero cho một locale cụ thể (dùng khi đổi tab ngôn ngữ). */
export function getHeroStatLabelsForLocale(data, locale) {
  return resolveHeroStatLabels(data?.hero, locale, data?.i18n);
}

export function applySectionSave(data, section, payload, localeOverride) {
  const locale = localeOverride ?? getEditingLocale();

  if (locale === 'vi') {
    if (section === 'hero' && payload.statLabels) {
      data[section] = {
        ...payload,
        statLabels: {
          projects: cleanText(payload.statLabels.projects),
          satisfaction: cleanText(payload.statLabels.satisfaction),
          years: cleanText(payload.statLabels.years),
        },
      };
    } else {
      data[section] = payload;
    }
    return;
  }

  data.i18n = data.i18n || {};
  data.i18n[locale] = data.i18n[locale] || {};

  if (payload.stats) {
    data[section] = { ...(data[section] || {}), stats: payload.stats };
  }

  const localePayload = { ...payload };
  delete localePayload.stats;
  delete localePayload.statLabels;

  if (localePayload.profile && data[section]?.profile) {
    localePayload.profile = {
      ...localePayload.profile,
      image: data[section].profile.image,
      zaloLink: data[section].profile.zaloLink,
    };
  }

  if (localePayload.items) {
    localePayload.items = localePayload.items.map(pickTextFields);
  }

  if (section === 'hero' && payload.statLabels) {
    localePayload.statLabels = {
      projects: cleanText(payload.statLabels.projects),
      satisfaction: cleanText(payload.statLabels.satisfaction),
      years: cleanText(payload.statLabels.years),
    };
  }

  data.i18n[locale][section] = {
    ...(data.i18n[locale][section] || {}),
    ...localePayload,
  };
}

export function getEditableSeoHome(data) {
  const locale = getEditingLocale();
  const home = data?.seoPages?.home || {};
  const fallback = {
    title: data?.seo?.title || '',
    keywords: data?.seo?.keywords || '',
    description: data?.seo?.description || '',
  };
  if (locale === 'vi') return { ...fallback, ...home };

  const defaults =
    getDefaultLocaleContent(locale).seoPages?.home || getDefaultLocaleContent(locale).seo || {};
  const patch = data?.i18n?.[locale]?.seoPages?.home || data?.i18n?.[locale]?.seo || {};
  return { ...defaults, ...patch };
}

export function applySeoHomeSave(data, homePayload) {
  const locale = getEditingLocale();
  if (locale === 'vi') {
    data.seoPages = data.seoPages || {};
    data.seoPages.home = homePayload;
    return;
  }

  data.i18n = data.i18n || {};
  data.i18n[locale] = data.i18n[locale] || {};
  data.i18n[locale].seoPages = data.i18n[locale].seoPages || {};
  data.i18n[locale].seoPages.home = homePayload;
}

export function getEditableSeoBlog(data) {
  const locale = getEditingLocale();
  const blog = data?.seoPages?.blog || {};
  const rootBlog = data?.seoPages?.blog || {};
  const fallback = { title: '', keywords: '', description: '', ogImage: rootBlog.ogImage || '' };
  if (locale === 'vi') return { ...fallback, ...blog };

  const defaults =
    getDefaultLocaleContent(locale).seoPages?.blog || getDefaultLocaleContent(locale).seo || {};
  const patch = data?.i18n?.[locale]?.seoPages?.blog || data?.i18n?.[locale]?.seo || {};
  const merged = { ...defaults, ...patch };
  merged.ogImage = rootBlog.ogImage || blog.ogImage || merged.ogImage || '';
  return merged;
}

export function applySeoBlogSave(data, blogPayload) {
  const locale = getEditingLocale();
  const { ogImage, ...localePayload } = blogPayload;

  data.seoPages = data.seoPages || {};
  if (ogImage !== undefined) {
    data.seoPages.blog = { ...(data.seoPages.blog || {}), ogImage: ogImage || '' };
  }

  if (locale === 'vi') {
    data.seoPages.blog = { ...(data.seoPages.blog || {}), ...localePayload, ogImage: ogImage ?? data.seoPages.blog?.ogImage ?? '' };
    return;
  }

  data.i18n = data.i18n || {};
  data.i18n[locale] = data.i18n[locale] || {};
  data.i18n[locale].seoPages = data.i18n[locale].seoPages || {};
  data.i18n[locale].seoPages.blog = localePayload;
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeTextItem(item) {
  if (!item || typeof item !== 'object') return null;
  const out = pickTextFields(item);
  if (Array.isArray(item.features)) {
    out.features = item.features.map(cleanText).filter(Boolean);
  }
  return Object.keys(out).length ? out : null;
}

function sanitizeSectionTexts(section) {
  if (!section || typeof section !== 'object') return null;
  const out = {};

  ['badge', 'title', 'description', 'title1', 'title2', 'subtitle', 'address'].forEach((key) => {
    if (section[key] !== undefined) out[key] = cleanText(section[key]);
  });

  if (Array.isArray(section.typedTexts)) {
    out.typedTexts = section.typedTexts.map(cleanText).filter(Boolean);
  }

  if (section.statLabels && typeof section.statLabels === 'object') {
    out.statLabels = {
      projects: cleanText(section.statLabels.projects),
      satisfaction: cleanText(section.statLabels.satisfaction),
      years: cleanText(section.statLabels.years),
    };
  }

  if (section.profile && typeof section.profile === 'object') {
    out.profile = {
      title: cleanText(section.profile.title),
      experience: cleanText(section.profile.experience),
    };
  }

  if (Array.isArray(section.items)) {
    out.items = section.items.map(sanitizeTextItem).filter(Boolean);
  }

  return Object.keys(out).length ? out : null;
}

function sanitizeSeoBlock(block) {
  if (!block || typeof block !== 'object') return null;
  const out = {
    title: cleanText(block.title),
    keywords: cleanText(block.keywords),
    description: cleanText(block.description),
  };
  if (block.ogImage !== undefined) out.ogImage = cleanText(block.ogImage);
  return out;
}

function sanitizeLocaleBlock(localeData) {
  if (!localeData || typeof localeData !== 'object') return null;
  const out = {};

  ['hero', 'services', 'benefits', 'portfolio', 'testimonials', 'footer', 'blog'].forEach((key) => {
    const section = sanitizeSectionTexts(localeData[key]);
    if (section) out[key] = section;
  });

  if (localeData.seo) {
    const seo = sanitizeSectionTexts(localeData.seo);
    if (seo) out.seo = seo;
  }

  if (localeData.seoPages && typeof localeData.seoPages === 'object') {
    const seoPages = {};
    const home = sanitizeSeoBlock(localeData.seoPages.home);
    const blog = sanitizeSeoBlock(localeData.seoPages.blog);
    if (home) seoPages.home = home;
    if (blog) seoPages.blog = blog;
    if (Object.keys(seoPages).length) out.seoPages = seoPages;
  }

  return Object.keys(out).length ? out : null;
}

/** Giữ bản dịch khi lưu lên server (vi + en/zh/ja/ko). */
export function sanitizeI18nForSave(i18n) {
  if (!i18n || typeof i18n !== 'object') return undefined;

  const out = {};
  for (const loc of CONTENT_LOCALES) {
    const block = sanitizeLocaleBlock(i18n[loc]);
    if (block) out[loc] = block;
  }

  return Object.keys(out).length ? out : undefined;
}
