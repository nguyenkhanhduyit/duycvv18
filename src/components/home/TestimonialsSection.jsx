import ViewportTyping from '../common/ViewportTyping.jsx';
import { tSite } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import SectionHeading from '../common/SectionHeading.jsx';
import MobileCarousel from '../common/MobileCarousel.jsx';
import { assetUrl } from '../../utils/assetUrl.js';

function TestimonialCard({ item, customerLabel }) {
  return (
    <article className="testimonial-card">
      <div className="testimonial-stars" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => <i key={index} className="testimonial-star" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" focusable="false"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" /></svg></i>)}
      </div>
      <p className="testimonial-text"><ViewportTyping key={item.text || ''} text={item.text || ''} /></p>
      <div className="testimonial-author">
        <div className="testimonial-avatar-wrap">
          <img
            src={assetUrl(item.avatar, '/img/customer/default.png')}
            alt={item.author || customerLabel}
            loading="lazy" decoding="async"
            width="88"
            height="88"
          />
        </div>
        <div>
          <h4>{item.author || customerLabel}</h4>
          <p>{item.role || ''}</p>
        </div>
      </div>
    </article>
  );
}

export default function TestimonialsSection({ testimonials }) {
  const { locale } = useSiteLocale();
  const customerLabel = tSite(locale, 'common.customer');
  const items = testimonials?.items || [];
  const count = items.length;

  return (
    <section id="testimonials" className="testimonials section section-alt">
      <div className="container">
        <SectionHeading
          typing
          badge={testimonials?.badge || tSite(locale, 'testimonials.badge')}
          title={testimonials?.title || tSite(locale, 'testimonials.title')}
          description={testimonials?.description || tSite(locale, 'testimonials.description')}
        />

        {!count ? (
          <div className="empty-state testimonials-empty">
            <div className="empty-state-icon"><i className="fas fa-comments" /></div>
            <h3 className="empty-state-title">{tSite(locale, 'testimonials.emptyTitle')}</h3>
            <p className="empty-state-text">{tSite(locale, 'testimonials.emptyText')}</p>
          </div>
        ) : (
          <MobileCarousel
            className={count > 3 ? 'testimonials-carousel' : `testimonials-static testimonials-static--${count}`}
            id="testimonials-grid"
            label="Đánh Giá Từ Khách Hàng"
          >
            {items.map((item, index) => (
              <TestimonialCard key={`${item.author}-${index}`} item={item} customerLabel={customerLabel} />
            ))}
          </MobileCarousel>
        )}
      </div>
    </section>
  );
}
