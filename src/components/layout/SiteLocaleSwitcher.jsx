import { useEffect, useRef, useState } from 'react';
import { languageInfo,matchesLanguage } from '../../../lib/languageCatalog.js';
import '../../styles/translation.css';
import { automaticTranslation, publicLanguages } from '../../../lib/translationConfig.js';
import {useWebsiteData} from '../../hooks/useWebsiteData.js';
import {getLocaleLabel} from '../../i18n/localeConfig.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import FlagIcon from '../common/FlagIcon.jsx';
import LanguageSearch from '../common/LanguageSearch.jsx';
import { GoogleTranslationBadge } from './TranslationStatus.jsx';
import { TRANSLATION_EVENT } from '../../utils/translationClient.js';

export default function SiteLocaleSwitcher() {
  const { locale, setLocale } = useSiteLocale();
  const {data,fromApi}=useWebsiteData();
  const languages=publicLanguages(data);
  const enabled=automaticTranslation(data);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{const f=e=>{if(e.detail.status==='error')setFailed(true);else if(e.detail.status==='loading'||e.detail.status==='ready')setFailed(false);};window.addEventListener(TRANSLATION_EVENT,f);return()=>window.removeEventListener(TRANSLATION_EVENT,f);},[]);
  const [open, setOpen] = useState(false);
  const [query,setQuery]=useState('');
  const visible=languages.filter(code=>matchesLanguage(code,query));
  const rootRef = useRef(null);
  const searchRef=useRef(null),triggerRef=useRef(null),listRef=useRef(null);
  useEffect(()=>{if(open&&enabled&&languages.length>5)searchRef.current?.focus();},[open,enabled,languages.length]);
  useEffect(()=>{if(!enabled)setOpen(false);},[enabled]);
  useEffect(()=>{if(listRef.current)listRef.current.scrollTop=0;},[query]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {setOpen(false);triggerRef.current?.focus();}
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if(!fromApi||!enabled||languages.length===1)return null;
  const selectLocale = (next) => {
    if(!languages.includes(next))return;
    setLocale(next);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className={`site-lang-switcher${open ? ' is-open' : ''}`} ref={rootRef}>
      <button
        type="button"
        ref={triggerRef}
        className="site-lang-trigger"
        aria-label="Ngôn ngữ"
        title={failed?"Chưa thể dịch. Chọn lại ngôn ngữ để thử lại.":undefined}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => {setQuery('');setOpen((value) => !value);}}
      >
        <FlagIcon locale={locale} />
        <span className="site-lang-label">{getLocaleLabel(locale)}</span>
        {failed&&<span className="translation-retry-indicator" aria-label="Chưa thể dịch">!</span>}<svg className="site-lang-chevron" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none"/></svg>
      </button>

      {open ? (
        <ul className="site-lang-menu site-lang-menu--searchable" aria-label="Ngôn ngữ website" ref={listRef}>
          {languages.length>5&&<li className="site-lang-search"><LanguageSearch inputRef={searchRef} value={query} onChange={setQuery} placeholder="Tìm ngôn ngữ / Search"/></li>}
          {visible.map((code) => (
            <li key={code}>
              <button
                type="button"
                className={`site-lang-option${locale === code ? ' is-active' : ''}`}
                aria-pressed={locale===code}
                onClick={() => selectLocale(code)}
              >
                <FlagIcon locale={code} />
                <span className="site-lang-option-name">{languageInfo(code).native}</span><small>{code.toUpperCase()}</small>
              </button>
            </li>
          ))}
          {!visible.length&&<li className="translation-menu-caption">Không tìm thấy ngôn ngữ</li>}
          <li className="translation-menu-brand" role="presentation"><GoogleTranslationBadge/></li>
        </ul>
      ) : null}
    </div>
  );
}
