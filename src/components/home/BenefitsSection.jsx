import { tSite } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import SectionHeading from '../common/SectionHeading.jsx';
import MobileCarousel from '../common/MobileCarousel.jsx';

export default function BenefitsSection({ benefits }) {
  const { locale } = useSiteLocale();

  return (
    <section id="benefits" className="benefits section section-alt">
      <div className="container">
        <SectionHeading
          typing
          badge={benefits?.badge || tSite(locale, 'benefits.badge')}
          title={benefits?.title || tSite(locale, 'benefits.title')}
          description={benefits?.description || tSite(locale, 'benefits.description')}
        />

        <MobileCarousel className="benefits-grid" label="Tại Sao Chọn Chúng Tôi">
          {(benefits?.items || []).map((benefit, index) => (
            <div key={index} className="benefit-card">
              <div className="benefit-icon">
                <i className={benefit.icon}></i>
              </div>
              <h3 className="benefit-title">{benefit.title}</h3>
              <p className="benefit-description">{benefit.description}</p>
            </div>
          ))}
        </MobileCarousel>
      </div>
    </section>
  );
}
