import { buildPublicGraph } from '../../lib/publicSchema.js';
import { absUrl, buildArticleSchema, getSiteOrigin } from './seoUtils.js';

export function generateBlogPostSchema(post, seo = {}, origin, articlePath) {
  const siteOrigin = origin || getSiteOrigin(seo);
  const path =
    articlePath ||
    (typeof window !== 'undefined' ? window.location.pathname : null) ||
    `/blog/${encodeURIComponent(post.slug || '')}`;
  return buildPublicGraph({seo,origin:siteOrigin,path,locale:seo.language||'vi',post:{...post,schemaJson:''}});
}

export function schemaToJson(post, seo, origin) {
  return JSON.stringify(generateBlogPostSchema(post, seo, origin), null, 2);
}
