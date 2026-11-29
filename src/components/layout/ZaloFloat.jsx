import { tSite } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';

export default function ZaloFloat({ zaloLink = 'https://zalo.me/nguyenkhanhduyit' }) {
  const { locale } = useSiteLocale();

  return (
    <a
      href={zaloLink}
      className="zalo-float"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={tSite(locale, 'zalo.ariaLabel')}
    >
      <svg width="32" height="32" viewBox="0 0 32 32" fill="currentColor">
        <path d="M16 2C8.268 2 2 7.925 2 15.2c0 3.2 1.2 6.1 3.2 8.3L2 30l6.8-3.1c2.1 1.1 4.5 1.7 7.2 1.7 7.732 0 14-5.925 14-13.2S23.732 2 16 2zm0 24c-2.2 0-4.3-.5-6.2-1.4l-.4-.2-4.3 2 1.1-4.1-.3-.4C4.8 20.2 4 17.8 4 15.2 4 9.2 9.373 4.4 16 4.4S28 9.2 28 15.2 22.627 26 16 26z" />
      </svg>
      <span className="zalo-tooltip">{tSite(locale, 'zalo.tooltip')}</span>
    </a>
  );
}
