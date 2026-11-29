import { buildPublicGraph } from '../../lib/publicSchema.js';
import { extractGoogleVerification } from '../../lib/googleVerification.js';
import { resolveGoogleVerificationFromData } from '../../lib/resolveGoogleVerification.js';
export { extractGoogleVerification };
import { normalizeSiteOrigin, resolveCanonical, alternateLinks, hasNoindex } from '../../lib/seoPolicy.js';
/**
 * SEO utilities — meta tags, schema.org, sitemap helpers
 */

import { buildHreflangAlternates, parsePathname } from '../../lib/localePaths.js';
import { getOgLocale, getHtmlLang } from '../i18n/localeConfig.js';
import { analyzeBlogSeo } from './blogSeoAnalysis.js';
import { absUrl } from '../../lib/absUrl.js';
import { formatRobotsMeta, formatPublicRobots, restrictToNoindex } from '../../lib/formatRobotsMeta.js';
import { slugify } from './slugify.js';

export { analyzeBlogSeo, slugify };

const DEFAULT_SEO = {
  title: 'Nguyễn Khánh Duy - Website & Marketing Consultant | Tăng Doanh Số Từ Digital',
  description:
    'Chuyên gia tư vấn Website & Marketing - Giúp doanh nghiệp tăng trưởng doanh số thông qua SEO, Social Media và Website chuyên nghiệp',
  keywords:
    'thiết kế website, SEO, social media marketing, tư vấn marketing, digital marketing',
  focusKeyword: 'tư vấn marketing digital',
  author: 'Nguyễn Khánh Duy',
  robots: 'index, follow',
  canonicalUrl: '',
  siteName: 'Nguyễn Khánh Duy - Digital Growth',
  siteUrl: '',
  locale: 'vi_VN',
  language: 'vi',
  ogImage: '/img/logo.jpg',
  ogType: 'website',
  twitterCard: 'summary_large_image',
  twitterSite: '',
  googleSiteVerification: '',
  googleAnalyticsId: '',
  googleTagManagerId: '',
  facebookPixelId: '',
  headScripts: '',
  bodyScripts: '',
  schema: {
    type: 'ProfessionalService',
    name: 'Nguyễn Khánh Duy',
    jobTitle: 'Website & Marketing Consultant',
    image: '/img/logo.jpg',
    telephone: '0332672619',
    email: 'nguyenkhanhduyit.nasani@gmail.com',
    address:
      'Lầu 1 Tòa nhà Saigon ICT, Lô 46 Công viên phần mềm Quang Trung, Phường Trung Mỹ Tây, TP Hồ Chí Minh, Việt Nam',
    url: '',
    sameAs: ['https://www.facebook.com'],
    priceRange: '$$',
    openingHours: 'Mo-Sa 08:00-20:00',
    geoLatitude: '10.8505',
    geoLongitude: '106.7717',
  },
  sitemap: { enabled: true, changefreq: 'weekly', priority: '1.0' },
};

export function isBlogArticlePath(pathname) {
  const path = pathname || '';
  return /^\/blog\/[^/]+/.test(parsePathname(path).pathWithoutLocale);
}

export function getSiteOrigin(seo) {
  return normalizeSiteOrigin(seo?.siteUrl,typeof window!=='undefined'?window.location?.origin:'');
}

export { absUrl };

function stripVerificationMetaFromHtml(html) {
  if (!html) return '';
  return html.replace(/<meta[^>]*google-site-verification[^>]*\/?>/gi, '').trim();
}

