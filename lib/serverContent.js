import {verifiedLastmod} from './seoPolicy.js';
import { normalizeHomeTheme, homeThemeStyle } from './homeTheme.js';
import { localizeWebsiteData, localizeBlogPost } from '../src/utils/localizeData.js';
import { tSite } from '../src/i18n/siteI18n.js';
import { articlePathForLocale, articleLocales, blogPageNumber, blogPagePath, BLOG_PAGE_SIZE } from './seoPolicy.js';
import { buildLocalizedPath } from './localePaths.js';
import { isPublicBlogPost } from './formatRobotsMeta.js';
import { normalizeSocialList, safeImageUrl } from './socialLinks.js';

export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',hellip:'…',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',bull:'•',copy:'©'};
function decode(text){return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(all,k)=>{if(k[0]!=='#')return entities[k.toLowerCase()]??all;const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'�';});}
function safeHref(value, image=false){const s=String(value??'').trim();if(!s||/[\x00-\x20\\]/.test(s)||s.startsWith('//'))return '';if(s.startsWith('#'))return image?'':s;try{const u=new URL(s,'https://fallback.invalid/');if(u.username||u.password)return '';return ['https:','http:',...(!image?['mailto:','tel:']:[])].includes(u.protocol)?s:'';}catch{return '';}}
const a=(href,label)=>{const url=safeHref(href);return url?`<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`:escapeHtml(label);};
const img=(src,alt,critical=false,size)=>{const url=safeImageUrl(src)||safeHref(src,true);return url?`<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" ${critical?'loading="eager" fetchpriority="high"':'loading="lazy"'} decoding="async"${size?` width="${size[0]}" height="${size[1]}"`:""}>`:'';};
const p=value=>value?`<p>${escapeHtml(value)}</p>`:'';
const h=(n,value)=>value?`<h${n}>${escapeHtml(value)}</h${n}>`:'';
// This is a deliberately limited, safe reconstruction for the initial readable HTML.
// Never emit CMS markup or attributes verbatim. The client continues to use its DOM sanitizer.
const allowed=new Set('p br div span strong b em i u s small mark sup sub h2 h3 h4 h5 h6 blockquote pre code hr ul ol li a img figure figcaption section article dl dt dd caption table thead tbody tfoot tr th td details summary'.split(' '));
const dropped=new Set('script style iframe object embed form input button textarea select option svg math template link base meta noscript video audio head title'.split(' '));
const voids=new Set('br hr img input embed link base meta'.split(' '));
export function renderArticleFallback(input){
 const tokens=String(input??'').match(/<!--[\s\S]*?(?:-->|$)|<![^>]*>|<\/?[a-zA-Z][\w:-]*(?:"[^"]*"|'[^']*'|[^'"<>])*>|[^<]+|</g)||[];
 const stack=[], blocked=[];let out='';
 for(const token of tokens){
  if(token.startsWith('<!'))continue;
  const match=token.match(/^<(\/?)([a-z][\w:-]*)([\s\S]*)>$/i);
  if(!match){if(!blocked.length)out+=escapeHtml(decode(token));continue;}
  let [,closing,tag,attrs]=match;tag=tag.toLowerCase();
  if(blocked.length){if(closing&&tag===blocked.at(-1))blocked.pop();else if(!closing&&dropped.has(tag)&&!voids.has(tag)&&!['script','style','textarea','title'].includes(blocked.at(-1)))blocked.push(tag);continue;}
  if(dropped.has(tag)){if(!closing&&!voids.has(tag))blocked.push(tag);continue;}
  if(tag==='h1')tag='h2';if(!allowed.has(tag))continue;
  if(closing){const i=stack.lastIndexOf(tag);if(i>=0){while(stack.length>i)out+=`</${stack.pop()}>`;}continue;}
  const attributes=Object.create(null);for(const m of attrs.matchAll(/([^\s=/'"<>`]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]+))/g)){const k=m[1].toLowerCase();if(!Object.hasOwn(attributes,k))attributes[k]=decode(m[2]??m[3]??m[4]??'');}
  if(tag==='img'){out+=img(attributes.src,attributes.alt||'');continue;}
  if(tag==='a'){const href=safeHref(attributes.href);if(!href)continue;const rel=String(attributes.rel||'').split(/\s+/).filter(x=>['nofollow','sponsored','ugc'].includes(x.toLowerCase()));out+=`<a href="${escapeHtml(href)}"${rel.length?` rel="${escapeHtml(rel.join(' '))}"`:''}>`;}
  else out+=`<${tag}>`;
  if(!voids.has(tag))stack.push(tag);
 }
 while(stack.length)out+=`</${stack.pop()}>`;return out;
}
function section(id, data, body){return `<section id="${id}">${h(2,data?.title)}${p(data?.description)}<div class="server-grid">${body}</div></section>`;}
function card(post,locale,level=3){const href=articlePathForLocale(post,locale),translated=localizeBlogPost(post,locale);return `<article>${img(translated.image,translated.title,false,[600,400])}<h${level}>${a(href,translated.title)}</h${level}>${p(translated.excerpt)}</article>`;}
function footer(data,locale){
 const f=data.footer||{},c=data.company||{};const home=buildLocalizedPath('/',locale),blog=buildLocalizedPath('/blog',locale);
 const phone=f.phone||c.phone||c.hotline||'', email=f.email||c.email||'';
 return `<footer>${h(2,f.brandName)}${p(f.description)}${p(f.address||c.address)}<p>${a(phone?'tel:'+phone.replace(/\s+/g,''):'',phone)} ${a(email?'mailto:'+email:'',email)}</p><nav aria-label="Footer">${(data.services?.items||[]).slice(0,4).map(i=>a(home+'#services',i.title)).join(' · ')} · ${a(home+'#benefits',tSite(locale,'footer.about'))} · ${a(home+'#portfolio',tSite(locale,'footer.projects'))} · ${a(home+'#testimonials',tSite(locale,'footer.reviews'))} · ${a(blog,tSite(locale,'nav.blog'))}</nav><nav>${normalizeSocialList(f.socials).filter(x=>x.enabled).map(x=>a(x.url,x.label)).join(' · ')}</nav></footer>`;
}
export function buildServerContent(data,pageSeo,search=''){
 if(!data||!pageSeo)return '';const locale=pageSeo.locale||'vi';const localized=localizeWebsiteData(data,locale);const path=p=>buildLocalizedPath(p,locale);const home=pageSeo.pathWithoutLocale==='/';const blog=localized.blog||{};const brand=localized.footer?.brandName||localized.seo?.siteName||'';
 const nav=`<header><nav aria-label="Navigation">${a(path('/'),brand||tSite(locale,'common.home'))} · ${a(path('/')+'#services',tSite(locale,'nav.services'))} · ${a(path('/')+'#portfolio',tSite(locale,'nav.portfolio'))} · ${a(path('/blog'),tSite(locale,'nav.blog'))}</nav></header>`;
 let body='';
 if(pageSeo.notFound||(!home&&pageSeo.pathWithoutLocale!=='/blog'&&!pageSeo.post)){body=h(1,tSite(locale,'blog.notFound'))+p(tSite(locale,'blog.notFoundDesc'))+a(path('/blog'),tSite(locale,'blog.backBlog'));}
 else if(home){const hero=localized.hero||{};const services=localized.services||{},benefits=localized.benefits||{},portfolio=localized.portfolio||{},reviews=localized.testimonials||{};
  body=`<section id="home" class="server-hero"><div>${p(hero.badge)}${h(1,[hero.title1||tSite(locale,'hero.title1'),hero.title2||tSite(locale,'hero.title2')].join(' '))}${p([hero.subtitle,hero.typedTexts?.[0]].filter(Boolean).join(' '))}</div><div>${img(hero.profile?.image||'/img/logo.jpg',hero.profile?.title||brand,true,[280,280])}${p(hero.profile?.title)}${p(hero.profile?.experience)}</div><div class="server-stats">${['projects','satisfaction','years'].map(key=>hero.stats?.[key]!==undefined?`<p><strong>${escapeHtml(hero.stats[key])}</strong> ${escapeHtml(hero.statLabels?.[key]||'')}</p>`:'').join('')}</div></section>`;
  body+=section('services',services,(services.items||[]).map(i=>`<article>${h(3,i.title)}${p(i.description)}<ul>${(i.features||[]).map(f=>`<li>${escapeHtml(f)}</li>`).join('')}</ul></article>`).join(''));
  body+=section('benefits',benefits,(benefits.items||[]).map(i=>`<article>${h(3,i.title)}${p(i.description)}</article>`).join(''));
  // Match the initial desktop page (three projects); the interactive carousel exposes the rest.
  body+=section('portfolio',portfolio,(portfolio.items||[]).slice(0,3).map(i=>`<article>${img(i.image,i.title,false,[600,400])}${h(3,i.title)}${p(i.description)}${a(i.link,tSite(locale,'portfolio.viewWebsite'))}</article>`).join(''));
  body+=section('testimonials',reviews,(reviews.items||[]).map(i=>`<article><blockquote>${escapeHtml(i.text)}</blockquote>${p(i.author)}${p(i.role)}</article>`).join(''));
  const featured=(data.blog?.posts||[]).filter(x=>isPublicBlogPost(x)&&x.featured).slice(0,3);if(blog.showOnHome!==false&&featured.length)body+=section('blog-preview',blog,featured.map(x=>card(x,locale)).join('')+a(path('/blog'),blog.cta||tSite(locale,'blogPreview.cta')));
 }else if(pageSeo.post){const post=pageSeo.post;const original=(data.blog?.posts||[]).find(x=>x.slug===post.slug)||post;
  body=`<nav>${a(path('/'),brand)} / ${a(path('/blog'),blog.title||'Blog')}</nav><article lang="${escapeHtml(pageSeo.contentLocale||locale)}">${h(1,post.title)}${p(post.author)}${post.publishedAt&&verifiedLastmod(post.publishedAt)?`<time datetime="${escapeHtml(post.publishedAt)}">${escapeHtml(verifiedLastmod(post.publishedAt))}</time>`:''}${post.updatedAt&&verifiedLastmod(post.updatedAt)&&verifiedLastmod(post.updatedAt)!==verifiedLastmod(post.publishedAt)?`<time datetime="${escapeHtml(post.updatedAt)}">${escapeHtml(verifiedLastmod(post.updatedAt))}</time>`:''}${img(post.image,post.title,true,[1200,630])}<div class="server-article">${renderArticleFallback(post.content||post.excerpt)}</div></article>`;
  const related=(data.blog?.posts||[]).filter(x=>isPublicBlogPost(x)&&x.slug!==original.slug&&(x.tags||[]).some(t=>(original.tags||[]).includes(t))).slice(0,3);if(related.length)body+=section('related',{title:tSite(locale,'blog.related')},related.map(x=>card(x,locale)).join(''));
 }else{const posts=pageSeo.blogPosts||[],page=blogPageNumber(search)||1,total=Math.max(1,Math.ceil((data.blog?.posts||[]).filter(isPublicBlogPost).length/BLOG_PAGE_SIZE));body=h(1,blog.title||'Blog')+p(blog.description)+'<div class="server-grid">'+posts.map(x=>card(x,locale,2)).join('')+'</div>';if(total>1)body+=`<nav aria-label="Pagination">${page>1?a(path(blogPagePath(page-1)),'‹ '+(page-1)):''} ${page<total?a(path(blogPagePath(page+1)),(page+1)+' ›'):''}</nav>`;}
 const theme=home?homeThemeStyle(normalizeHomeTheme(data.homeTheme,data.hero?.titleGradient)):undefined;
 const style=theme?` style="${escapeHtml(Object.entries(theme).map(([k,v])=>`${k}:${v}`).join(';'))}"`:'';
 return `<div class="server-readable"${style}>${nav}<main id="main-content">${body}</main>${footer(localized,locale)}</div>`;
}
export function injectServerContent(html,content){return content?html.replace(/<div\s+id=["']root["']\s*>\s*<\/div>/i,()=>`<div id="root">${content}</div>`):html;}
