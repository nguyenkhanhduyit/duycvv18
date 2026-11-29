/** Production-only protection against indexing seed content after an empty/misconfigured CMS. */
export function hasStoredCms(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) &&
    value.hero && typeof value.hero === 'object' &&
    (String(value.hero.title1 || '').trim() || String(value.hero.title2 || '').trim()));
}
export function requireStoredCms(value, env=process.env) {
  if (env.VERCEL_ENV === 'production' || env.VERCEL_ENV === 'preview') {
    if (!hasStoredCms(value)) throw new Error('CMS is not initialized');
  }
  return value;
}
