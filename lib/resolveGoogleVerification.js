import { extractGoogleVerification } from './googleVerification.js';
export function resolveGoogleVerificationFromData(data, envFallback = '') {
  const seo=data?.seo||{}, company=data?.company||{};
  return extractGoogleVerification(seo.googleSiteVerification) || extractGoogleVerification(company.googleWebmaster) || extractGoogleVerification(envFallback) || extractGoogleVerification(company.headJs,{metaOnly:true}) || extractGoogleVerification(seo.headScripts,{metaOnly:true}) || '';
}
