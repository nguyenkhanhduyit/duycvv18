import { formatRobotsMeta, isPublicBlogPost } from './formatRobotsMeta.js';
import { blogPageNumber, blogPagePath } from './seoPolicy.js';
import { buildLocalizedPath, parsePathname } from './localePaths.js';

/** Public snapshot for immediate blog rendering; no private CMS fields or article bodies in list cards. */
const blogCard = post => {
  const { slug, title, excerpt, image, publishedAt, updatedAt, status, visible, featured, category, tags, focusKeyword, robots } = post;
  const locales = Object.fromEntries(Object.entries(post.locales || {}).map(([locale, value]) => [locale, { title:value?.title, excerpt:value?.excerpt, hasContent: Boolean(String(value?.content || '').trim()) }]));
  return { slug, title, excerpt, image, publishedAt, updatedAt, status, visible, featured, category, tags, focusKeyword, robots, locales, _summary: true };
};
function blogSnapshot(data, posts) {
  const keys = ['translation','services','footer','widgets','company','seo','seoPages','siteLock','redirects'];
  const base = Object.fromEntries(keys.filter(k => data[k] !== undefined).map(k => [k,data[k]]));
  const { posts: _allPosts, ...fields } = data.blog || {};
  const i18n = Object.fromEntries(Object.entries(data.i18n || {}).map(([locale, value]) => {
    const translated = Object.fromEntries(keys.filter(k => value?.[k] !== undefined).map(k => [k,value[k]]));
    const { posts: _translatedPosts, ...blogFields } = value?.blog || {};
    return [locale, { ...translated, blog:blogFields }];
  }));
  return { ...base, i18n, blog: { ...fields, posts } };
}
function bounded(value) { return JSON.stringify(value).length <= 240000 ? value : null; }
export function buildBlogListBootstrap(data, pathname, search = '', siteLock) {
  if (!data) return null;
  const page = blogPageNumber(search);
  if (page === null) return null;
  const { locale } = parsePathname(pathname);
  const snapshot = blogSnapshot(data, (data.blog?.posts || []).filter(isPublicBlogPost).map(blogCard));
  if (!snapshot) return null;
  snapshot.siteLock = siteLock || data.siteLock;
  return bounded({ type:'blog-list', path:buildLocalizedPath(blogPagePath(page), locale), data:snapshot });
}
export function buildBlogPostBootstrap(data, post, pathname = `/blog/${encodeURIComponent(post?.slug || '')}`, siteLock) {
  if (!data || !isPublicBlogPost(post)) return null;
  // Retain original VI data, so the client localizes only once.
  const original = (data.blog?.posts || []).find(p => p.slug === post.slug && isPublicBlogPost(p)) || post;
  const snapshot = blogSnapshot(data, [original, ...(data.blog?.posts || []).filter(p => p.slug !== original.slug && isPublicBlogPost(p)).map(blogCard)]);
  if (!snapshot) return null;
  snapshot.siteLock = siteLock || data.siteLock;
  const { locale, pathWithoutLocale } = parsePathname(pathname);
  return bounded({ type:'blog-post', path:buildLocalizedPath(pathWithoutLocale,locale), slug:original.slug, robots:formatRobotsMeta(original.robots,data.seo?.robots || 'index, follow'), data:snapshot });
}

export function serializePageBootstrap(bootstrap) {
  if (!bootstrap) return '';
  const json = JSON.stringify(bootstrap).replace(/</g, '\\u003c');
  return `<script id="page-data-bootstrap" type="application/json">${json}</script>`;
}

/** Small home snapshot; never serialize settings, drafts, media library or credentials. */
export function buildHomeBootstrap(data, pathname, siteLock) {
  if (!data) return null;
  const keys = ['translation','homeTheme', 'hero', 'services', 'benefits', 'portfolio', 'testimonials', 'footer', 'widgets', 'company', 'seo', 'seoPages', 'redirects'];
  const snapshot = Object.fromEntries(keys.filter(key => data[key] !== undefined).map(key => [key, data[key]]));
  const blog = data.blog || {};
  snapshot.blog = { ...blog, posts: (blog.posts || []).filter(post => isPublicBlogPost(post) && post.featured).slice(0, 3).map(blogCard) };
  snapshot.i18n = Object.fromEntries(Object.entries(data.i18n || {}).map(([locale, value]) => {
    const fields = Object.fromEntries(keys.filter(key => value?.[key] !== undefined).map(key => [key, value[key]]));
    const { posts, ...blogFields } = value?.blog || {};
    fields.blog = blogFields;
    return [locale, fields];
  }));
  snapshot.siteLock = siteLock;
  const result = { type: 'home', path: pathname.replace(/\/$/, '') || '/', data: snapshot };
  // Do not turn a large CMS into an oversized blocking HTML payload.
  return JSON.stringify(result).length <= 180000 ? result : null;
}
