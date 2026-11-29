import {restrictToNoindex} from './lib/formatRobotsMeta.js';
import {automaticTranslation,isPublicLanguage} from './lib/translationConfig.js';
import { requireStoredCms } from './lib/publicReadiness.js';
import { hasNoindex } from './lib/seoPolicy.js';
import { normalizeBlogSlug } from './lib/blogSlug.js';
import { buildServerContent, injectServerContent } from './lib/serverContent.js';
import { normalizeSiteOrigin } from './lib/seoPolicy.js';
import { getDefaultWebsiteData, mergeWebsiteDataDefaults } from './lib/defaultWebsiteData.js';
import { kv } from '@vercel/kv';
import { buildGoogleVerificationMeta } from './lib/googleVerification.js';
import { buildLocalizedPath, parsePathname } from './lib/localePaths.js';
import { resolveGoogleVerificationFromData } from './lib/resolveGoogleVerification.js';
import { resolveRedirectTarget } from './lib/redirectMatch.js';
import { buildBlogPostBootstrap, buildBlogListBootstrap, buildHomeBootstrap, serializePageBootstrap } from './lib/pageBootstrap.js';
import { buildSeoHeadInjection, resolvePageSeo } from './lib/seoInjection.js';
import { checkRateLimit } from './lib/rateLimit.js';
import {
  getClientIpFromRequest,
  inspectWafRequest,
  SECURITY_HEADERS,
} from './lib/requestSecurity.js';
import {
  SITE_LOCK_DEFAULT,
  normalizeSiteLock,
} from './lib/siteLockStore.js';

const DATA_KEY = 'website_data';
const SITE_LOCK_KV_KEY = 'site_lock_state';

async function loadWebsiteData() {
  try {
    const data = await kv.get(DATA_KEY);
    const stored=requireStoredCms(typeof data === 'string' ? JSON.parse(data) : data);
    if (!stored) return getDefaultWebsiteData();
    return mergeWebsiteDataDefaults(stored);
  } catch (error) {
    console.error('SEO data read failed:',error.message);
    throw error;
  }
}

/**
 * Đọc site lock state từ KV riêng. Trả về default nếu KV lỗi.
 * Middleware dùng để block HTML ngay tại edge khi site đang khoá.
 */
async function loadSiteLockState() {
  try {
    const raw = await kv.get(SITE_LOCK_KV_KEY);
    if (!raw) return { ...SITE_LOCK_DEFAULT };
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return normalizeSiteLock(data);
  } catch {
    return { ...SITE_LOCK_DEFAULT };
  }
}

function getOrigin(request, seo) {
  return normalizeSiteOrigin(seo?.siteUrl,process.env.SITE_URL,new URL(request.url).origin);
}



function injectIntoHtml(html, { verification, seoBlock, pageBootstrap, htmlLang }) {
  let result = html;

  if (htmlLang) {
    if (/<html[^>]*\slang=/i.test(result)) {
      result = result.replace(/(<html[^>]*)\slang="[^"]*"/i, `$1 lang="${htmlLang}"`);
    } else {
      result = result.replace('<html', `<html lang="${htmlLang}"`);
    }
  }

  const seoBlockHasVerification =
    seoBlock && seoBlock.includes('name="google-site-verification"');

  if (verification && !seoBlockHasVerification) {
    const meta = buildGoogleVerificationMeta(verification);
    if (meta && !result.includes('name="google-site-verification"')) {
      if (result.includes('<!--google-site-verification-->')) {
        result = result.replace('<!--google-site-verification-->', meta);
      } else {
        result = result.replace('</head>', `    ${meta}\n</head>`);
      }
    }
  }

  if (result.includes('<!--google-site-verification-->')) {
    const hasVerification =
      (seoBlock && seoBlock.includes('name="google-site-verification"')) ||
      result.includes('name="google-site-verification"');
    if (hasVerification) {
      result = result.replace('<!--google-site-verification-->', '');
    }
  }

  if (pageBootstrap) {
    result = result.replace('</head>', () => `    ${pageBootstrap}\n</head>`);
  }

  if (seoBlock) {
    if (result.includes('<!--seo-injection-->') && result.includes('<!--end-seo-injection-->')) {
      result = result.replace(
        /<!--seo-injection-->[\s\S]*?<!--end-seo-injection-->/,
        () => `<!--seo-injection-->\n    ${seoBlock}\n    <!--end-seo-injection-->`
      );
    } else if (result.includes('<!--seo-injection-->')) {
      result = result.replace('<!--seo-injection-->', () => seoBlock);
    } else {
      result = result.replace(/<title>[^<]*<\/title>/i, () => seoBlock);
    }
  }

  return result;
}

