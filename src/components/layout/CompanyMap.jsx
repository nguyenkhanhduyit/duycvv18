import { useEffect, useRef, useState } from 'react';
import { tSite } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import { extractGoogleMapSrc } from '../../utils/seoUtils.js';
import { observeOnceNear } from '../../utils/nearViewportAssets.js';

export default function CompanyMap({ mapEmbed }) {
  const { locale } = useSiteLocale();
  const src = extractGoogleMapSrc(mapEmbed);
  const ref = useRef(null);
  const [ready, setReady] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (ready || !src || !ref.current || typeof IntersectionObserver === 'undefined') return undefined;
    const connection = navigator.connection;
    const constrained = connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '');
    return observeOnceNear(ref.current, () => setReady(true), { constrained });
  }, [ready, src]);
  if (!src) return null;

  return (
    <section className="company-map-section" aria-label={tSite(locale, 'map.ariaLabel')}>
      <div className="company-map-inner">
        <div ref={ref} className="company-map-wrap">
          {ready ? <iframe
            src={src}
            title={tSite(locale, 'map.iframeTitle')}
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          /> : <div className="company-map-placeholder" aria-hidden="true"><i className="fas fa-map-marker-alt" /></div>}
        </div>
      </div>
    </section>
  );
}
