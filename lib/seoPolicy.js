import { normalizeBlogSlug } from './blogSlug.js';
import { findRedirectRule, isSameRedirectUrl } from './redirectMatch.js';
import { absUrl } from './absUrl.js';
import { ALL_LOCALES, buildLocalizedPath } from './localePaths.js';
import { formatRobotsMeta } from './formatRobotsMeta.js';
export function normalizeSiteOrigin(...candidates) {
  for (const value of candidates) {
    try {
      const url=new URL(String(value||'').trim());
      if (!['http:','https:'].includes(url.protocol) || url.username || url.password) continue;
      // Match the permanent apex-to-www redirect in vercel.json.
      if (url.hostname==='nguyenkhanhduyit.site'||url.hostname==='www.nguyenkhanhduyit.site') return 'https://www.nguyenkhanhduyit.site';
      return url.origin;
    } catch { /* try the next configured value */ }
  }
  return '';
}
export function hasNoindex(value) {return /(?:^|[\s,])noindex(?:$|[\s,])/i.test(formatRobotsMeta(value));}
export function effectiveRobots(site,page) {
  const global=formatRobotsMeta(site), local=formatRobotsMeta(page,global);
  const parts=local.split(',').map(x=>x.trim()).filter(Boolean);
  for(const directive of global.split(',').map(x=>x.trim())){
    if(!/^(?:noindex|nofollow|nosnippet|noimageindex|noarchive|notranslate)$/i.test(directive))continue;
    if(!parts.some(x=>x.toLowerCase()===directive.toLowerCase()))parts.push(directive);
  }
  const blocked=new Set(parts.map(x=>x.toLowerCase()));
  return parts.filter(x=>!(x.toLowerCase()==='index'&&blocked.has('noindex'))&&!(x.toLowerCase()==='follow'&&blocked.has('nofollow'))).join(', ');
}
export function resolveCanonical(origin,path,override) {
  const defaultUrl=absUrl(path,origin);
  try {
    const url=new URL(override||defaultUrl,origin||undefined);
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password) return defaultUrl;
    url.hash='';
    if(url.hostname==='nguyenkhanhduyit.site'||url.hostname==='www.nguyenkhanhduyit.site'){url.protocol='https:';url.hostname='www.nguyenkhanhduyit.site';url.port='';}
    return url.href;
  } catch {return defaultUrl;}
}
export function articleLocales(post) {
  return ALL_LOCALES.filter(locale=>locale==='vi'||Boolean(String(post?.locales?.[locale]?.title||'').trim()&&(String(post?.locales?.[locale]?.content||'').trim()||(post?._summary === true && post?.locales?.[locale]?.hasContent === true))));
}
export function alternateLinks(path,origin,locales=ALL_LOCALES) {
  if(!origin||!locales.length)return [];
  return [...locales.map(locale=>({hreflang:locale,href:absUrl(buildLocalizedPath(path,locale),origin)})),{hreflang:'x-default',href:absUrl(buildLocalizedPath(path,locales.includes('vi')?'vi':locales[0]),origin)}];
}
export function escapeXml(value) {return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');}
export function verifiedLastmod(value) {
  if(!value||!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(String(value)))return '';
  const raw=String(value), day=raw.slice(0,10), calendar=new Date(day+'T00:00:00Z');
  if(!Number.isFinite(calendar.getTime())||calendar.toISOString().slice(0,10)!==day)return '';
  const d=new Date(raw);return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):'';
}
export const BLOG_PAGE_SIZE=9;
export function blogPageNumber(search) {
  const params=new URLSearchParams(search||'');
  if(params.getAll('page').length>1)return null;
  const raw=params.get('page');
  if(raw===null)return 1;
  if(!/^[1-9]\d*$/.test(raw))return null;
  const num=Number(raw);return Number.isSafeInteger(num)?num:null;
}
export function blogPagePath(page){return page>1?`/blog?page=${page}`:'/blog';}

/** Listing defaults must not copy the homepage title/description. Explicit CMS values win. */
export function blogListingMeta(page = {}, blog = {}, site = {}) {
  const clean = value => String(value ?? '').trim();
  const label = clean(blog.title) || 'Blog';
  const name = clean(site.siteName);
  const title = clean(page.title) || (name && !label.toLowerCase().includes(name.toLowerCase()) ? `${label} | ${name}` : label);
  return { ...page, title, description: clean(page.description) || clean(blog.description) };
}
export function articlePathForLocale(post, locale = 'vi') {
  return buildLocalizedPath(`/blog/${encodeURIComponent(normalizeBlogSlug(post?.slug))}`, articleLocales(post).includes(locale) ? locale : 'vi');
}

export function sitemapLocales(origin, path, locales, override, redirects) {
  return locales.filter(locale => {
    const localized=buildLocalizedPath(path,locale), url=resolveCanonical(origin,localized);
    if (resolveCanonical(origin,localized,locale==='vi'?override:'')!==url) return false;
    const redirect=findRedirectRule(localized,redirects);
    if (!redirect?.to) return true;
    try { return isSameRedirectUrl(url,new URL(redirect.to,url).href); } catch { return false; }
  });
}