/** Merge company integrations (GA, GSC, scripts) into site SEO config. */
export function mergeCompanyIntoSeo(seo, company) {
  const merged = getDefaultSeo(seo);
  const c = company || {};

  const verification = resolveGoogleVerificationFromData({seo:merged,company:c});
  merged.googleSiteVerification = verification || '';

  if (c.googleAnalytics?.trim()) {
    merged.googleAnalyticsId = c.googleAnalytics.trim();
  }

  const headJs = stripVerificationMetaFromHtml(c.headJs);
  merged.headScripts = [merged.headScripts, headJs].filter((s) => s?.trim()).join('\n');
  merged.bodyScripts = [merged.bodyScripts, c.bodyJs].filter((s) => s?.trim()).join('\n');

  const schema = { ...(merged.schema || {}) };
  const phone = (c.phone || c.hotline || '').trim();
  if (phone) schema.telephone = phone;
  if (c.email?.trim()) schema.email = c.email.trim();
  if (c.address?.trim()) schema.address = c.address.trim();
  if (c.workingHours?.trim()) schema.openingHours = c.workingHours.trim();
  merged.schema = schema;

  return merged;
}

/** Parse Google Maps embed iframe and return safe src URL. */
export function extractGoogleMapSrc(embedHtml) {
  if (!embedHtml || typeof embedHtml !== 'string') return '';
  const match = embedHtml.match(/src=["']([^"']+)["']/i);
  const src = match?.[1]?.trim() || '';
  if (!src.includes('google.com/maps')) return '';
  return src;
}


export function getDefaultSeo(overrides) {
  const o = overrides && typeof overrides === 'object' ? overrides : {};
  return {
    ...DEFAULT_SEO,
    ...o,
    schema: { ...DEFAULT_SEO.schema, ...(o.schema || {}) },
    sitemap: { ...DEFAULT_SEO.sitemap, ...(o.sitemap || {}) },
  };
}

export function getSeoCharStatus(len, goodMax, warnMax) {
  if (len <= goodMax) return 'good';
  if (len <= warnMax) return 'warn';
  return 'bad';
}

function setMeta(name, content, attr = 'name') {
  if (!content && content !== '') return;
  let el = document.querySelector(`meta[${attr}="${name}"]:not([data-seo-multi])`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLinkRel(rel, href) {
  if (!href) return;
  let el = document.querySelector(`link[rel="${rel}"]:not([data-seo-hreflang])`);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  el.href = href;
}

function setHreflangLinks(pathname, origin, locales, noindex) {
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
  const { pathWithoutLocale } = parsePathname(pathname);
  const alts = noindex ? [] : alternateLinks(pathWithoutLocale, origin, locales);
  alts.forEach((alt) => {
    const el = document.createElement('link');
    el.rel = 'alternate';
    el.hreflang = alt.hreflang;
    el.href = alt.href;
    el.setAttribute('data-seo-hreflang', '1');
    document.head.appendChild(el);
  });
}

function injectScripts(html, target) {
  if (!html || !html.trim()) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  const parent = target === 'body' ? document.body : document.head;
  Array.from(wrap.childNodes).forEach((node) => {
    if (node.nodeType === 1) {
      if (node.tagName === 'SCRIPT') {
        const s = document.createElement('script');
        Array.from(node.attributes).forEach((a) => s.setAttribute(a.name, a.value));
        s.textContent = node.textContent;
        parent.appendChild(s);
      } else {
        parent.appendChild(node.cloneNode(true));
      }
    }
  });
}

export function buildWebSiteSchema(seo, origin, canonical) {
  const schema = seo.schema || {};
  const siteUrl = absUrl('/',origin);
  return {
    '@type': 'WebSite',
    '@id': `${absUrl('/',origin)}#website`,
    name: seo.siteName || schema.name,
    description: seo.description,
    url: siteUrl,
    inLanguage: seo.language || 'vi',
    publisher: {
      '@type': 'Organization',
      name: seo.siteName || schema.name,
      logo: {
        '@type': 'ImageObject',
        url: absUrl(seo.ogImage, origin),
      },
    },
  };
}

function buildMainEntitySchema(seo, opts, origin, canonical, ogImage) {
  const schema = seo.schema || {};
  const type = opts.schemaType || schema.type || 'ProfessionalService';
  const payload = {
    '@type': type,
    '@id': `${absUrl('/',origin)}#organization`,
    name: schema.name || seo.siteName,
    description: seo.description,
    image: absUrl(schema.image || ogImage, origin),
    url: absUrl('/',origin),
    telephone: schema.telephone,
    email: schema.email,
    address: schema.address
      ? { '@type': 'PostalAddress', streetAddress: schema.address }
      : undefined,
    priceRange: schema.priceRange,
    openingHours: schema.openingHours,
    sameAs: Array.isArray(schema.sameAs) ? schema.sameAs : [],
    geo:
      schema.geoLatitude && schema.geoLongitude
        ? {
            '@type': 'GeoCoordinates',
            latitude: schema.geoLatitude,
            longitude: schema.geoLongitude,
          }
        : undefined,
  };
  if (schema.jobTitle) payload.jobTitle = schema.jobTitle;
  return payload;
}

export function buildBreadcrumbSchema(items, origin) {
  if (!items?.length) return null;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absUrl(item.path, origin),
    })),
  };
}

