import { useEffect, useState } from 'react';
import { tSite } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';

export default function BackToTop() {
  const { locale } = useSiteLocale();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 500);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      id="back-to-top"
      className={`back-to-top${visible ? ' visible' : ''}`}
      aria-label={tSite(locale, 'common.backToTop')}
      type="button"
      onClick={scrollToTop}
    >
      <i className="fas fa-arrow-up"></i>
    </button>
  );
}
