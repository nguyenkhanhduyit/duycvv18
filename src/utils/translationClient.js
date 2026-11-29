import {installTranslatedUi} from '../i18n/siteI18n.js';
import {categoryToSlug} from './pagination.js';
let requestCache=new Map();
function decode(text){const node=document.createElement('textarea');node.innerHTML=text.replace(/</g,'&lt;');return node.value;}
export function mergeTranslation(data,fields){const out=structuredClone(data);for(const item of out.portfolio?.items||[])if(!item.categorySlug)item.categorySlug=categoryToSlug(item.category);for(const f of fields){if(!Array.isArray(f.path)||!f.path.length||f.path[0]==='$ui'||f.path.some(k=>['__proto__','prototype','constructor'].includes(k)))continue;const parent=f.path.slice(0,-1).reduce((v,k)=>v?.[k],out);const key=f.path.at(-1);if(parent&&parent[key]===f.source&&typeof f.translated==='string')parent[key]=f.format==='html'?f.translated:decode(f.translated);}return out;}
export function applyTranslatedUi(lang,fields){installTranslatedUi(lang,fields,decode);}
export function requestTranslation(lang,path,search){const key=JSON.stringify([lang,path,search]);if(requestCache.has(key))return requestCache.get(key);const params=new URLSearchParams({lang,path,search});const p=fetch('/api/translate?'+params,{cache:'no-store',signal:AbortSignal.timeout(30000)}).then(async r=>{const b=await r.json();if(!r.ok||!b.success||b.lang!==lang||!Array.isArray(b.fields))throw Error('Translation unavailable');return b.fields;}).finally(()=>requestCache.delete(key));requestCache.set(key,p);return p;}
export const TRANSLATION_EVENT='website-translation-state';
let current={status:'idle',lang:'vi'};
export function translationState(){return current;}
export function publishTranslationState(status,lang){current={status,lang};window.dispatchEvent(new CustomEvent(TRANSLATION_EVENT,{detail:current}));}
