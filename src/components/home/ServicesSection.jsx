import { tSite } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import SectionHeading from '../common/SectionHeading.jsx';
import MobileCarousel from '../common/MobileCarousel.jsx';

export default function ServicesSection({ services }) {
  const { locale } = useSiteLocale();

  return (
    <section id="services" className="services section">
      <div className="container">
        <SectionHeading
          typing
          badge={services?.badge || tSite(locale, 'services.badge')}
          title={services?.title || tSite(locale, 'services.title')}
          description={services?.description || tSite(locale, 'services.description')}
        />

        <MobileCarousel className="services-grid" label="Dịch Vụ Của Chúng Tôi">
          {(services?.items || []).map((service, index) => (
            <div key={index} className={`service-card${service.featured ? ' featured' : ''}`}>
              {service.featured ? (
                <div className="service-badge">{tSite(locale, 'services.featuredBadge')}</div>
              ) : null}
              <div className="service-icon">
                <i className={service.icon}></i>
              </div>
              <h3 className="service-title">{service.title}</h3>
              <p className="service-description">{service.description}</p>
              <ul className="service-features">
                {(service.features || []).map((feature, fi) => (
                  <li key={fi}>
                    <i className="fas fa-check"></i> {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </MobileCarousel>
      </div>
    </section>
  );
}
