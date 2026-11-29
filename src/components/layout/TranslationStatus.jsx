import {useEffect,useState} from 'react';
import {useSiteLocale} from '../../hooks/useSiteLocale.js';
import {useWebsiteData} from '../../hooks/useWebsiteData.js';
import {isPublicLanguage} from '../../../lib/translationConfig.js';
import {TRANSLATION_EVENT,translationState} from '../../utils/translationClient.js';
export function GoogleTranslationBadge(){const [failed,setFailed]=useState(false);return <a className="translation-attribution-link" href="https://translate.google.com/" target="_blank" rel="noopener noreferrer" aria-label="Powered by Google Translate">{failed?<span>Powered by Google Translate</span>:<span className="translation-brand-badge"><img src="https://docs.cloud.google.com/static/translate/images/text-attribution.png" alt="Powered by Google Translate" width="640" height="91" onError={()=>setFailed(true)}/></span>}</a>;}
export default function TranslationStatus(){
 const {locale,setLocale}=useSiteLocale();const {data,fromApi}=useWebsiteData();const [state,setState]=useState(translationState);
 useEffect(()=>{const f=e=>setState(e.detail);window.addEventListener(TRANSLATION_EVENT,f);setState(translationState());return()=>window.removeEventListener(TRANSLATION_EVENT,f);},[]);
 useEffect(()=>{if(fromApi&&data&&!isPublicLanguage(data,locale))setLocale('vi');},[data,fromApi,locale,setLocale]);
 // Never claim a translation succeeded when the provider failed. Restore the source locale.
 useEffect(()=>{if(locale!=='vi'&&state.lang===locale&&state.status==='error')setLocale('vi');},[locale,state,setLocale]);
 if(!fromApi||!isPublicLanguage(data,locale)||locale==='vi'||state.lang!==locale||state.status!=='ready')return null;
 return <div className="translation-credit"><GoogleTranslationBadge/><details className="translation-disclaimer"><summary aria-label="Thông tin bản dịch" title="Thông tin bản dịch">i</summary><p>This service may contain translations powered by Google. Google disclaims all warranties related to the translations, express or implied, including any warranties of accuracy, reliability, and any implied warranties of merchantability, fitness for a particular purpose and noninfringement.</p></details></div>;
}
