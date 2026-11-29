import { normalizeSocialList } from '../../../lib/socialLinks.js';
import { Link } from 'react-router-dom';
import { tSite } from '../../i18n/siteI18n.js';
import { useBuildLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import { useVisitorCounter } from '../../hooks/useVisitorCounter.js';
import SectionLink from './SectionLink.jsx';
import BrandIcon from '../BrandIcon.jsx';

export default function Footer({ footer, company, services, variant = 'full' }) {
  const { locale } = useSiteLocale();
  const toLocalized = useBuildLocalizedPath();
  const { onlineCount, totalCount } = useVisitorCounter(variant === 'full');
  const brandName = footer?.brandName || 'Nguyễn Khánh Duy';
  const brandIcon = footer?.brandIcon || '';
  const copyrightYear = String(footer?.copyrightYear || new Date().getFullYear()).trim();
  const phone = footer?.phone || company?.phone || company?.hotline || '033 267 2619';
  const email = footer?.email || company?.email || 'nguyenkhanhduyit.nasani@gmail.com';
  const address =
    footer?.address ||
    company?.address ||
    tSite(locale, 'footer.defaultAddress');
  const socials = normalizeSocialList(footer?.socials).filter(item=>item.enabled);
  const serviceLinks = (services?.items || []).slice(0, 4);

  return (
    <footer id="footer" className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-col">
            <div className="footer-brand">
              {footer?.brandIconEnabled !== false && <BrandIcon image={brandIcon} alt={brandName} className="footer-brand-icon" />}
              <span>{brandName}</span>
            </div>
            <p className="footer-description">
              {footer?.description || tSite(locale, 'footer.description')}
            </p>
            <div className="footer-social">
              {socials.map((item, index) => {
                const isImage = !!item.image;
                return (
                  <a key={index} href={item.url} target={item.openNewTab && item.url.startsWith('http') ? '_blank' : '_self'} rel="noopener noreferrer" aria-label={item.label || 'Social'}>
                    {isImage ? (
                      <img src={item.image} alt={item.label || ''} className="footer-social-img" loading="lazy" />
                    ) : (
                      <i className={item.icon || 'fas fa-link'} />
                    )}
                  </a>
                );
              })}
            </div>
          </div>

          <div className="footer-col">
            <h4 className="footer-title">{tSite(locale, 'footer.services')}</h4>
            <ul className="footer-links">
              {serviceLinks.map((item, index) => (
                <li key={index}>
                  <SectionLink sectionId="services">{item.title}</SectionLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-title">{tSite(locale, 'footer.company')}</h4>
            <ul className="footer-links">
              <li>
                <SectionLink sectionId="benefits">{tSite(locale, 'footer.about')}</SectionLink>
              </li>
              <li>
                <SectionLink sectionId="portfolio">{tSite(locale, 'footer.projects')}</SectionLink>
              </li>
              <li>
                <SectionLink sectionId="testimonials">{tSite(locale, 'footer.reviews')}</SectionLink>
              </li>
              <li>
                <Link to={toLocalized('/blog')}>{tSite(locale, 'nav.blog')}</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-title">{tSite(locale, 'footer.contact')}</h4>
            <ul className="footer-contact">
              <li>
                <i className="fas fa-phone" />
                <a href={`tel:${phone.replace(/\s+/g, '')}`} aria-label="Phone">
                  {phone}
                </a>
              </li>
              <li>
                <i className="fas fa-envelope" />
                <a href={`mailto:${email}`} aria-label="Email">
                  {email}
                </a>
              </li>
              <li>
                <i className="fas fa-map-marker-alt" />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Địa chỉ trên Google Maps"
                  title="Mở trong Google Maps"
                >
                  {address}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            &copy; {tSite(locale, 'footer.copyright')} {copyrightYear} {brandName}. {tSite(locale, 'footer.rights')}
          </p>
          <div className="footer-stats">
            <div className="visitor-stat">
              <i className="fas fa-users" />
              <span>
                {tSite(locale, 'footer.online')}: <strong id="online-count">{onlineCount}</strong>
              </span>
            </div>
            <div className="visitor-stat">
              <i className="fas fa-chart-line" />
              <span>
                {tSite(locale, 'footer.totalVisits')}: <strong id="total-count">{totalCount}</strong>
              </span>
            </div>
          </div>

        </div>
      </div>
    </footer>
  );
}
