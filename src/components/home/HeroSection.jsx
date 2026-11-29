import { brandGradient } from '../../../lib/brandColors.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLoopTyping } from '../../hooks/useLoopTyping.js';
import { getSiteI18nValue, tSite } from '../../i18n/siteI18n.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import { assetUrl } from '../../utils/assetUrl.js';

function StatCounter({ target }) {
  const ref = useRef(null);
  const number = Number(target);
  const [value, setValue] = useState(target);
  useEffect(() => {
    setValue(target);
    if (!Number.isFinite(number) || window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') return undefined;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const animate = now => {
        const t = Math.min(1, (now - start) / 650);
        setValue(t === 1 ? target : Math.round(number * (1 - (1 - t) ** 3)));
        if (t < 1) frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
    }, { threshold: .5 });
    if (ref.current) observer.observe(ref.current);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [target, number]);
  return <h3 className="stat-number" data-target={target} ref={ref} aria-label={String(target)}>{value}</h3>;
}

// Keep high-frequency typing updates local to the text, not the whole Hero.
function HeroTyping({ phrases }) {
  const ref = useRef(null);
  const typing = useLoopTyping(phrases, ref);
  return <span className="hero-typing-slot" ref={ref}>
    {phrases.map((phrase, index) => <span key={index} className="hero-typing-reserve" aria-hidden="true">{phrase}|</span>)}
    <span className="hero-typing-accessible">{phrases[0] || ''}</span>
    <span id="typed-text" className="typed-text" aria-hidden="true">{typing.text}{typing.active && <span className="typing-cursor">|</span>}</span>
  </span>;
}

export default function HeroSection({ hero, customTheme = false }) {
  const { locale } = useSiteLocale();
  const defaultTyped = getSiteI18nValue(locale, 'hero.typedTexts') || [];
  const configured = Array.isArray(hero?.typedTexts) ? hero.typedTexts.map(value => String(value ?? '').trim()).filter(Boolean) : [];
  const textKey = JSON.stringify(configured.length ? configured : defaultTyped);
  const phrases = useMemo(() => JSON.parse(textKey), [textKey]);

  const stats = hero?.stats || { projects: 50, satisfaction: 98, years: 2 };
  const statLabels = {
    projects: hero?.statLabels?.projects || tSite(locale, 'hero.statProjects'),
    satisfaction: hero?.statLabels?.satisfaction || tSite(locale, 'hero.statSatisfaction'),
    years: hero?.statLabels?.years || tSite(locale, 'hero.statYears'),
  };
  const profile = hero?.profile || {};

  return (
    <section id="home" className="hero">
      <div className="hero-background"></div>
      <div className="container hero-container">
        <div className="hero-content">
          <div className="hero-badge">
            <i className="fas fa-star"></i>
            <span>{hero?.badge || tSite(locale, 'hero.badge')}</span>
          </div>

          <h1 className="hero-title">
            {hero?.title1 || tSite(locale, 'hero.title1')}
            <br />
            <span className="gradient-text" style={!customTheme && hero?.titleGradient ? {backgroundImage:brandGradient(hero.titleGradient)} : undefined}>{hero?.title2 || tSite(locale, 'hero.title2')}</span>
          </h1>

          <p className="hero-subtitle">
            {hero?.subtitle || tSite(locale, 'hero.subtitle')}{' '}
            <HeroTyping phrases={phrases} />
          </p>

          <div className="hero-stats">
            <div className="stat-item">
              <StatCounter target={stats.projects} />
              <p className="stat-label">{statLabels.projects || tSite(locale, 'hero.statProjects')}</p>
            </div>
            <div className="stat-item stat-item--divider">
              <StatCounter target={stats.satisfaction} />
              <p className="stat-label">{statLabels.satisfaction || tSite(locale, 'hero.statSatisfaction')}</p>
            </div>
            <div className="stat-item stat-item--divider">
              <StatCounter target={stats.years} />
              <p className="stat-label">{statLabels.years || tSite(locale, 'hero.statYears')}</p>
            </div>
          </div>
        </div>

        <div className="hero-image">
          <div className="hero-profile">
            <div className="profile-img-wrapper">
              <img
                src={assetUrl(profile.image)}
                alt={tSite(locale, 'hero.profileAlt')}
                className="profile-img"
                fetchPriority="high"
                loading="eager"
                width="280"
                height="280"
              />
            </div>
            <div className="profile-info">
              <h3>{profile.title || tSite(locale, 'hero.profileTitle')}</h3>
              <p>{profile.experience || tSite(locale, 'hero.profileExperience')}</p>
              <div className="profile-badges">
                <span className="badge">
                  <i className="fab fa-google"></i> {tSite(locale, 'hero.googleCertified')}
                </span>
                <span className="badge">
                  <i className="fab fa-facebook"></i> {tSite(locale, 'hero.metaPartner')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
