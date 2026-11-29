import {indexLocales} from '../../lib/translationConfig.js';
import { buildPublicGraph } from '../../lib/publicSchema.js';
import { sitemapLocales, blogPageNumber, blogPagePath, BLOG_PAGE_SIZE } from '../../lib/seoPolicy.js';
import { ALL_LOCALES, parsePathname } from '../../lib/localePaths.js';
import { isPublicBlogPost } from '../../lib/formatRobotsMeta.js';
import { useEffect, useLayoutEffect } from 'react';
import {
  applySeoToDocument,
  buildBreadcrumbSchema,
  getDefaultSeo,
  getSiteOrigin,
  mergeCompanyIntoSeo,
} from '../utils/seoUtils.js';
import { formatRobotsMeta, restrictToNoindex } from '../../lib/formatRobotsMeta.js';
import { generateBlogPostSchema } from '../utils/blogPostSchema.js';
import { articleLocales, articlePathForLocale, resolveCanonical, effectiveRobots, hasNoindex, blogListingMeta } from '../../lib/seoPolicy.js';

export function mergePageSeo(data, pageKey, locale = 'vi') {
  const site = data?.seo || {};
  const configured = data?.seoPages?.[pageKey] || {};
  const page = pageKey === 'blog' ? blogListingMeta(configured, data?.blog, site) : configured;
  const merged = getDefaultSeo(site);
  if (page.title) merged.title = page.title;
  if (page.description || pageKey === 'blog') merged.description = page.description;
  if (page.keywords) merged.keywords = page.keywords;
  if (page.ogImage) merged.ogImage = page.ogImage;
  merged.language = locale;
  merged.robots = effectiveRobots(site.robots,page.robots);
  merged.canonicalUrl = locale==='vi' ? (page.canonicalUrl || (pageKey==='home'?site.canonicalUrl:'')) : '';


  return mergeCompanyIntoSeo(merged, data?.company);
}

export function useSeo(seo, options = {}) {
  const { path = '/', ogType, schema, breadcrumbs, alternateLocales, data } = options;
  useEffect(() => {
    if (!seo) return;
    if(parsePathname(window.location.pathname).locale!=='vi'||seo.language!=='vi'){protectMachineTranslation(getSiteOrigin(seo),seo.robots,seo.canonicalUrl);return;}
    clearMachineTranslationProtection();
    const origin=getSiteOrigin(seo);
    const inner=parsePathname(path.split('?')[0]).pathWithoutLocale;
    const listing=inner==='/blog', home=inner==='/';
    const page=listing?(blogPageNumber(path.split('?')[1]||'')||1):1;
    const locale=seo.language||'vi';
    const override=home?(data?.seoPages?.home?.canonicalUrl||data?.seo?.canonicalUrl):listing&&page===1?data?.seoPages?.blog?.canonicalUrl:'';
    const locales=alternateLocales||(data?sitemapLocales(origin,listing?blogPagePath(page):inner,indexLocales(data,ALL_LOCALES),override,data.redirects):undefined);
    const posts=listing?(data?.blog?.posts||[]).filter(isPublicBlogPost).sort((a,b)=>new Date(b.publishedAt||0)-new Date(a.publishedAt||0)).slice((page-1)*BLOG_PAGE_SIZE,page*BLOG_PAGE_SIZE):[];
    const pageGraph=data&&schema!==false?buildPublicGraph({seo,siteSeo:data.seo||seo,origin,path,locale,home,listing,services:data.services?.items||[],posts,breadcrumbs:breadcrumbs||[],company:data.company}):undefined;
    applySeoToDocument(seo, { path, ogType, schema, breadcrumbs, alternateLocales:locales,pageGraph });
  }, [seo, path, ogType, schema, breadcrumbs, alternateLocales,data]);
}