async function fetchIndexHtml(request) {
  // Built alongside the Vite index, excluded from middleware and public indexing.
  // Never follow the /index.html -> / redirect back into this middleware.
  try {
    const response = await fetch(new URL('/assets/seo-shell.html', request.url), {
      headers: { Accept: 'text/html' }, redirect: 'error',
    });
    if (!response.ok || !String(response.headers.get('content-type')).includes('text/html')) return null;
    const html = await response.text();
    return html.includes('<!--seo-injection-->') && /<div\s+id=["']root["']\s*>/.test(html) ? html : null;
  } catch { return null; }
}

function buildFallbackPageSeo(pathname, seo) {
  const { locale, pathWithoutLocale } = parsePathname(pathname || '/');
  const isBlogArticle = /^\/blog\/[^/]+$/.test(pathWithoutLocale);
  return {
    pathname: buildLocalizedPath(pathWithoutLocale, locale),
    pathWithoutLocale,
    locale,
    title: seo?.title || seo?.siteName || 'Website',
    description: seo?.description || '',
    robots: isBlogArticle ? 'noindex, follow' : formatRobotsFallback(seo?.robots),
    post: null,
  };
}

function formatRobotsFallback(robots) {
  if (typeof robots === 'string' && robots.trim()) return robots.trim();
  return 'index, follow';
}

export const config = {
  matcher: ['/((?!assets/|img/|favicon.ico|robots.txt|manifest.webmanifest).*)'],
};

function blockedResponse(status, reason, retryAfterSec) {
  const extra = { 'Content-Type': 'text/plain; charset=utf-8' };
  if (retryAfterSec) extra['Retry-After'] = String(retryAfterSec);
  return new Response(reason, { status, headers: { ...SECURITY_HEADERS, ...extra } });
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Render HTML khoá trang ngay tại edge. Mesh gradient + 3D-style icon,
 * đồng bộ với overlay React phía client.
 */
export function buildLockedHtml(siteLock) {
 const title=escapeHtml(siteLock?.title||SITE_LOCK_DEFAULT.title),message=escapeHtml(siteLock?.message||SITE_LOCK_DEFAULT.message);
 return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title}</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:linear-gradient(145deg,#101827,#272d47);color:#f8fafc;font:16px/1.6 system-ui,sans-serif}.locked-card{width:min(100%,540px);padding:clamp(24px,5vw,48px);text-align:center;border:1px solid #526078;border-radius:24px;background:#202b40;box-shadow:0 12px 32px #0003}.locked-icon{display:grid;place-items:center;width:72px;height:72px;margin:0 auto 24px;border-radius:20px;background:#36435e;color:#f5d68d}h1{font-size:clamp(22px,4vw,32px);line-height:1.25;margin:0 0 16px;overflow-wrap:anywhere}p{margin:0;color:#d3dbe8;overflow-wrap:anywhere;white-space:pre-wrap}</style></head><body><main class="locked-card"><div class="locked-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg></div><h1>${title}</h1><p>${message}</p></main></body></html>`;
}

export default async function middleware(request) {
  const url = new URL(request.url);
  if(!['GET','HEAD'].includes(request.method)) return;
  const waf = inspectWafRequest(url);
  if (waf.block) {
    return blockedResponse(waf.status, waf.reason);
  }

  const { pathname } = url;

  if (pathname.startsWith('/api/') || (!/\.html?$/i.test(pathname) && /\.[a-zA-Z0-9]{2,10}$/.test(pathname))) {
    return;
  }

  const ip = getClientIpFromRequest(request);
  const rate = await checkRateLimit('html', ip);
  if (!rate.allowed) {
    return blockedResponse(rate.banned ? 403 : 429, rate.banned ? 'Forbidden' : 'Too Many Requests', rate.retryAfterSec);
  }

  const accept = request.headers.get('accept') || '*/*';
  if (!accept.includes('text/html') && !accept.includes('*/*')) {
    return;
  }

  if (/^\/admin(?:\/|$)/i.test(pathname)) {
    return;
  }

  // Site lock: nếu admin đã khoá trang → trả về HTML khoá ngay tại edge.
  // Tránh để client render xong rồi mới khoá (gây flash và lộ nội dung).
  const siteLock = await loadSiteLockState();
  if (siteLock?.enabled && !/^\/google[a-z0-9_-]+\.html$/i.test(pathname)) {
    const lockedHtml = buildLockedHtml(siteLock, request);
    return new Response(lockedHtml, {
      status: 503,
      headers: {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
        'Retry-After': '300',
        'X-Site-Lock': '1',
      },
    });
  }

  let data;
  try {data=await loadWebsiteData();} catch {return new Response('Website temporarily unavailable. Please try again.',{status:503,headers:{...SECURITY_HEADERS,'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Retry-After':'120'}});}
  const envVerification = process.env.GOOGLE_SITE_VERIFICATION || '';
  const verificationCode = resolveGoogleVerificationFromData(data, envVerification);

  const gscFile = data?.seo?.googleVerificationFile;
  if (gscFile?.name && /^google[a-z0-9_-]+\.html$/i.test(String(gscFile.name).replace(/^\//,''))) {
    const filePath = `/${String(gscFile.name).replace(/^\//, '')}`;
    if (pathname === filePath) {
      const content = `google-site-verification: ${filePath.replace(/^\//, '')}`;
      return new Response(content, {
        headers: {
          ...SECURITY_HEADERS,
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
          'X-Robots-Tag': 'noindex',
        },
      });
    }
  }

  if (/^\/google[a-z0-9_-]+\.html$/i.test(pathname)) return new Response('Not Found',{status:404,headers:{'X-Robots-Tag':'noindex','Cache-Control':'no-store'}});
  const cmsTarget=resolveRedirectTarget(request.url,data?.redirects);
  if(cmsTarget) return new Response(null,{status:301,headers:{...SECURITY_HEADERS,Location:cmsTarget,'Cache-Control':'no-store'}});
  const isGoogleVerifyHtml = /^\/google[a-z0-9_-]+\.html$/i.test(pathname);
  if (!isGoogleVerifyHtml && /\.[a-zA-Z0-9]{2,10}$/.test(pathname)) return;

  const legacyCategory=parsePathname(pathname);
  if(/^\/blog\/category\/[^/]+\/?$/.test(legacyCategory.pathWithoutLocale)){const loc=isPublicLanguage(data,legacyCategory.locale)?legacyCategory.locale:'vi';return Response.redirect(new URL(buildLocalizedPath('/blog',loc),request.url),301);}
  const seo = { ...(data?.seo || {}) };
  seo.siteUrl=getOrigin(request,seo);
  seo.googleSiteVerification = verificationCode || '';

  const origin = getOrigin(request, seo);
  data={...data,seo};
  const requestedLocale=parsePathname(pathname);
  const autoForeign=automaticTranslation(data)&&requestedLocale.locale!=='vi';
  if(requestedLocale.locale!=='vi'&&!isPublicLanguage(data,requestedLocale.locale)){const target=new URL(request.url);target.pathname=requestedLocale.pathWithoutLocale;return new Response(null,{status:302,headers:{...SECURITY_HEADERS,Location:target.href,'Cache-Control':'no-store'}});}
  let pageSeo = data
    ? resolvePageSeo(data, autoForeign?requestedLocale.pathWithoutLocale:pathname, origin, url.search)
    : buildFallbackPageSeo(pathname, seo);
  if(autoForeign&&pageSeo)pageSeo={...pageSeo,robots:restrictToNoindex(pageSeo.robots),alternateLocales:[],locale:'vi',contentLocale:'vi'};
  if(pageSeo&&!pageSeo.notFound&&!autoForeign){
    const parsed=parsePathname(pathname);let normalized='';
    if(pageSeo.post)normalized=buildLocalizedPath(`/blog/${encodeURIComponent(normalizeBlogSlug(pageSeo.post.slug))}`,pageSeo.contentLocale||parsed.locale);
    else if(parsed.pathWithoutLocale==='/'||parsed.pathWithoutLocale==='/blog')normalized=buildLocalizedPath(parsed.pathWithoutLocale,parsed.locale);
    const target=new URL(request.url);
    if(normalized)target.pathname=normalized;
    if(parsed.pathWithoutLocale==='/blog' && target.searchParams.getAll('page').length===1 && target.searchParams.get('page')==='1')target.searchParams.delete('page');
    if(target.href!==request.url)return new Response(null,{status:301,headers:{...SECURITY_HEADERS,Location:target.href,'Cache-Control':'no-store'}});
  }
  if(process.env.VERCEL_ENV==='preview' && pageSeo)pageSeo={...pageSeo,robots:restrictToNoindex(pageSeo.robots),previewDeployment:true};
  const seoBlock = pageSeo ? buildSeoHeadInjection(pageSeo, seo, origin, pathname) : '';

  if (!verificationCode && !seoBlock) {
    return;
  }

  const indexHtml = await fetchIndexHtml(request);
  if (!indexHtml) return new Response('Website temporarily unavailable',{status:503,headers:{...SECURITY_HEADERS,'Cache-Control':'no-store','Retry-After':'120','Content-Type':'text/plain; charset=utf-8'}});

  const pageBootstrap = pageSeo?.post
    ? serializePageBootstrap(buildBlogPostBootstrap(data, pageSeo.post, pathname, siteLock))
    : parsePathname(pathname).pathWithoutLocale === '/'
      ? serializePageBootstrap(buildHomeBootstrap(data, pathname, siteLock))
      : parsePathname(pathname).pathWithoutLocale === '/blog' && !pageSeo?.notFound
        ? serializePageBootstrap(buildBlogListBootstrap(data, pathname, url.search, siteLock)) : '';

  // For known CMS data, non-existent public routes must not respond HTTP 200.
  // Distinguish valid article routes from unpublished/missing slugs.
  const innerPath = parsePathname(pathname).pathWithoutLocale;
  const knownPublicPage = innerPath === '/' || innerPath === '/blog';
  const isExistingArticle = /^\/blog\/[^/]+$/.test(innerPath) && Boolean(pageSeo?.post);
  const notFound = Boolean(pageSeo?.notFound) || (Boolean(data) && !knownPublicPage && !isExistingArticle);

  const html = injectServerContent(injectIntoHtml(indexHtml, {
    verification: verificationCode,
    seoBlock,
    pageBootstrap,
    htmlLang: pageSeo?.contentLocale || pageSeo?.locale || 'vi',
  }), buildServerContent(data, {...pageSeo, notFound}, url.search));

  return new Response(html, {
    status: notFound ? 404 : 200,
    headers: {
      ...SECURITY_HEADERS,
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': notFound || process.env.VERCEL_ENV === 'preview' ? 'no-store' : 'public, max-age=0, must-revalidate',
      ...(notFound || process.env.VERCEL_ENV === 'preview' ? {'X-Robots-Tag':restrictToNoindex(pageSeo?.robots)} : hasNoindex(pageSeo?.robots)?{'X-Robots-Tag':pageSeo.robots}:{}),
    },
  });
}