export function applySchemaJsonLd(seo, opts, origin, canonical, ogImage) {
  const payload = opts.pageGraph || buildPublicGraph({seo,origin,path:canonical,locale:seo.language||'vi',breadcrumbs:opts.breadcrumbs||[]});

  let el = document.getElementById('schema-org-json');
  if (!el) {
    el = document.createElement('script');
    el.id = 'schema-org-json';
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(payload, null, 0);
}

function applyArticleOgMeta(article) {
  if (!article) return;
  setMeta('article:published_time', article.publishedAt, 'property');
  setMeta('article:modified_time', article.updatedAt || article.publishedAt, 'property');
  setMeta('article:author', article.author, 'property');
  if (article.category) setMeta('article:section', article.category, 'property');
}

export function applySiteScripts(seo) {
  if (!seo || typeof document === 'undefined') return;
  const merged = getDefaultSeo(seo);

  if (merged.googleAnalyticsId && !document.getElementById('ga4-script')) {
    const gid = merged.googleAnalyticsId.replace(/^G-?/, 'G-');
    const s = document.createElement('script');
    s.id = 'ga4-script';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${gid}`;
    document.head.appendChild(s);
    const inline = document.createElement('script');
    inline.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gid}');`;
    document.head.appendChild(inline);
  }

  if (merged.googleTagManagerId && !document.getElementById('gtm-script')) {
    const gtm = merged.googleTagManagerId;
    const s = document.createElement('script');
    s.id = 'gtm-script';
    s.textContent = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`;
    document.head.appendChild(s);
  }

  if (merged.facebookPixelId && !document.getElementById('fb-pixel-script')) {
    const pixelId = merged.facebookPixelId.replace(/\D/g, '');
    if (pixelId) {
      const s = document.createElement('script');
      s.id = 'fb-pixel-script';
      s.textContent = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');`;
      document.head.appendChild(s);
      const noscript = document.createElement('noscript');
      noscript.id = 'fb-pixel-noscript';
      noscript.innerHTML = `<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1" alt="" />`;
      document.body.appendChild(noscript);
    }
  }

  if (merged.headScripts) injectScripts(merged.headScripts, 'head');
  if (merged.bodyScripts) injectScripts(merged.bodyScripts, 'body');
}

