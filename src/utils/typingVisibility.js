/** Watch the stable text container, including the clipping of mobile carousels.
 * Viewport optimization may skip layout in an ancestor. Re-arm IO after that
 * ancestor is revealed, so a stale off-screen observation cannot stall typing.
 */
export function observeTypingVisibility(target, onChange) {
  if (!target || typeof IntersectionObserver === 'undefined') return () => {};
  let disposed = false;
  let last = false;
  let blocked = !!target.closest('[data-viewport-away]');
  const publish = value => {
    if (!disposed && last !== value) { last = value; onChange(value); }
  };
  const observer = new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    if (!entry || disposed) return;
    publish(entry.isIntersecting && entry.intersectionRect.width > 0 && entry.intersectionRect.height > 0 && !target.closest('[data-viewport-away]'));
  }, { threshold: [0, .01] });
  observer.observe(target);
  const ancestors = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => {
    const next = !!target.closest('[data-viewport-away]');
    if (next === blocked || disposed) return;
    blocked = next;
    if (blocked) publish(false);
    else {
      observer.takeRecords();
      observer.unobserve(target);
      observer.observe(target);
    }
  });
  for (let node = target; ancestors && node; node = node.parentElement) {
    ancestors.observe(node, { attributes: true, attributeFilter: ['data-viewport-away'] });
  }
  return () => { disposed = true; observer.disconnect(); ancestors?.disconnect(); };
}
