import {indexLocales} from './translationConfig.js';
import { buildPublicGraph } from './publicSchema.js';
import { localizeWebsiteData, localizeBlogPost } from '../src/utils/localizeData.js';
import { ALL_LOCALES } from './localePaths.js';
import { sitemapLocales } from './seoPolicy.js';
import { getDefaultLocaleContent } from '../src/i18n/defaultLocaleContent.js';
import { normalizeSiteOrigin, effectiveRobots, resolveCanonical, articleLocales, alternateLinks, hasNoindex, blogPageNumber, blogPagePath, BLOG_PAGE_SIZE, blogListingMeta } from './seoPolicy.js';
/**
 * Server-side SEO injection for Vercel middleware (crawler-first HTML).
 */

import { absUrl } from './absUrl.js';
import { normalizeBlogSlug } from './blogSlug.js';
import { formatRobotsMeta, formatPublicRobots, isIndexableBlogPost, isPublicBlogPost } from './formatRobotsMeta.js';
import {
  buildHreflangAlternates,
  buildLocalizedPath,
  parsePathname,
} from './localePaths.js';

const OG_LOCALE_MAP = {
  vi: 'vi_VN',
  en: 'en_US',
  zh: 'zh_CN',
  ja: 'ja_JP',
  ko: 'ko_KR',
};

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function mergePageMeta(site, page) {
  const merged = { ...(site || {}), ...(page || {}) };
  if (page?.title) merged.title = page.title;
  if (page?.description) merged.description = page.description;
  if (page?.keywords) merged.keywords = page.keywords;
  if (page?.ogImage) merged.ogImage = page.ogImage;
  if (page?.ogType) merged.ogType = page.ogType;
  if (page?.robots) merged.robots = page.robots;
  if (page?.canonicalUrl) merged.canonicalUrl = page.canonicalUrl;
  return merged;
}

function mergeCompanyIntoSeo(seo, company) {
  const merged = { ...(seo || {}) };
  const c = company || {};
  if (c.googleAnalytics?.trim()) merged.googleAnalyticsId = c.googleAnalytics.trim();
  return merged;
}

