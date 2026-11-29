const VISITOR_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const BLOG_SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,98}[a-z0-9])?$/;

export function isValidVisitorId(id) {
  return typeof id === 'string' && VISITOR_ID_RE.test(id);
}

export function isValidBlogSlug(slug) {
  return typeof slug === 'string' && slug.length <= 100 && BLOG_SLUG_RE.test(slug);
}
