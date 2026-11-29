/** Geometry shared by native scrolling, keyboard and the navigation indicators. */
export function readCarouselViewport(track, compact = false, narrow = window.matchMedia('(max-width: 768px)').matches) {
  const max = Math.max(0, track.scrollWidth - track.clientWidth);
  const overflow = max > 3;
  const end = track.scrollLeft >= max - 3;
  const start = track.scrollLeft <= 3;
  const left = track.getBoundingClientRect().left + parseFloat(getComputedStyle(track).paddingLeft || '0');
  let index = 0, distance = Infinity;
  Array.from(track.children).forEach((card, i) => {
    const delta = Math.abs(card.getBoundingClientRect().left - left);
    if (delta < distance) { distance = delta; index = i; }
  });
  if (!compact && overflow && end && narrow) index = Math.max(0, track.children.length - 1);
  return { index, overflow, start, end };
}

export function carouselTarget(track, index) {
  const card = track.children[Math.max(0, Math.min(track.children.length - 1, index))];
  if (!card) return 0;
  const left = track.scrollLeft + card.getBoundingClientRect().left - track.getBoundingClientRect().left - parseFloat(getComputedStyle(track).paddingLeft || '0');
  return Math.max(0, Math.min(track.scrollWidth - track.clientWidth, left));
}
