import { LANGUAGE_CODES, MANUAL_LOCALES, GOOGLE_TARGETS } from './languageCatalog.js';
export { GOOGLE_TARGETS };
export const TRANSLATION_LANGUAGES = LANGUAGE_CODES;
// Legacy mode is accepted on read only. Keep its selected language list and archive.
export function languagesForMode(){return LANGUAGE_CODES;}
export function normalizeTranslation(value) {
  const languages=Array.isArray(value?.languages)?value.languages:MANUAL_LOCALES;
  return {mode:'google',languages:LANGUAGE_CODES.filter(l=>l==='vi'||languages.includes(l)),...(typeof value?.enabled==='boolean'?{enabled:value.enabled}:{})};
}
export function validTranslation(value) {
  return !!(value && value.mode==='google' && (!Object.hasOwn(value,'enabled')||typeof value.enabled==='boolean') && Array.isArray(value.languages) && value.languages.includes('vi') && new Set(value.languages).size===value.languages.length && value.languages.every(l=>LANGUAGE_CODES.includes(l)));
}
// Legacy V17 records without the flag remain enabled; disabling never restores manual editing.
export function automaticTranslation(data){return normalizeTranslation(data?.translation).enabled!==false;}
export function publicLanguages(data){return automaticTranslation(data)?normalizeTranslation(data?.translation).languages:['vi'];}
export function isPublicLanguage(data,code){return publicLanguages(data).includes(code);}
export function indexLocales(data,candidates=MANUAL_LOCALES){return candidates.filter(l=>l==='vi');}
