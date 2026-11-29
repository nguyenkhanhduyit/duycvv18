import {languageInfo,LANGUAGE_CODES} from '../../lib/languageCatalog.js';
export const LOCALE_META = {
  vi: { label: 'Tiếng Việt', htmlLang: 'vi', ogLocale: 'vi_VN' },
  en: { label: 'English', htmlLang: 'en', ogLocale: 'en_US' },
  zh: { label: '中文', htmlLang: 'zh', ogLocale: 'zh_CN' },
  ja: { label: '日本語', htmlLang: 'ja', ogLocale: 'ja_JP' },
  ko: { label: '한국어', htmlLang: 'ko', ogLocale: 'ko_KR' },
};

export const CONTENT_LOCALES = ['en', 'zh', 'ja', 'ko'];

export function getHtmlLang(locale) {
  return LOCALE_META[locale]?.htmlLang || (LANGUAGE_CODES.includes(locale)?languageInfo(locale).target:'vi');
}

export function getOgLocale(locale) {
  return LOCALE_META[locale]?.ogLocale || 'vi_VN';
}

export function getLocaleLabel(locale) {
  return LOCALE_META[locale]?.label || languageInfo(locale).native;
}

export const DATE_LOCALE_MAP = {
  vi: 'vi-VN',
  en: 'en-US',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
};

const DEFAULT_DATE_OPTIONS = {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};

export function formatSiteDate(value, locale = 'vi', options = DEFAULT_DATE_OPTIONS) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const intlLocale = DATE_LOCALE_MAP[locale] || getHtmlLang(locale);
  return date.toLocaleDateString(intlLocale, options);
}

/** Date + time (admin / detail views) — no seconds by default. */
export function formatSiteDateTime(value, locale = 'vi', options) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const intlLocale = DATE_LOCALE_MAP[locale] || getHtmlLang(locale);
  return date.toLocaleString(
    intlLocale,
    options ?? {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }
  );
}