export function applySeoToDocument(seo, opts = {}) {
  if (!seo || typeof document === 'undefined') return;

  const merged = getDefaultSeo(seo);
  const preview = !!document.querySelector('meta[name="robots"][data-seo-preview="1"]');
  if(preview) merged.robots=restrictToNoindex(merged.robots);
  const origin = getSiteOrigin(merged);
  const path = opts.path || window.location.pathname || '/';
  const skipRobots = opts.skipRobots;
  const canonical = resolveCanonical(origin,path,merged.canonicalUrl);
  // Replace the initial server graph instead of appending a competing graph.
  document.getElementById('server-seo-schema')?.remove();
  document.getElementById('schema-org-json')?.remove();
  document.getElementById('article-schema')?.remove();
  const ogImage = absUrl(merged.ogImage, origin);

  const lang = merged.language || 'vi';
  document.title = merged.title || document.title;
  document.documentElement.lang = getHtmlLang(lang);

  setMeta('description', merged.description);
  setMeta('keywords', merged.keywords);
  setMeta('author', merged.author);
  if (!skipRobots) {
    setMeta('robots',formatPublicRobots(merged.robots,'index, follow'));
  }
  if (merged.googleSiteVerification) {
    setMeta('google-site-verification', merged.googleSiteVerification);
  }

  setLinkRel('canonical', canonical);
  setHreflangLinks(path, origin, opts.alternateLocales, hasNoindex(merged.robots)||canonical!==resolveCanonical(origin,path));

  const ogType = opts.ogType || merged.ogType || 'website';
  setMeta('og:title', merged.title, 'property');
  setMeta('og:description', merged.description, 'property');
  setMeta('og:type', ogType, 'property');
  setMeta('og:url', canonical, 'property');
  setMeta('og:image', ogImage, 'property');
  document.querySelectorAll('meta[property="og:image:width"],meta[property="og:image:height"]').forEach(el=>el.remove());
  setMeta('og:image:alt', merged.title, 'property');
  setMeta('og:site_name', merged.siteName, 'property');
  setMeta('og:locale', getOgLocale(lang), 'property');
  document.querySelectorAll('meta[property="og:locale:alternate"]').forEach(el=>el.remove());
  for(const loc of opts.alternateLocales||[]){if(loc===lang)continue;const el=document.createElement('meta');el.setAttribute('property','og:locale:alternate');el.content=getOgLocale(loc);document.head.appendChild(el);}

  if (ogType !== 'article') document.querySelectorAll('meta[property^="article:"]').forEach(el=>el.remove());
  if (ogType === 'article' && opts.article) {
    applyArticleOgMeta(opts.article);
  }

  setMeta('twitter:card', merged.twitterCard);
  setMeta('twitter:title', merged.title);
  setMeta('twitter:description', merged.description);
  setMeta('twitter:image', ogImage);
  if (merged.twitterSite) setMeta('twitter:site', merged.twitterSite);

  if (opts.schema !== false && !hasNoindex(merged.robots)) {
    applySchemaJsonLd(merged, opts, origin, canonical, ogImage);
  }
}

export function buildArticleSchema(post, seo, origin, articlePath) {
  const path =
    articlePath ||
    (typeof window !== 'undefined' ? window.location.pathname : null) ||
    `/blog/${encodeURIComponent(post.slug)}`;
  const canonical = absUrl(path, origin);
  const siteName = seo.siteName || seo.schema?.name || 'Website';
  return {
    '@type': 'BlogPosting',
    '@id': `${canonical}#article`,
    headline: post.title || post.metaTitle,
    description: post.metaDescription || post.excerpt,
    image: [absUrl(post.image || seo.ogImage || '/img/logo.jpg', origin)],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: {
      '@type': 'Person',
      name: post.author || seo.author || siteName,
    },
    publisher: {
      '@type': 'Organization',
      name: siteName,
      logo: {
        '@type': 'ImageObject',
        url: absUrl(seo.ogImage || '/img/logo.jpg', origin),
      },
    },
    articleSection: post.category || 'Blog',
    keywords: [post.focusKeyword, ...(post.tags || [])].filter(Boolean).join(', '),
    inLanguage: seo.language || 'vi',
    isAccessibleForFree: true,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
  };
}

export function scoreBlogPost(post) {
  return analyzeBlogSeo(post, getSiteOrigin()).score;
}

const SeoUtils = {
  DEFAULT_SEO,
  getDefaultSeo,
  getSiteOrigin,
  absUrl,
  getSeoCharStatus,
  applySeoToDocument,
  applySiteScripts,
  applySchemaJsonLd,
  buildArticleSchema,
  slugify,
  scoreBlogPost,
  analyzeBlogSeo,
};

export default SeoUtils;
