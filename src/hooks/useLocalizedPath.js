import { useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteLocale } from './useSiteLocale.js';
import { buildLocalizedPath, parsePathname } from '../i18n/localePaths.js';

export function useLocalizedPath() {
  const { pathname } = useLocation();
  return useMemo(() => pathname || '/', [pathname]);
}

export function usePathWithoutLocale() {
  const { pathname } = useLocation();
  return useMemo(() => parsePathname(pathname).pathWithoutLocale, [pathname]);
}

export function useBuildLocalizedPath() {
  const { locale } = useSiteLocale();
  return useCallback((innerPath, loc = locale) => buildLocalizedPath(innerPath, loc), [locale]);
}
