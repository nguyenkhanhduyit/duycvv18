import TranslationStatus from './TranslationStatus.jsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { tSite } from '../../i18n/siteI18n.js';
import { parsePathname } from '../../i18n/localePaths.js';
import { useBuildLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { useMobileNav } from '../../hooks/useMobileNav.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';
import { useTheme } from '../../hooks/useTheme.js';
import SectionLink from './SectionLink.jsx';
import { HOME_SECTION_HASH_IDS, rememberHomeSection } from '../../utils/scrollToSection.js';
import SiteLocaleSwitcher from './SiteLocaleSwitcher.jsx';
import BrandIcon from '../BrandIcon.jsx';
import '../../styles/mobile-nav-luxury.css';

const NAV_LINK_DEFS = [
  { id: 'home', section: 'home', labelKey: 'nav.home' },
  { id: 'services', section: 'services', labelKey: 'nav.services' },
  { id: 'benefits', section: 'benefits', labelKey: 'nav.benefits' },
  { id: 'portfolio', section: 'portfolio', labelKey: 'nav.portfolio' },
  { id: 'testimonials', section: 'testimonials', labelKey: 'nav.testimonials' },
  { id: 'blog', isRoute: true, to: '/blog', labelKey: 'nav.blog' },
  { id: 'footer', section: 'footer', labelKey: 'nav.contact' },
];

function NavMenuLink({ link, toLocalized, isLinkActive, onNavigate, itemClassName = '', itemStyle }) {
  const className = `nav-link${isLinkActive(link) ? ' active' : ''}`;

  return (
    <li className={itemClassName || undefined} style={itemStyle}>
      {link.isRoute ? (
        <Link to={toLocalized(link.to)} className={className} aria-current={isLinkActive(link) ? 'page' : undefined} onClick={onNavigate}>
          {link.label}
        </Link>
      ) : (
        <SectionLink sectionId={link.section} className={className} aria-current={isLinkActive(link) ? 'location' : undefined} onAfterClick={onNavigate}>
          {link.label}
        </SectionLink>
      )}
    </li>
  );
}

export default function Header({ brandName = 'Nguyễn Khánh Duy', brandIcon = '', brandIconEnabled = true, variant = 'home' }) {
  useTheme();
  const { locale, uiRevision } = useSiteLocale();
  const toLocalized = useBuildLocalizedPath();
  const location = useLocation();
  const isMobileNav = useMobileNav();
  const { pathWithoutLocale } = parsePathname(location.pathname);
  const headerRef = useRef(null);
  const navMenuRef = useRef(null);
  const navToggleRef = useRef(null);
  const menuWasOpen = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const isHome = pathWithoutLocale === '/';

  const navLinks = useMemo(
    () =>
      NAV_LINK_DEFS.map((link) => ({
        ...link,
        label: tSite(locale, link.labelKey),
      })),
    [locale,uiRevision]
  );

  useEffect(() => {
    let sectionTimer = null;
    let frame = 0;

    const onScroll = () => {
      if (headerRef.current) {
        headerRef.current.classList.toggle('scrolled', window.scrollY > 50);
      }

      if (!isHome) return;

      let current = 'home';
      document.querySelectorAll('section[id], footer[id]').forEach((section) => {
        if (window.scrollY >= section.offsetTop - 200) {
          current = section.getAttribute('id');
        }
      });
      setActiveSection(current);

      if (sectionTimer) clearTimeout(sectionTimer);
      sectionTimer = setTimeout(() => {
        if (HOME_SECTION_HASH_IDS.has(current)) {
          rememberHomeSection(current);
        }
      }, 120);
    };

    const schedule = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; onScroll(); }); };
    window.addEventListener('scroll', schedule, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      if (sectionTimer) clearTimeout(sectionTimer);
    };
  }, [isHome]);

  useEffect(() => {
    if (!isMobileNav) setMenuOpen(false);
  }, [isMobileNav]);

  useEffect(() => {
    if (!isMobileNav || !menuOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.classList.add('nav-luxury-open');
    document.body.style.overflow = 'hidden';
    return () => { document.body.classList.remove('nav-luxury-open'); document.body.style.overflow = previous; };
  }, [isMobileNav, menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMobileNav || !menuOpen) {
      if (menuWasOpen.current && isMobileNav) navToggleRef.current?.focus({ preventScroll: true });
      menuWasOpen.current = false;
      return undefined;
    }
    menuWasOpen.current = true;
    const panel = navMenuRef.current;
    const getFocusable = () => Array.from(panel?.querySelectorAll('a[href], button:not([disabled])') || []);
    getFocusable()[0]?.focus({ preventScroll: true });
    const onKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); setMenuOpen(false); }
      if (event.key !== 'Tab') return;
      const nodes = [...getFocusable(), navToggleRef.current].filter(Boolean);
      const index = nodes.indexOf(document.activeElement);
      if (event.shiftKey && index <= 0) { event.preventDefault(); nodes.at(-1)?.focus(); }
      else if (!event.shiftKey && (index < 0 || index === nodes.length - 1)) { event.preventDefault(); nodes[0]?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isMobileNav, menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const isLinkActive = (link) => {
    if (link.id === 'blog') return pathWithoutLocale === '/blog' || pathWithoutLocale.startsWith('/blog/');
    if (!isHome) return false;
    if (link.isRoute) return false;
    return link.id === activeSection;
  };

  const linkProps = {
    navLinks,
    toLocalized,
    isLinkActive,
    onNavigate: closeMenu,
  };

  return (
    <header id="header" className={`header${variant !== 'home' ? ' header--inner' : ''}`} ref={headerRef}>
      {isMobileNav && menuOpen ? (
        <button
          type="button"
          className="nav-overlay"
          tabIndex={-1}
          aria-label={tSite(locale, 'common.closeMenu')}
          onClick={closeMenu}
        />
      ) : null}
      <nav className={`nav container${isMobileNav && menuOpen ? ' nav--menu-open' : ''}`}>
        <Link
          to={toLocalized('/')}
          className={`nav-brand${isMobileNav && menuOpen ? ' nav-brand--menu-hidden' : ''}`}
          onClick={closeMenu}
        >
          {brandIconEnabled && <BrandIcon image={brandIcon} alt={brandName} className="nav-brand-icon" loading="eager" />}
          <span>{brandName}</span>
        </Link>

        {isMobileNav ? (
          <ul
            className={`nav-menu nav-menu--luxury${menuOpen ? ' active' : ''}`}
            id="nav-menu"
            ref={navMenuRef}
            aria-hidden={!menuOpen}
            inert={!menuOpen}
          >
            <li className="nav-menu__luxury-head">
              <div className="nav-menu__luxury-brand">
                {brandIconEnabled && <span className="nav-menu__luxury-icon" aria-hidden="true">
                  <BrandIcon image={brandIcon} alt={brandName} />
                </span>}
                <span className="nav-menu__luxury-eyebrow nav-menu__luxury-eyebrow--solo">
                  <strong>{brandName}</strong><small>{tSite(locale, 'nav.menuEyebrow')}</small>
                </span>
              </div>
              <div className="nav-menu__luxury-line" aria-hidden="true" />
            </li>
            <li className="nav-menu__scroll" role="presentation">
              <ul className="nav-menu__list">
                {navLinks.map((link, index) => (
                  <NavMenuLink
                    key={link.id}
                    link={link}
                    {...linkProps}
                    itemClassName="nav-menu__item"
                    itemStyle={{ '--nav-item-i': index }}
                  />
                ))}
              </ul>
            </li>
            <li className="nav-menu__luxury-foot">
              {menuOpen && <SiteLocaleSwitcher />}
            </li>
          </ul>
        ) : (
          <ul className="nav-menu" id="nav-menu" ref={navMenuRef}>
            {navLinks.map((link) => (
              <NavMenuLink key={link.id} link={link} {...linkProps} />
            ))}
          </ul>
        )}

        <div className="nav-actions">
          {!(isMobileNav && menuOpen) ? <SiteLocaleSwitcher /> : null}
          {isMobileNav ? (
            <button
              className={`nav-toggle nav-toggle--luxury${menuOpen ? ' active' : ''}`}
              id="nav-toggle"
              aria-label={menuOpen ? tSite(locale, 'common.closeMenu') : tSite(locale, 'common.toggleNav')}
              aria-expanded={menuOpen}
              aria-controls="nav-menu"
              type="button"
              ref={navToggleRef}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span />
              <span />
              <span />
            </button>
          ) : null}
        </div>
      </nav>
      <TranslationStatus />
    </header>
  );
}
