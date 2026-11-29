import { getHtmlLang } from '../i18n/localeConfig.js';
import { LANGUAGE_CODES } from '../../lib/languageCatalog.js';

export const LOCALE_EVENT = 'app-locale-change';
export const ADMIN_EDITING_LOCALE_EVENT = 'admin-editing-locale-change';

let volatileLocale = 'vi';
export const ADMIN_TRANSLATION_EVENT='admin-translation-mode';
export function isAdminSingleLanguage(){return true;}
export function setAdminTranslationMode(){try{localStorage.setItem('admin_editing_locale','vi');}catch{/* storage unavailable */}}

/** Ngôn ngữ hiển thị trên site (frontend). */
export function getSyncedLocale() {
  if (typeof window === 'undefined') return 'vi';
  let saved = volatileLocale;
  try { saved = localStorage.getItem('site_locale') || volatileLocale; } catch { /* storage unavailable */ }
  return LANGUAGE_CODES.includes(saved) ? saved : 'vi';
}

export function setSyncedLocale(locale) {
  if (!LANGUAGE_CODES.includes(locale)) return;
  volatileLocale = locale;
  try { localStorage.setItem('site_locale', locale); } catch { /* storage unavailable */ }
  document.documentElement.lang = getHtmlLang(locale);
  window.dispatchEvent(new CustomEvent(LOCALE_EVENT, { detail: locale }));
}

/** Admin always edits the Vietnamese source. Legacy editing preferences cannot switch it. */
export function getAdminEditingLocale(){return 'vi';}
export function setAdminEditingLocale(){setAdminTranslationMode();}
