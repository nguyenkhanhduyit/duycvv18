import { revealViewportBlock } from './viewportBlocks.js';

export const HOME_SECTION_HASH_IDS = new Set([
  'home',
  'services',
  'benefits',
  'portfolio',
  'testimonials',
  'footer',
  'blog-preview',
]);

const HOME_LAST_SECTION_KEY = 'home_last_section';

/** Remember scroll section for reload restore — does not change the URL. */
export function rememberHomeSection(sectionId) {
  if (typeof window === 'undefined' || !sectionId) return;
  if (!HOME_SECTION_HASH_IDS.has(sectionId)) return;

  try {
    sessionStorage.setItem(HOME_LAST_SECTION_KEY, sectionId === 'home' ? '' : sectionId);
  } catch {
    /* ignore */
  }
}

/** @deprecated Use rememberHomeSection — kept for existing imports. */
export const setHomeSectionHash = rememberHomeSection;

export function getHomeLastSection() {
  try {
    return sessionStorage.getItem(HOME_LAST_SECTION_KEY) || '';
  } catch {
    return '';
  }
}

export function scrollToSection(sectionId, { behavior = 'smooth' } = {}) {
  const el = document.getElementById(sectionId);
  if (!el) return false;

  revealViewportBlock(el);
  revealViewportBlock(el.querySelector('.site-section-header'));
  const headerHeight = document.getElementById('header')?.offsetHeight || 80;
  window.scrollTo({ top: el.offsetTop - headerHeight, behavior });
  return true;
}

export function scrollToSectionWhenReady(sectionId, onDone, { behavior = 'smooth' } = {}) {
  let attempts = 0;
  let timerId = null;

  const tryScroll = () => {
    if (scrollToSection(sectionId, { behavior })) {
      onDone?.();
      return;
    }
    if (attempts < 40) {
      attempts += 1;
      timerId = setTimeout(tryScroll, 100);
    }
  };

  timerId = setTimeout(tryScroll, 50);
  return () => {
    if (timerId) clearTimeout(timerId);
  };
}