export function resolvePageSeo(data, pathname, requestOrigin = '', search = '') {
  if (!data) return null;

  const site = mergeCompanyIntoSeo(data.seo || {}, data.company);
  const seoPages = data.seoPages || {};
  const { locale, pathWithoutLocale } = parsePathname(pathname || '/');
  const canonicalPath = buildLocalizedPath(pathWithoutLocale, locale);
  const origin = normalizeSiteOrigin(site.siteUrl,requestOrigin);
  const defaults=locale==='vi'?{}:getDefaultLocaleContent(locale)||{};
  const localizedSite = { ...site,...defaults.seo,...data.i18n?.[locale]?.seo, canonicalUrl:'', language: locale };
  const pageMeta = key => {const base=seoPages[key]||{};const translated=locale==='vi'?{}:{...defaults.seoPages?.[key],...data.i18n?.[locale]?.seoPages?.[key]};return {...base,...translated, canonicalUrl: locale==='vi' ? (base.canonicalUrl || (key==='home'?site.canonicalUrl:'')) : '', robots:effectiveRobots(site.robots,base.robots)};};

  const localeFilter=(p,locales,override='')=>sitemapLocales(origin,p,indexLocales(data,locales),override,data.redirects);
  const shared={company:data.company,siteSeo:site};
  if (pathWithoutLocale === '/' || pathWithoutLocale === '') {
    return {
      ...mergePageMeta(localizedSite, pageMeta('home')), ...shared,
      alternateLocales:localeFilter('/',ALL_LOCALES,seoPages.home?.canonicalUrl||site.canonicalUrl),
      services:localizeWebsiteData(data,locale)?.services?.items||[],
      pathname: canonicalPath,
      pathWithoutLocale: '/',
      locale,
      post: null,
    };
  }

  if (pathWithoutLocale === '/blog') {
    const posts=(data.blog?.posts||[]).filter(isPublicBlogPost).sort((a,b)=>new Date(b.publishedAt||0)-new Date(a.publishedAt||0));
    const page=blogPageNumber(search);
    const total=Math.max(1,Math.ceil(posts.length/BLOG_PAGE_SIZE));
    const valid=page!==null&&page<=total;
    const blogFields={...data.blog,...defaults.blog,...data.i18n?.[locale]?.blog};
    const meta=mergePageMeta(localizedSite,blogListingMeta(pageMeta('blog'),blogFields,localizedSite));
    if(!valid)return {...meta,title:`${meta.title||'Blog'} | 404`,robots:'noindex, follow',canonicalUrl:'',pathname:canonicalPath,pathWithoutLocale:'/blog',locale,post:null,notFound:true};
    const listPath=blogPagePath(page);
    return {...meta,...shared,
      alternateLocales:localeFilter(listPath,ALL_LOCALES,page>1?'':seoPages.blog?.canonicalUrl),
      title:page>1?`${meta.title||'Blog'} | ${page}`:meta.title,
      canonicalUrl:page>1?absUrl(buildLocalizedPath(listPath,locale),origin):meta.canonicalUrl,
      pathname:buildLocalizedPath(listPath,locale),alternatePath:listPath,
      pathWithoutLocale:'/blog',locale,post:null,
      breadcrumbs:[{name:site.siteName||'Home',path:buildLocalizedPath('/',locale)},{name:blogFields.title||'Blog',path:buildLocalizedPath(listPath,locale)}],
      blogPosts:posts.slice((page-1)*BLOG_PAGE_SIZE,page*BLOG_PAGE_SIZE).map(p=>localizeBlogPost(p,locale)),blogTitle:blogFields.title,
    };
  }

  const blogCategoryMatch = pathWithoutLocale.match(/^\/blog\/category\/([^/]+)$/);
  if (blogCategoryMatch) {
    const blogListPath = buildLocalizedPath('/blog', locale);
    return {
      ...mergePageMeta(localizedSite, pageMeta('blog')),
      pathname: blogListPath,
      pathWithoutLocale: '/blog',
      locale,
      post: null,
      canonicalUrl: absUrl(blogListPath, origin),
    };
  }

  const blogMatch = pathWithoutLocale.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) {
    let slug; try {slug=decodeURIComponent(blogMatch[1]);} catch {slug='';}
    const normalizedSlug = normalizeBlogSlug(slug);
    let post = (data.blog?.posts || []).find(
      (p) => normalizeBlogSlug(p.slug) === normalizedSlug && isPublicBlogPost(p)
    );
    const locales=articleLocales(post);
    const contentLocale=locales.includes(locale)?locale:'vi';
    const postPath=post?`/blog/${encodeURIComponent(normalizeBlogSlug(post.slug))}`:pathWithoutLocale;
    const canonical = absUrl(buildLocalizedPath(postPath,contentLocale), origin);
    if(post&&contentLocale!=='vi'){const loc=post.locales?.[contentLocale]||{};post={...post,title:loc.title||post.title,excerpt:loc.excerpt||post.excerpt,content:loc.content||post.content,metaTitle:loc.metaTitle||loc.title||post.metaTitle,metaDescription:loc.metaDescription||loc.excerpt||post.metaDescription};}
    const blogListPath = buildLocalizedPath('/blog', locale);
    const homePath = buildLocalizedPath('/', locale);

    if (post) {
      return {
        ...mergePageMeta(localizedSite, {
          title: post.metaTitle || `${post.title} | ${site.siteName || 'Blog'}`,
          description: post.metaDescription || post.excerpt,
          keywords: [post.focusKeyword, ...(post.tags || [])].filter(Boolean).join(', '),
          ogImage: post.image || site.ogImage,
          ogType: 'article',
          canonicalUrl: canonical,
          robots: effectiveRobots(site.robots,post.robots),
        }),
        pathname: buildLocalizedPath(postPath,locale),
        pathWithoutLocale,
        locale,
        post,
        ...shared,
        alternateLocales:localeFilter(postPath,locales),
        contentLocale,
        breadcrumbs: [
          { name: site.siteName || 'Home', path: homePath },
          { name: data.blog?.title || 'Blog', path: blogListPath },
          { name: post.title, path: buildLocalizedPath(postPath,contentLocale) },
        ],
      };
    }

    return {
      ...mergePageMeta(localizedSite, {
        title: `${site.siteName || 'Blog'} | Not Found`,
        description: site.description,
        robots: 'noindex, follow',
        canonicalUrl: canonical,
      }),
      pathname: canonicalPath,
      pathWithoutLocale,
      locale,
      post: null,
    };
  }

  return {
    ...localizedSite,
    title:`404 | ${localizedSite.siteName||'Website'}`,
    pathname: canonicalPath,
    pathWithoutLocale,
    locale,
    robots: 'noindex, follow',
    post: null,
  };
}

function resolveCanonicalUrl(seo, path, origin) {
  return resolveCanonical(origin,path,seo.canonicalUrl);
}

