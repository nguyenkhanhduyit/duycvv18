import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useWebsiteData } from '../../hooks/useWebsiteData.js';
import { applySiteScripts, mergeCompanyIntoSeo } from '../../utils/seoUtils.js';

function ensureGoogleVerificationMeta(code) {
  if (!code || typeof document === 'undefined') return;
  const existing = document.querySelector('meta[name="google-site-verification"]');
  if (existing) {
    existing.setAttribute('content', code);
    return;
  }
  const meta = document.createElement('meta');
  meta.name = 'google-site-verification';
  meta.content = code;
  document.head.appendChild(meta);
}

/** Injects GA, GTM, Pixel, and custom Head/Body scripts once per session. */
export default function SiteIntegrations() {
  const { pathname } = useLocation();
  const { data } = useWebsiteData();
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    if (!data || isAdmin) return;
    const merged = mergeCompanyIntoSeo(data.seo || {}, data.company);
    if (merged.googleSiteVerification) {
      ensureGoogleVerificationMeta(merged.googleSiteVerification);
    }
    applySiteScripts(merged);
  }, [data, isAdmin]);

  return null;
}
