import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { buildLocalizedPath, parsePathname } from '../../i18n/localePaths.js';
import { useWebsiteData } from '../../hooks/useWebsiteData.js';
import { isPublicLanguage } from '../../../lib/translationConfig.js';
import { getSyncedLocale, setSyncedLocale } from '../../utils/localeSync.js';

/** Sync locale from URL prefix on load / navigation. */
export function LocaleBootstrap() {
  const { pathname }=useLocation();
  const admin=/^\/admin(?:\/|$)/i.test(pathname);
  useEffect(()=>{if(admin)document.documentElement.lang='vi';},[admin]);
  return admin?null:<PublicLocaleBootstrap/>;
}
function PublicLocaleBootstrap(){
  const { pathname, search, hash } = useLocation();
  const navigate=useNavigate();
  const {data,fromApi}=useWebsiteData();

  useEffect(() => {
    const { locale,pathWithoutLocale } = parsePathname(pathname);
    if(fromApi&&!isPublicLanguage(data,locale)){
      setSyncedLocale('vi');
      navigate(pathWithoutLocale+search+hash,{replace:true});
      return;
    }
    if (locale !== getSyncedLocale()) {
      setSyncedLocale(locale);
    }
  }, [pathname,search,hash,navigate,data,fromApi]);

  return null;
}

/** Keep URL prefix aligned when locale changes (e.g. language switcher). */
export function LocaleUrlSync() {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onLocaleChange = (e) => {
      if(/^\/admin(?:\/|$)/i.test(pathname))return;
      const nextLocale = e.detail;
      const { pathWithoutLocale } = parsePathname(pathname);
      const target = buildLocalizedPath(pathWithoutLocale, nextLocale);
      const current = `${pathname}${search}${hash}`;
      const desired = `${target}${search}${hash}`;
      if (current !== desired) {
        navigate(desired, { replace: true });
      }
    };

    window.addEventListener('app-locale-change', onLocaleChange);
    return () => window.removeEventListener('app-locale-change', onLocaleChange);
  }, [pathname, search, hash, navigate]);

  return null;
}
