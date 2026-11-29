/**
 * Off-screen visual/paint optimization, independent from fetching media.
 * The near band is intentionally painted early to avoid blank frames during scroll.
 * Never remove content from the DOM, set aria-hidden or change display/height.
 */
export const VIEWPORT_BLOCK_SELECTOR = [
  'main > section:not(#home)', '#home .hero-content', '#home .hero-image',
  '.site-section-header', '.mobile-carousel__track > *', '.mobile-carousel__controls',
  '.blog-preview-cta', '.company-map-inner', '.footer-col', '.footer-bottom',
].join(',');

const sectionSelector = 'main > section:not(#home)';

export function revealViewportBlock(node) {
  if (!node) return;
  node.removeAttribute('data-viewport-away');
  node.removeAttribute('data-viewport-contained');
  node.style.removeProperty('--viewport-intrinsic-block');
}

function intrinsicBlockSize(node) {
  const css = getComputedStyle(node);
  const px = value => parseFloat(value) || 0;
  return Math.max(0, node.getBoundingClientRect().height - px(css.paddingTop) - px(css.paddingBottom) - px(css.borderTopWidth) - px(css.borderBottomWidth));
}

export function observeViewportBlocks(root, { margin = '180px 100px' } = {}) {
  if (!root || typeof IntersectionObserver === 'undefined') return () => {};
  let disposed = false;
  let frame = 0;
  let resizeTimer = 0;
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;
  const tracked = new Set();
  const supportsContainment = typeof CSS !== 'undefined' && CSS.supports('content-visibility', 'auto') && CSS.supports('contain-intrinsic-block-size', 'auto 100px');
  const supportsScrollMargin = 'scrollMargin' in IntersectionObserver.prototype;
  const observer = new IntersectionObserver(entries => {
    if (disposed) return;
    // Read all dimensions before writing attributes (one layout read pass).
    const changes = entries.filter(({ target }) => tracked.has(target)).map(({ target, isIntersecting }) => {
      const focused = target.contains(document.activeElement);
      // Old browsers cannot pre-reveal clipped horizontal cards. The scroller
      // already clips them visually; do not introduce a blank swipe on them.
      const track = target.parentElement?.closest('.mobile-carousel__track');
      const clipped = !supportsScrollMargin && track && track.scrollWidth > track.clientWidth + 2;
      const away = !isIntersecting && !focused && !clipped;
      const size = away && supportsContainment && target.matches(sectionSelector) && !target.hasAttribute('data-viewport-contained') ? intrinsicBlockSize(target) : null;
      return { target, away, size };
    });
    changes.forEach(({ target, away, size }) => {
      if (!away) { revealViewportBlock(target); return; }
      if (size != null && size > 0) {
        target.style.setProperty('--viewport-intrinsic-block', `${size}px`);
        target.setAttribute('data-viewport-contained', '');
      }
      target.setAttribute('data-viewport-away', '');
    });
  }, { rootMargin: margin, scrollMargin: '0px 160px', threshold: 0 });

  const scan = () => {
    if (disposed) return;
    const next = new Set(root.querySelectorAll(VIEWPORT_BLOCK_SELECTOR));
    for (const node of tracked) if (!next.has(node)) { observer.unobserve(node); revealViewportBlock(node); tracked.delete(node); }
    for (const node of next) if (!tracked.has(node)) { tracked.add(node); observer.observe(node); }
  };
  // Recalculate reserves on actual responsive/content changes, not typing ticks.
  const refresh = () => {
    if (disposed || frame) return;
    for (const node of tracked) revealViewportBlock(node);
    observer.disconnect(); observer.takeRecords(); tracked.clear();
    frame = requestAnimationFrame(() => { frame = 0; scan(); });
  };
  scan();
  const mutations = new MutationObserver(records => {
    if (records.some(record => !record.target.closest?.('.viewport-typing, .hero-typing-slot, .stat-number, .footer-stats') &&
      [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1))) refresh();
  });
  mutations.observe(root, { childList: true, subtree: true });
  // Mobile address-bar movement changes height on scroll. IO already tracks it;
  // only remeasure after a meaningful resize, and debounce expensive scans.
  const onResize = () => {
    const width = window.innerWidth, height = window.innerHeight;
    if (width === viewportWidth && Math.abs(height - viewportHeight) < 120) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      viewportWidth = window.innerWidth; viewportHeight = window.innerHeight; refresh();
    }, 140);
  };
  window.addEventListener('resize', onResize, { passive: true });
  document.fonts?.ready.then(refresh);
  document.fonts?.addEventListener?.('loadingdone', refresh);
  const onFocus = event => {
    // Keyboard navigation and find-in-page can reveal off-screen targets.
    for (let node = event.target; node && root.contains(node); node = node.parentElement) {
      if (tracked.has(node)) revealViewportBlock(node);
    }
  };
  root.addEventListener('focusin', onFocus);
  return () => {
    disposed = true;
    cancelAnimationFrame(frame); clearTimeout(resizeTimer); observer.disconnect(); mutations.disconnect();
    window.removeEventListener('resize', onResize);
    document.fonts?.removeEventListener?.('loadingdone', refresh);
    root.removeEventListener('focusin', onFocus);
    for (const node of tracked) revealViewportBlock(node);
    tracked.clear();
  };
}
