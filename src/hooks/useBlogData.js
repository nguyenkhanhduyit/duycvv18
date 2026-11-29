import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useLocalizedWebsiteData } from './useLocalizedWebsiteData.js';
import { readBlogBootstrap } from '../utils/dataService.js';
import { localizeWebsiteData } from '../utils/localizeData.js';

export function useBlogData() {
  const result = useLocalizedWebsiteData();
  const { pathname, search } = useLocation();
  const snapshot = useMemo(() => {
    const raw = readBlogBootstrap(pathname, search);
    return raw ? localizeWebsiteData(raw, result.locale) : null;
  }, [pathname, search, result.locale]);
  const data = result.fromApi ? result.data : snapshot;
  return { ...result, data, loading: !data && result.loading, dataReady: Boolean(data) };
}
