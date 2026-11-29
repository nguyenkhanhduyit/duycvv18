/** Preserve real src attributes and native lazy loading; only promote nearby assets. */
export function observeNearbyAssets(root, { constrained = false, margin = constrained ? '140px 0px' : '420px 100px' } = {}) {
  if (!root || typeof IntersectionObserver === 'undefined') return () => {};
  const seen = new WeakSet();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      if (!(constrained && target.tagName === 'IFRAME')) target.loading = 'eager';
      observer.unobserve(target);
    });
  }, { rootMargin: margin, scrollMargin: constrained ? '0px 80px' : '0px 240px', threshold: 0 });
  const scan = () => root.querySelectorAll('img[loading="lazy"], iframe[loading="lazy"]').forEach(node => {
    if (!seen.has(node)) { seen.add(node); observer.observe(node); }
  });
  scan();
  const mutations = new MutationObserver(records => {
    if (records.some(record => Array.from(record.addedNodes).some(node => node.nodeType === 1 && (node.matches?.('img,iframe') || node.querySelector?.('img,iframe'))))) scan();
  });
  mutations.observe(root, { childList: true, subtree: true });
  return () => { observer.disconnect(); mutations.disconnect(); };
}

/** Expensive embeds have no src at all until their reserved container is near. */
export function observeOnceNear(target, onNear, { constrained = false, margin = constrained ? '140px 0px' : '420px 0px' } = {}) {
  if (!target || typeof IntersectionObserver === 'undefined') {
    onNear();
    return () => {};
  }
  let active = true;
  const observer = new IntersectionObserver(entries => {
    if (!active || !entries.some(entry => entry.target === target && entry.isIntersecting)) return;
    active = false;
    observer.disconnect();
    onNear();
  }, { rootMargin: margin, threshold: 0 });
  observer.observe(target);
  return () => { active = false; observer.disconnect(); };
}