export function buildSeoHeadInjection(pageSeo, siteSeo, origin, pathname = '/') {
  if (!pageSeo) return '';

  const seo = { ...(siteSeo || {}), ...pageSeo };
  const path = pageSeo.pathname || pathname || '/';
  const canonicalRaw = resolveCanonicalUrl(seo, path, origin);
  const canonical = escapeHtml(canonicalRaw);

  const title = escapeHtml(seo.title || 'Website');
  const description = escapeHtml(seo.description || '');
  const keywords = escapeHtml(seo.keywords || '');
  const author = escapeHtml(seo.author || '');
  const robots = escapeHtml(formatPublicRobots(seo.robots, 'index, follow'));
  const ogImage = escapeHtml(absUrl(seo.ogImage || '/img/logo.jpg', origin));
  const ogType = escapeHtml(seo.ogType || 'website');
  const siteName = escapeHtml(seo.siteName || '');
  const locale = OG_LOCALE_MAP[seo.language] || seo.locale || 'vi_VN';
  const lang = pageSeo.locale || seo.language || 'vi';
  const twitterCard = escapeHtml(seo.twitterCard || 'summary_large_image');
  const isArticle = seo.ogType === 'article' && pageSeo.post;

  const verification = seo.googleSiteVerification
    ? `    <meta name="google-site-verification" content="${escapeHtml(seo.googleSiteVerification)}" />`
    : '';

  const schema=buildPublicGraph({seo,siteSeo:pageSeo.siteSeo||siteSeo,origin,path,locale:lang,contentLocale:pageSeo.contentLocale||lang,post:pageSeo.post,posts:pageSeo.blogPosts||[],services:pageSeo.services||[],breadcrumbs:pageSeo.breadcrumbs||[],company:pageSeo.company,home:pageSeo.pathWithoutLocale==='/',listing:pageSeo.pathWithoutLocale==='/blog'});
  const articleMeta = isArticle
    ? [
        `    <meta property="article:published_time" content="${escapeHtml(pageSeo.post.publishedAt || '')}" />`,
        `    <meta property="article:modified_time" content="${escapeHtml(pageSeo.post.updatedAt || pageSeo.post.publishedAt || '')}" />`,
        `    <meta property="article:author" content="${escapeHtml(pageSeo.post.author || seo.author || '')}" />`,
        pageSeo.post.category
          ? `    <meta property="article:section" content="${escapeHtml(pageSeo.post.category)}" />`
          : '',
      ].filter(Boolean)
    : [];

  const innerPath = pageSeo.post ? `/blog/${encodeURIComponent(normalizeBlogSlug(pageSeo.post.slug))}` : pageSeo.alternatePath || pageSeo.pathWithoutLocale || path;
  const hreflangLinks = (hasNoindex(seo.robots)||canonicalRaw!==resolveCanonical(origin,path)?[]:alternateLinks(innerPath, origin, pageSeo.alternateLocales))
    .map(
      (alt) =>
        `    <link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}" data-seo-hreflang="1" />`
    )
    .join('\n');

  const ogLocaleAlts = (pageSeo.alternateLocales||ALL_LOCALES)
    .filter((l) => l !== (pageSeo.locale || lang))
    .map((l) => OG_LOCALE_MAP[l])
    .filter(Boolean)
    .map((loc) => `    <meta property="og:locale:alternate" content="${loc}" />`)
    .join('\n');

  return [
    `    <title>${title}</title>`,
    `    <meta name="description" content="${description}" />`,
    keywords ? `    <meta name="keywords" content="${keywords}" />` : '',
    author ? `    <meta name="author" content="${author}" />` : '',
    `    <meta name="robots" content="${robots}" data-seo-server="1"${pageSeo.previewDeployment ? ' data-seo-preview="1"' : ''} />`,
    verification,
    `    <link rel="canonical" href="${canonical}" />`,
    hreflangLinks,
    ogLocaleAlts,
    `    <meta property="og:title" content="${title}" />`,
    `    <meta property="og:description" content="${description}" />`,
    `    <meta property="og:type" content="${ogType}" />`,
    `    <meta property="og:url" content="${canonical}" />`,
    `    <meta property="og:image" content="${ogImage}" />`,
    `    <meta property="og:image:alt" content="${title}" />`,
    siteName ? `    <meta property="og:site_name" content="${siteName}" />` : '',
    `    <meta property="og:locale" content="${locale}" />`,
    ...articleMeta,
    `    <meta name="twitter:card" content="${twitterCard}" />`,
    `    <meta name="twitter:title" content="${title}" />`,
    `    <meta name="twitter:description" content="${description}" />`,
    `    <meta name="twitter:image" content="${ogImage}" />`,
    schema && !hasNoindex(seo.robots) ? `    <script id="server-seo-schema" type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
