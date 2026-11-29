import { useEffect,useMemo,useState } from 'react';
import { useLocation } from 'react-router-dom';
import { localizeWebsiteData } from '../utils/localizeData.js';
import {getHtmlLang} from '../i18n/localeConfig.js';
import { useSiteLocale } from './useSiteLocale.js';
import { useWebsiteData } from './useWebsiteData.js';
import { automaticTranslation, isPublicLanguage } from '../../lib/translationConfig.js';
import { parsePathname } from '../../lib/localePaths.js';
import { mergeTranslation,requestTranslation,publishTranslationState,applyTranslatedUi } from '../utils/translationClient.js';
export function useLocalizedWebsiteData() {
 const result=useWebsiteData();const {locale}=useSiteLocale();const {pathname,search}=useLocation();
 const automatic=automaticTranslation(result.data);const target=isPublicLanguage(result.data,locale)?locale:'vi';
 const path=parsePathname(pathname).pathWithoutLocale;
 const [translated,setTranslated]=useState(null);const key=JSON.stringify([target,path,search]);
 useEffect(()=>{let active=true;if(!result.fromApi||!automatic||target==='vi'){setTranslated(null);publishTranslationState('idle','vi');return;}
 publishTranslationState('loading',target);setTranslated(null);
 requestTranslation(target,path,search).then(fields=>{if(!active)return;applyTranslatedUi(target,fields);setTranslated({key,base:result.data,fields});publishTranslationState('ready',target);}).catch(()=>{if(active)publishTranslationState('error',target);});return()=>{active=false;};
 },[result.data,result.fromApi,automatic,target,key,path,search]);
 const data=useMemo(()=>{if(!result.data)return null;if(!automatic)return localizeWebsiteData(result.data,'vi');const base=localizeWebsiteData(result.data,'vi');return translated?.key===key&&translated.base===result.data?mergeTranslation(base,translated.fields):base;},[result.data,automatic,locale,translated,key]);
 const ready=Boolean(automatic&&target!=='vi'&&translated?.key===key&&translated.base===result.data);
 useEffect(()=>{document.documentElement.lang=getHtmlLang(ready?target:'vi');},[automatic,ready,target]);
 return {...result,data,locale,automatic,translated:ready};
}
