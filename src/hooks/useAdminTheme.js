import { useCallback, useEffect, useState } from 'react';

/**
 * Theme quản trị: Light / Dark / System.
 * Lưu lựa chọn ở localStorage và áp dụng qua thuộc tính
 * `data-admin-theme` trên thẻ <html> để CSS trong
 * `admin-reference-layout.css` đảo bảng màu.
 */
const STORAGE_KEY = 'admin-theme';
const THEMES = ['light', 'dark', 'system'];

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && THEMES.includes(stored)) return stored;
  } catch {
    /* localStorage bị chặn -> dùng mặc định */
  }
  return 'light';
}

function resolveTheme(theme) {
  if (theme === 'system') {
    const prefersDark =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }
  return theme;
}

function applyTheme(theme) {
  const resolved = resolveTheme(theme);
  const root = document.documentElement;
  root.setAttribute('data-admin-theme', theme);
  root.setAttribute('data-admin-theme-resolved', resolved);
  root.classList.toggle('admin-dark', resolved === 'dark');
}

export function useAdminTheme() {
  const [theme, setThemeState] = useState(() => readStoredTheme());
  const [resolved, setResolved] = useState(() => resolveTheme(readStoredTheme()));

  /* Áp dụng theme lên DOM khi mount hoặc khi người dùng đổi. */
  useEffect(() => {
    applyTheme(theme);
    setResolved(resolveTheme(theme));
  }, [theme]);

  /* Với theme "system", theo dõi thay đổi của hệ điều hành. */
  useEffect(() => {
    if (theme !== 'system' || typeof window.matchMedia !== 'function') return undefined;

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      applyTheme('system');
      setResolved(resolveTheme('system'));
    };

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, [theme]);

  const setTheme = useCallback((next) => {
    if (!THEMES.includes(next)) return;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* bỏ qua lỗi storage */
    }
    setThemeState(next);
  }, []);

  return { theme, resolved, isDark: resolved === 'dark', setTheme };
}

export default useAdminTheme;
