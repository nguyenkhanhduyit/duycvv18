import { normalizeBlogSlug } from './blogSlug.js';
import { articlePathForLocale, resolveCanonical } from './seoPolicy.js';
import { isPublicBlogPost } from './formatRobotsMeta.js';
import { safeImageUrl } from './socialLinks.js';
import { buildLocalizedPath } from './localePaths.js';

const clean=v=>typeof v==='string'?v.trim():'';
const absolute=(value,origin)=>{try{const url=new URL(value,origin);return value&&['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:undefined;}catch{return undefined;}};
const image=(value,origin)=>absolute(safeImageUrl(value),origin);
const knownTypes=new Set(['Organization','Person','ProfessionalService','LocalBusiness','Corporation']);
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(v)&&Number.isFinite(Date.parse(v))?v:undefined;
function sameAs(values){return [...new Set((Array.isArray(values)?values:[]).map(v=>absolute(v)).filter(v=>v&&new URL(v).pathname.replace(/\/+$/,'')!==''))];}
export function parseCustomArticleSchema(raw){
 if(!raw||typeof raw!=='string')return null;
 try{const obj=JSON.parse(raw);if(!obj||Array.isArray(obj)||typeof obj!=='object'||!['https://schema.org','http://schema.org','https://schema.org/'].includes(obj['@context']))return null;
  if(typeof obj['@type']==='string'||Array.isArray(obj['@graph'])&&obj['@graph'].length&&obj['@graph'].every(n=>n&&typeof n==='object'&&typeof n['@type']==='string'))return obj;
 }catch{}return null;
}
/** Shared public JSON-LD. No synthesized ratings, claims, reviews, prices or coordinates. */
export function buildPublicGraph({seo={},siteSeo=seo,origin,path='/',locale='vi',contentLocale=locale,post=null,posts=[],services=[],breadcrumbs=[],company={},home=false,listing=false}){
 const siteRoot=resolveCanonical(origin,'/'),canonical=resolveCanonical(origin,path,seo.canonicalUrl);
 const schema=siteSeo.schema||{}, name=clean(schema.name)||clean(siteSeo.siteName)||clean(seo.siteName);
 const entityId=siteRoot+'#organization',siteId=siteRoot+'#website',pageId=canonical+'#webpage';
 const configuredType=knownTypes.has(schema.type)?schema.type:'Organization';
 const entity={ '@type':configuredType,'@id':entityId,name:name||undefined,url:siteRoot,description:clean(siteSeo.description)||undefined,
  image:image(schema.image||siteSeo.ogImage,origin),telephone:clean(company.phone||company.hotline||schema.telephone)||undefined,email:clean(company.email||schema.email)||undefined,
  sameAs:sameAs(schema.sameAs), ...(configuredType==='Person'?{jobTitle:clean(schema.jobTitle)||undefined}:{logo:image(siteSeo.ogImage||schema.image,origin)}) };
 const addr=clean(company.address||schema.address);if(addr&&configuredType!=='Person')entity.address={'@type':'PostalAddress',streetAddress:addr};
 if(['ProfessionalService','LocalBusiness'].includes(configuredType)){if(clean(company.workingHours||schema.openingHours))entity.openingHours=clean(company.workingHours||schema.openingHours);if(clean(schema.priceRange))entity.priceRange=clean(schema.priceRange);}
 const website={'@type':'WebSite','@id':siteId,url:siteRoot,name:clean(siteSeo.siteName)||name||undefined,publisher:{'@id':entityId}};
 const page={'@type':listing?'CollectionPage':'WebPage','@id':pageId,url:canonical,name:clean(seo.title)||undefined,description:clean(seo.description)||undefined,inLanguage:contentLocale,isPartOf:{'@id':siteId},about:{'@id':entityId}};
 const graph=[website,entity,page];
 if(home){for(const [i,s] of services.entries()){if(!clean(s?.title))continue;graph.push({'@type':'Service','@id':canonical+'#service-'+(i+1),name:clean(s.title),description:clean(s.description)||undefined,provider:{'@id':entityId}});}}
 if(listing){const entries=posts.filter(isPublicBlogPost).filter(x=>normalizeBlogSlug(x.slug));const id=canonical+'#articles';if(entries.length){page.mainEntity={'@id':id};graph.push({'@type':'ItemList','@id':id,itemListElement:entries.map((p,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'BlogPosting',url:absolute(articlePathForLocale(p,locale),origin),headline:clean(p.title)||undefined}}))});}}
 if(post){const custom=contentLocale==='vi'?parseCustomArticleSchema(post.schemaJson):null;if(custom)return custom;const articleId=canonical+'#article';page.mainEntity={'@id':articleId};
  graph.push({'@type':'BlogPosting','@id':articleId,headline:clean(post.title)||undefined,description:clean(post.metaDescription||post.excerpt)||undefined,url:canonical,mainEntityOfPage:{'@id':pageId},isPartOf:{'@id':siteId},image:image(post.image,origin)?[image(post.image,origin)]:undefined,datePublished:date(post.publishedAt),dateModified:date(post.updatedAt||post.publishedAt),author:clean(post.author)?(configuredType==='Person'&&clean(post.author)===name?{'@id':entityId}:{'@type':'Person',name:clean(post.author)}):undefined,publisher:{'@id':entityId},articleSection:clean(post.category)||undefined,inLanguage:contentLocale,isAccessibleForFree:true});}
 if(breadcrumbs.length>1){const id=canonical+'#breadcrumb';page.breadcrumb={'@id':id};graph.push({'@type':'BreadcrumbList','@id':id,itemListElement:breadcrumbs.map((b,i)=>({'@type':'ListItem',position:i+1,name:clean(b.name),item:absolute(b.path,origin)}))});}
 return {'@context':'https://schema.org','@graph':graph};
}