export function useArticleSeo(post, siteSeo, company, locale = 'vi', blogMeta = {}) {
  const {
    slug: routeSlug,
    loading = false,
    dataReady = false,
    notFoundTitle,
    homePath,
    blogPath,
    blogTitle,
    categoryPath,
    categoryName,
    redirects,
    translation,
  } = blogMeta;

  useLayoutEffect(() => {
    if (loading || !dataReady) return;
    if(parsePathname(window.location.pathname).locale!=='vi'||locale!=='vi'){protectMachineTranslation(getSiteOrigin(siteSeo),effectiveRobots(siteSeo?.robots,post?.robots));return;}
    clearMachineTranslationProtection();

    const baseSeo = mergeCompanyIntoSeo(getDefaultSeo(siteSeo), company);
    const origin = getSiteOrigin(siteSeo);
    baseSeo.canonicalUrl = '';
    const slug = post?.slug || routeSlug;
    const path =
      typeof window !== 'undefined'
        ? window.location.pathname
        : slug
          ? `/blog/${encodeURIComponent(slug)}`
          : '/';

    if (!post) {
      applySeoToDocument(
        {
          ...baseSeo,
          title: `${notFoundTitle || 'Not Found'} | ${baseSeo.siteName || 'Blog'}`,
          description: baseSeo.description,
          language: locale,
          robots:'noindex, follow',
        },
        { path, ogType: 'website', schema: false }
      );
      return;
    }

    const locales=articleLocales(post);
    const contentLocale=locales.includes(locale)?locale:'vi';
    const canonicalPath=articlePathForLocale(post,contentLocale);
    const seo = {
      ...baseSeo,
      canonicalUrl:origin+canonicalPath,
      title: post.metaTitle || `${post.title} | ${baseSeo.siteName || 'Blog'}`,
      description: post.metaDescription || post.excerpt,
      keywords: [post.focusKeyword, ...(post.tags || [])].filter(Boolean).join(', '),
      ogImage: post.image || baseSeo.ogImage,
      ogType: 'article',
      language: contentLocale,
      robots: effectiveRobots(baseSeo.robots,post.robots),
    };

    const breadcrumbs = [
      { name: baseSeo.siteName || 'Home', path: homePath || '/' },
      { name: blogTitle || 'Blog', path: blogPath || '/blog' },
      ...(categoryPath && categoryName
        ? [{ name: categoryName, path: categoryPath }]
        : []),
      { name: post.title, path: canonicalPath },
    ];

    // Keep server-injected robots (index/noindex) — client must not downgrade during hydration.
    applySeoToDocument(seo, {
      path,
      ogType: 'article',
      schema: false,
      alternateLocales:sitemapLocales(origin,articlePathForLocale(post,'vi'),indexLocales({translation},locales),'',redirects),
      article: {
        publishedAt: post.publishedAt,
        updatedAt: post.updatedAt,
        author: post.author || baseSeo.author,
        category: post.category,
      },
    });

    if(hasNoindex(seo.robots)||document.querySelector('meta[name="robots"][data-seo-preview="1"]'))return;
    const schemaPayload=buildPublicGraph({seo,siteSeo:baseSeo,origin,path:canonicalPath,locale,contentLocale,post,breadcrumbs,company});

    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = 'article-schema';
    el.textContent = JSON.stringify(schemaPayload);
    document.head.appendChild(el);

    return () => {
      document.getElementById('article-schema')?.remove();
    };
  }, [
    post,
    siteSeo,
    company,
    locale,
    loading,
    dataReady,
    routeSlug,
    notFoundTitle,
    homePath,
    blogPath,
    blogTitle,
    redirects,translation,
  ]);
}

function protectMachineTranslation(origin,robots,override){const {pathWithoutLocale}=parsePathname(window.location.pathname);const canonical=new URL(pathWithoutLocale,origin||window.location.origin);const page=new URLSearchParams(window.location.search).get('page');if(pathWithoutLocale==='/blog'&&page&&page!=='1')canonical.searchParams.set('page',page);let meta=document.querySelector('meta[name="robots"]');if(!meta){meta=document.createElement('meta');meta.name='robots';document.head.append(meta);}meta.content=restrictToNoindex(robots);meta.dataset.machineTranslation='1';let link=document.querySelector('link[rel="canonical"]');if(!link){link=document.createElement('link');link.rel='canonical';document.head.append(link);}link.href=override?resolveCanonical(origin,canonical.pathname+canonical.search,override):canonical.href;document.querySelectorAll('link[hreflang],meta[property="og:locale:alternate"],#server-seo-schema,#schema-org-json,#article-schema').forEach(n=>n.remove());}
function clearMachineTranslationProtection(){const meta=document.querySelector('meta[data-machine-translation="1"]');if(meta)delete meta.dataset.machineTranslation;}
