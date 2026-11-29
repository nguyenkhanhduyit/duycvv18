/** Build absolute URL from origin + path (fixes /blog → origin/blog, not originblog). */
export function absUrl(path, origin) {
  if (!path) return (origin || '').replace(/\/$/, '') || '';
  if (/^https?:\/\//i.test(path)) return path;
  const base = (origin || '').replace(/\/$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}
