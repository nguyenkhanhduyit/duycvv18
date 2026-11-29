import { useCallback, useEffect, useState } from 'react';
import { getHtmlLang } from '../i18n/localeConfig.js';
import { UI_TRANSLATION_EVENT } from '../i18n/siteI18n.js';
import { LANGUAGE_CODES } from '../../lib/languageCatalog.js';
import { getSyncedLocale, LOCALE_EVENT, setSyncedLocale } from '../utils/localeSync.js';

export function useSiteLocale() {
  const [locale, setLocaleState] = useState(getSyncedLocale);
  const [uiRevision,setUiRevision]=useState(0);

  useEffect(() => {
    const onLocaleChange = (e) => setLocaleState(e.detail);
    const onUi=()=>setUiRevision(x=>x+1);
    window.addEventListener(LOCALE_EVENT, onLocaleChange);
    window.addEventListener(UI_TRANSLATION_EVENT,onUi);
    return () => {window.removeEventListener(LOCALE_EVENT, onLocaleChange);window.removeEventListener(UI_TRANSLATION_EVENT,onUi);};
  }, []);

  useEffect(() => {
    document.documentElement.lang = getHtmlLang(locale);
  }, [locale]);

  const setLocale = useCallback((next) => {
    if (LANGUAGE_CODES.includes(next)) setSyncedLocale(next);
  }, []);

  return { locale, setLocale, uiRevision };
}
