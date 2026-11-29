import { useEffect } from 'react';

const SITE_THEME = 'luxury';

/** Public site uses luxury dark theme only (no light mode). */
export function useTheme() {
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', SITE_THEME);
    try { localStorage.setItem('theme', SITE_THEME); } catch { /* storage unavailable */ }
  }, []);

  return { theme: SITE_THEME };
}
