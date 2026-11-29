import { useEffect, useState } from 'react';
import { tSite } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import { sanitizeHtml, isSafeContentUrl } from '../../utils/sanitizeHtml.js';
import {
  applyPosition,
  buildDefaultSocialItems,
  getSocialBarItems,
  parseHotlinePhones,
  shouldShowWidget,
  SOCIAL_ICONS,
} from '../../utils/widgets.js';

function HotlineWidget({ hotline, locale }) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [style, setStyle] = useState({});

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!shouldShowWidget({ desktop: hotline.desktop, mobile: hotline.mobile }, isMobile)) {
      setStyle({ display: 'none' });
      return;
    }

    const el = document.createElement('div');
    applyPosition(el, { desktop: hotline.desktop, mobile: hotline.mobile }, isMobile);
    setStyle({
      display: el.style.display || '',
      left: el.style.left || 'auto',
      right: el.style.right || 'auto',
      bottom: el.style.bottom || '40px',
    });
  }, [hotline, isMobile]);

  if (style.display === 'none') return null;

  const phones = parseHotlinePhones(hotline);
  if (!phones.length) return null;

  return (
    <div id="widget-hotline" className="widget-hotline" style={style}>
      {phones.map((num) => {
        const tel = num.replace(/\s/g, '');
        const title = (hotline.title || '').trim();
        const ariaLabel =
          title && title.toLowerCase() !== 'hotline'
            ? `${title}: ${num}`
            : `${tSite(locale, 'common.call')} ${num}`;
        return (
          <a
            key={num}
            className="widget-hotline-btn widget-hotline-btn--icon-only"
            href={`tel:${tel}`}
            aria-label={ariaLabel}
            title={num}
          >
            <span className="widget-hotline-icon">
              <i className="fas fa-phone-alt"></i>
            </span>
          </a>
        );
      })}
    </div>
  );
}

function SocialBarWidget({ socialBar, footer }) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [style, setStyle] = useState({});

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!shouldShowWidget({ desktop: socialBar.desktop, mobile: socialBar.mobile }, isMobile)) {
      setStyle({ display: 'none' });
      return;
    }

    const el = document.createElement('div');
    applyPosition(el, { desktop: socialBar.desktop, mobile: socialBar.mobile }, isMobile);
    setStyle({
      display: el.style.display || '',
      left: el.style.left || 'auto',
      right: el.style.right || 'auto',
      bottom: el.style.bottom || '40px',
    });
  }, [socialBar, isMobile]);

  if (style.display === 'none') return null;

  const items = getSocialBarItems(socialBar, footer);

  const iconSize = parseInt(socialBar.iconSize, 10) || 44;
  const gap = Number.isFinite(parseInt(socialBar.gap,10)) ? parseInt(socialBar.gap,10) : 8;
  const barRadius = socialBar.borderRadius || '1rem';
  const barPadding = Number.isFinite(parseInt(socialBar.padding,10)) ? parseInt(socialBar.padding,10) : 8;

  return (
    <div
      id="widget-social-bar"
      className="widget-social-bar widget-social-bar--luxury"
      style={{
        ...style,
        gap: `${gap}px`,
        padding: `${barPadding}px`,
        borderRadius: barRadius,
      }}
    >
      {items.map((item, index) => {
        if (!item.url) return null;
        const openNewTab = item.openNewTab !== false && item.url.startsWith('http');
        const type = item.type || 'custom';
        const imageUrl = item.image || '';
        const iconVisible = !imageUrl;
        return (
          <a
            key={`${type}-${index}`}
            className={`widget-social-btn widget-social-btn--${type}${imageUrl ? ' widget-social-btn--image' : ''}`}
            href={item.url}
            target={openNewTab ? '_blank' : '_self'}
            rel={openNewTab ? 'noopener noreferrer' : undefined}
            style={{
              width: `${iconSize}px`,
              height: `${iconSize}px`,
              fontSize: `${Math.round(iconSize * 0.45)}px`,
            }}
            aria-label={item.label || type}
            title={item.label || type}
          >
            {imageUrl ? (
              <img src={imageUrl} alt={item.label || type} className="widget-social-btn-img" loading="lazy" />
            ) : (
              <i className={item.icon || SOCIAL_ICONS[item.type] || 'fas fa-link'}></i>
            )}
          </a>
        );
      })}
    </div>
  );
}

function PopupWidget({ popup, locale }) {
  const [visible, setVisible] = useState(false);
  const key = 'widget_popup_seen';

  useEffect(() => {
    if (!popup?.enabled) return;
    if (!popup.repeat && sessionStorage.getItem(key)) return;
    requestAnimationFrame(() => setVisible(true));
  }, [popup]);

  if (!popup?.enabled || !visible) return null;

  const close = () => {
    setVisible(false);
    sessionStorage.setItem(key, '1');
  };

  const hasImage = !!popup.image;
  const hasLink = !!popup.link && isSafeContentUrl(popup.link);
  const hasTitle = !!popup.title;
  const hasContent = !!popup.content;

  return (
    <div
      id="widget-popup-overlay"
      className={`widget-popup-overlay vip-popup-overlay${visible ? ' active' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="widget-popup-title"
    >
      <div className="vip-popup">
        <div className="vip-popup__chrome" aria-hidden="true">
          <span className="vip-popup__dot" /><span className="vip-popup__dot" /><span className="vip-popup__dot" />
        </div>
        <button type="button" className="vip-popup__close" aria-label={tSite(locale, 'widgets.close')} onClick={close}>
          <i className="fas fa-times" />
        </button>

        {hasImage && (
          <div className="vip-popup__media">
            <img src={popup.image} alt={popup.title || ''} />
            <span className="vip-popup__gold-bar" aria-hidden="true" />
          </div>
        )}

        <div className="vip-popup__body">
          {hasTitle && (
            <h3 id="widget-popup-title" className="vip-popup__title" dangerouslySetInnerHTML={{ __html: sanitizeHtml(popup.title) }} />
          )}
          {hasContent && (
            <div
              className="vip-popup__content"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(String(popup.content || '').replace(/\n/g, '<br>')) }}
            />
          )}
          {hasLink && (
            <a href={popup.link} className="vip-popup__cta" target="_blank" rel="noopener noreferrer">
              <span className="vip-popup__cta-icon" aria-hidden="true">
                <i className="fas fa-crown" />
              </span>
              <span className="vip-popup__cta-text">{tSite(locale, 'widgets.details')}</span>
              <span className="vip-popup__cta-arrow" aria-hidden="true">
                <i className="fas fa-arrow-right" />
              </span>
              <span className="vip-popup__cta-shine" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default function WebsiteWidgets({ data }) {
  const { locale } = useSiteLocale();
  if (!data?.widgets) return null;
  const { hotline, socialBar, popup } = data.widgets;

  return (
    <>
      {hotline?.enabled ? <HotlineWidget hotline={hotline} locale={locale} /> : null}
      {socialBar?.enabled ? <SocialBarWidget socialBar={socialBar} footer={data.footer} /> : null}
      {popup?.enabled ? <PopupWidget popup={popup} locale={locale} /> : null}
    </>
  );
}
