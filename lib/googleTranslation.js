import { createHash } from 'node:crypto';
import { getUiTranslationFields } from '../src/i18n/siteI18n.js';
import { GOOGLE_TARGETS, normalizeTranslation, automaticTranslation } from './translationConfig.js';
import { isPublicBlogPost } from './formatRobotsMeta.js';
import { blogPageNumber,BLOG_PAGE_SIZE } from './seoPolicy.js';
import { normalizeBlogSlug } from './blogSlug.js';
const hash = value=>createHash('sha256').update(value).digest('hex');
// Only CMS text actually displayed to visitors. Never send credentials, drafts, URLs, IDs, or metadata scripts.
export function translationFields(data,path,search='') {
 const fields=[];
 const add=(p,format='text')=>{const source=p.reduce((v,k)=>v?.[k],data);if(typeof source==='string'&&source.trim())fields.push({path:p,source,format});};
 const keys=(p,ks)=>ks.forEach(k=>add([...p,k]));
 const array=(p)=>{const a=p.reduce((v,k)=>v?.[k],data);if(Array.isArray(a))a.forEach((_,i)=>add([...p,i]));};
 const section=(k,items)=>{keys([k],['badge','title','description']);(data[k]?.items||[]).forEach((_,i)=>{keys([k,'items',i],items);if(k==='services')array([k,'items',i,'features']);});};
 const home=path==='/',listing=path==='/blog';
 let slug=''; if(!home&&!listing){const match=path.match(/^\/blog\/([^/]+)$/);if(!match)throw Error('Trang không hỗ trợ dịch.');try{slug=normalizeBlogSlug(decodeURIComponent(match[1]));}catch{throw Error('URL không hợp lệ.');}}
 keys(['footer'],['description','address']);keys(['company'],['address']);
 keys(['widgets','hotline'],['title']);keys(['widgets','popup'],['description','message','buttonText','ctaText']);add(['widgets','popup','title'],'html');add(['widgets','popup','content'],'html');
 for(const k of ['footer','widgets']){const p=k==='footer'?['footer','socials']:['widgets','socialBar','items'];const a=p.reduce((v,x)=>v?.[x],data);(a||[]).forEach((_,i)=>keys([...p,i],['label','name','title']));}
 if(home){keys(['hero'],['badge','title1','title2','subtitle']);array(['hero','typedTexts']);keys(['hero','statLabels'],['projects','satisfaction','years']);keys(['hero','profile'],['title','experience']);section('services',['title','description']);section('benefits',['title','description']);section('portfolio',['title','description','category']);section('testimonials',['text','role']);}
 else section('services',['title','description']);
 keys(['blog'],['badge','title','description','cta']);
 const posts=(data.blog?.posts||[]).map((p,i)=>({p,i})).filter(({p})=>isPublicBlogPost(p));
 let visible=[];
 if(home)visible=posts.filter(({p})=>p.featured).slice(0,3);
 else if(listing){const page=blogPageNumber(search);if(!page||page>Math.max(1,Math.ceil(posts.length/BLOG_PAGE_SIZE)))throw Error('Trang không tồn tại.');visible=posts.sort((a,b)=>new Date(b.p.publishedAt||0)-new Date(a.p.publishedAt||0)).slice((page-1)*BLOG_PAGE_SIZE,page*BLOG_PAGE_SIZE);}
 else {const selected=posts.find(({p})=>normalizeBlogSlug(p.slug)===slug);if(!selected)throw Error('Bài viết không tồn tại.');visible=[selected,...posts.filter(({p})=>p.slug!==selected.p.slug&&(p.tags||[]).some(t=>(selected.p.tags||[]).includes(t))).slice(0,3)];add(['blog','posts',selected.i,'content'],'html');}
 visible.forEach(({i})=>keys(['blog','posts',i],['title','excerpt','category']));
 (data.blog?.categoryItems||[]).forEach((_,i)=>keys(['blog','categoryItems',i],['label','description']));
 return fields;
}
export function applyTranslationFields(data,fields){const result=structuredClone(data);for(const f of fields){const p=f.path;const obj=p.slice(0,-1).reduce((v,k)=>v?.[k],result);if(!obj||obj[p.at(-1)]!==f.source)continue;obj[p.at(-1)]=f.translated;}return result;}
function batchFields(fields){const batches=[];for(const format of ['text','html']){let current=[],size=0;for(const f of fields.filter(x=>x.format===format)){const bytes=Buffer.byteLength(f.source);if(bytes>75000)throw Error('Nội dung quá dài để dịch tự động.');if(current.length&&(size+bytes>4500||current.length>=100)){batches.push({format,fields:current});current=[];size=0;}current.push(f);size+=bytes;}if(current.length)batches.push({format,fields:current});}return batches;}
export async function translatePublicPage({data,lang,path,search='',store,fetchImpl=fetch,apiKey=process.env.GOOGLE_TRANSLATE_API_KEY,limit=Number(process.env.GOOGLE_TRANSLATE_DAILY_LIMIT||100000)}){
 const config=normalizeTranslation(data?.translation);if(!automaticTranslation(data)||!config.languages.includes(lang)||!GOOGLE_TARGETS[lang])throw Error('Ngôn ngữ chưa được bật.');
 data={...data,blog:{...data.blog,posts:(data.blog?.posts||[]).filter(isPublicBlogPost)}};
 const fields=translationFields(data,path,search);fields.push(...getUiTranslationFields());const key='translation:v13:'+hash(JSON.stringify([lang,fields]));
 const cached=await store.get(key);if(cached){let parsed;try{parsed=typeof cached==='string'?JSON.parse(cached):cached;}catch{parsed=null;}if(Array.isArray(parsed)&&parsed.length===fields.length&&parsed.every((f,i)=>f&&f.format===fields[i].format&&f.source===fields[i].source&&JSON.stringify(f.path)===JSON.stringify(fields[i].path)&&typeof f.translated==='string'&&f.translated.trim()))return {fields:parsed,cached:true};}
 if(!apiKey)throw Error('Chưa cấu hình Google Cloud Translation API.');
 const unique=new Map();fields.forEach(f=>unique.set(f.format+'\0'+f.source,f));const input=[...unique.values()];const count=input.reduce((n,f)=>n+[...f.source].length,0);
 if(count>100000||!Number.isSafeInteger(limit)||limit<1||count>limit)throw Error('Vượt giới hạn dung lượng dịch.');
 const day=new Date().toISOString().slice(0,10);const budgetKey='translation:budget:'+day;
 // Reserve before provider call; fail closed when the durable budget store is unavailable.
 const reserved=await store.incrby(budgetKey,count);await store.expire(budgetKey,172800);if(reserved>limit)throw Error('Đã đạt giới hạn dịch trong ngày.');
 const batches=batchFields(input);const translated=new Map();
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),22000);
 try{for(let i=0;i<batches.length;i+=4){await Promise.all(batches.slice(i,i+4).map(async batch=>{const response=await fetchImpl('https://translation.googleapis.com/language/translate/v2',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':apiKey},body:JSON.stringify({q:batch.fields.map(f=>f.source),source:'vi',target:GOOGLE_TARGETS[lang],format:batch.format}),signal:controller.signal});if(!response.ok)throw Error('Google Translate chưa khả dụng.');const body=await response.json();const values=body.data?.translations;if(!Array.isArray(values)||values.length!==batch.fields.length||values.some(v=>typeof v.translatedText!=='string'||!v.translatedText.trim()))throw Error('Google Translate trả về dữ liệu không đầy đủ.');batch.fields.forEach((f,j)=>translated.set(f.format+'\0'+f.source,values[j].translatedText));}));}}finally{clearTimeout(timeout);controller.abort();}
 const result=fields.map(f=>({...f,translated:translated.get(f.format+'\0'+f.source)}));await store.set(key,JSON.stringify(result),{ex:604800});return {fields:result,cached:false};
}
