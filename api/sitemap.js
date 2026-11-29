import {safeImageUrl} from '../lib/socialLinks.js';
import {indexLocales} from '../lib/translationConfig.js';
import { requireStoredCms } from '../lib/publicReadiness.js';
import { normalizeSiteOrigin, effectiveRobots, hasNoindex, resolveCanonical, articleLocales, alternateLinks, escapeXml, verifiedLastmod, sitemapLocales } from '../lib/seoPolicy.js';
import { getDefaultWebsiteData, mergeWebsiteDataDefaults } from '../lib/defaultWebsiteData.js';
import { kv } from '@vercel/kv';
import { guardApiRequest } from '../lib/apiSecurity.js';
import { normalizeBlogSlug } from '../lib/blogSlug.js';
import { isIndexableBlogPost } from '../lib/formatRobotsMeta.js';
import { ALL_LOCALES, buildHreflangAlternates, buildLocalizedPath } from '../lib/localePaths.js';

const DATA_KEY = 'website_data';

function getOrigin(req, seo) {

    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const proto = req.headers['x-forwarded-proto'] || 'https';
    return normalizeSiteOrigin(seo?.siteUrl,process.env.SITE_URL,host?`${proto}://${host}`:'');
}

function sitemapImage(value,origin){
    const safe=safeImageUrl(value);
    if(!safe)return '';
    try{const u=new URL(safe,origin+'/');return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}
}

function hreflangXml(origin, pathWithoutLocale, locales) {
    return alternateLinks(pathWithoutLocale, origin, locales)
        .map(
            (alt) =>
                `    <xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${escapeXml(alt.href)}" />`
        )
        .join('\n');
}

export default async function handler(req, res) {
    if (process.env.VERCEL_ENV === 'preview') res.setHeader('X-Robots-Tag','noindex');
    const guard = await guardApiRequest(req, res, {
        scope: 'api_read',
        methods: ['GET','HEAD'],
    });
    if (guard.handled) return;

    try {
        let data = null;
        try {
            const kvData = await kv.get(DATA_KEY);
            if (kvData) data = typeof kvData === 'string' ? JSON.parse(kvData) : kvData;
        requireStoredCms(data);
        } catch (e) {
            console.warn('KV sitemap:', e.message);
            res.setHeader('Retry-After','120');
            return res.status(503).send('Sitemap temporarily unavailable');
        }

        data=data?mergeWebsiteDataDefaults(data):getDefaultWebsiteData();
        const seo = data?.seo || {};
        if (seo.sitemap?.enabled === false) {
            return res.status(404).send('Sitemap disabled');
        }

        const origin = getOrigin(req, seo);
        const requestedFrequency = String(seo.sitemap?.changefreq || 'weekly');
        const changefreq = ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'].includes(requestedFrequency) ? requestedFrequency : 'weekly';
        if(!origin) return res.status(503).send('Sitemap origin unavailable');

        const ogImage = seo.ogImage || '/img/logo.jpg';
        const imageLoc = sitemapImage(ogImage,origin);

        const urls = [];
        const seen = new Set();

        const addUrl = (pathWithoutLocale, priority, lastmod, images = [], locales=ALL_LOCALES, override='') => {
            const validLocales=sitemapLocales(origin,pathWithoutLocale,indexLocales(data,locales),override,data.redirects);
            validLocales.forEach((locale) => {
                const loc=`${origin}${buildLocalizedPath(pathWithoutLocale, locale)}`;if(seen.has(loc))return;seen.add(loc);
                urls.push({
                    loc,
                    priority,
                    lastmod,
                    images: [...new Set(images.filter(Boolean))],
                    pathWithoutLocale,
                    locales:validLocales,
                });
            });
        };

        if(!hasNoindex(effectiveRobots(seo.robots,data.seoPages?.home?.robots)))addUrl('/', '1.0', '', [imageLoc], ALL_LOCALES,data.seoPages?.home?.canonicalUrl||seo.canonicalUrl);
        if(!hasNoindex(effectiveRobots(seo.robots,data.seoPages?.blog?.robots)))addUrl('/blog', '0.9', '', [imageLoc], ALL_LOCALES,data.seoPages?.blog?.canonicalUrl);

        const siteRobots = seo.robots || 'index, follow';
        const posts = (data?.blog?.posts || []).filter((p) => isIndexableBlogPost(p, siteRobots));
        posts.forEach((p) => {
            const slug = normalizeBlogSlug(p.slug);
            if (!slug) return;
            const postImage = p.image || '';
            const postImageAbs = sitemapImage(postImage,origin);
            addUrl(`/blog/${encodeURIComponent(slug)}`, '0.7', verifiedLastmod(p.updatedAt || p.publishedAt), postImageAbs ? [postImageAbs] : [], articleLocales(p));
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls
    .map((u) => {
        const imageTags = (u.images || [])
            .map((img) => `    <image:image><image:loc>${escapeXml(img)}</image:loc></image:image>`)
            .join('\n');
        const altTags = hreflangXml(origin, u.pathWithoutLocale, u.locales);
        return `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    ${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${changefreq}</changefreq>
    <priority>${u.priority}</priority>
${altTags}
${imageTags}
  </url>`;
    })
    .join('\n')}
</urlset>`;

        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, must-revalidate');
        return res.status(200).send(xml);
    } catch (err) {
        console.error('Sitemap error:', err);
        return res.status(500).send('Error generating sitemap');
    }
}
