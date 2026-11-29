/** URL locale prefixes — vi has no prefix (default). */
import { LANGUAGE_CODES, MANUAL_LOCALES } from './languageCatalog.js';
export const PREFIXED_LOCALES = LANGUAGE_CODES.filter(code=>code!=='vi');
// SEO alternate candidates: only manually authored legacy locales.
export const ALL_LOCALES = MANUAL_LOCALES;

export function parsePathname(pathname) {
  const raw = pathname || '/';
  const path = raw.endsWith('/') && raw.length > 1 ? raw.replace(/\/$/, '') : raw;

  for (const loc of PREFIXED_LOCALES) {
    if (path === `/${loc}`) {
      return { locale: loc, pathWithoutLocale: '/' };
    }
    if (path.startsWith(`/${loc}/`)) {
      const rest = path.slice(loc.length + 1) || '/';
      return { locale: loc, pathWithoutLocale: rest.startsWith('/') ? rest : `/${rest}` };
    }
  }

  return { locale: 'vi', pathWithoutLocale: path || '/' };
}

export function buildLocalizedPath(pathWithoutLocale, locale = 'vi') {
  const inner = pathWithoutLocale || '/';
  const suffix = inner === '/' ? '' : inner;
  if (!locale || locale === 'vi') return suffix || '/';
  return `/${locale}${suffix}`;
}

export function isPublicHomePath(pathname) {
  const { pathWithoutLocale } = parsePathname(pathname);
  return pathWithoutLocale === '/';
}

export function buildHreflangAlternates(pathWithoutLocale, origin) {
  const base = (origin || '').replace(/\/$/, '');
  if (!base) return [];

  const links = ALL_LOCALES.map((locale) => ({
    hreflang: locale,
    href: `${base}${buildLocalizedPath(pathWithoutLocale, locale)}`,
  }));
  links.push({
    hreflang: 'x-default',
    href: `${base}${buildLocalizedPath(pathWithoutLocale, 'vi')}`,
  });
  return links;
}
