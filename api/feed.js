import { requireStoredCms } from '../lib/publicReadiness.js';
import { normalizeSiteOrigin, sitemapLocales, verifiedLastmod } from '../lib/seoPolicy.js';
import { kv } from '@vercel/kv';
import { guardApiRequest } from '../lib/apiSecurity.js';
import { normalizeBlogSlug } from '../lib/blogSlug.js';
import { isIndexableBlogPost } from '../lib/formatRobotsMeta.js';

const DATA_KEY = 'website_data';

function getOrigin(req, seo) {

  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return normalizeSiteOrigin(seo?.siteUrl,process.env.SITE_URL,host?`${proto}://${host}`:'');
}

function escapeXml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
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
      console.warn('KV feed:', e.message);
      res.setHeader('Retry-After','120');return res.status(503).send('Feed temporarily unavailable');
    }

    const seo = data?.seo || {};
    const origin = getOrigin(req, seo);
    const siteName = escapeXml(seo.siteName || 'Blog');
    const description = escapeXml(seo.description || '');
    const siteRobots = seo.robots || 'index, follow';
    const posts = (data?.blog?.posts || [])
      .filter((p) => isIndexableBlogPost(p, siteRobots) && normalizeBlogSlug(p.slug) && sitemapLocales(origin,`/blog/${encodeURIComponent(normalizeBlogSlug(p.slug))}`,['vi'],'',data?.redirects).length)
      .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))
      .slice(0, 50);

    if(!origin)return res.status(503).send('Feed origin unavailable');
    const latest=posts.map(p=>p.updatedAt||p.publishedAt).filter(verifiedLastmod).sort((a,b)=>Date.parse(b)-Date.parse(a))[0];
    const items = posts
      .map((p) => {
        const slug = normalizeBlogSlug(p.slug);
        const link = `${origin}/blog/${encodeURIComponent(slug)}`;
        const pubDate = verifiedLastmod(p.publishedAt) ? new Date(p.publishedAt).toUTCString() : '';
        const content = escapeXml(p.excerpt || p.metaDescription || '');
        const author = escapeXml(p.author || seo.author || '');

        return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      ${pubDate ? `<pubDate>${pubDate}</pubDate>` : ''}
      <description>${content}</description>
      ${author?`<dc:creator>${author}</dc:creator>`:''}
      
    </item>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${siteName}</title>
    <link>${origin}/blog</link>
    <description>${description}</description>
    <language>vi</language>
    ${latest?`<lastBuildDate>${new Date(latest).toUTCString()}</lastBuildDate>`:''}
    <atom:link href="${origin}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, must-revalidate');
    return res.status(200).send(xml);
  } catch (err) {
    console.error('Feed error:', err);
    return res.status(500).send('Error generating feed');
  }
}
