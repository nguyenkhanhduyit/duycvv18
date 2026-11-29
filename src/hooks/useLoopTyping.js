import { useEffect, useMemo, useState } from 'react';
import { advanceTyping, initialTypingState, splitGraphemes, typingTick } from '../utils/typingCycle.js';
import { observeTypingVisibility } from '../utils/typingVisibility.js';

const motionQuery = '(prefers-reduced-motion: reduce)';
const reduceMotion = () => typeof window === 'undefined' || window.matchMedia(motionQuery).matches || typeof IntersectionObserver === 'undefined';

/** Pauses only off-screen or in a hidden tab. Pointer hover never stops typing. */
export function useLoopTyping(phrases, ref) {
  const key = JSON.stringify(phrases.map(value => String(value ?? '')).filter(value => value.trim()));
  const letters = useMemo(() => JSON.parse(key).map(splitGraphemes), [key]);
  const lengths = useMemo(() => letters.map(value => value.length), [letters]);
  const [cycle, setCycle] = useState(() => ({ key, ...initialTypingState() }));
  const state = cycle.key === key ? cycle : { key, ...initialTypingState() };
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(reduceMotion);
  const [tabActive, setTabActive] = useState(() => typeof document === 'undefined' || !document.hidden);

  useEffect(() => {
    const media = window.matchMedia(motionQuery);
    const sync = () => setReduced(reduceMotion());
    const tab = () => setTabActive(!document.hidden);
    sync(); tab();
    if (media.addEventListener) media.addEventListener('change', sync);
    else media.addListener?.(sync);
    document.addEventListener('visibilitychange', tab);
    return () => {
      if (media.removeEventListener) media.removeEventListener('change', sync);
      else media.removeListener?.(sync);
      document.removeEventListener('visibilitychange', tab);
    };
  }, []);

  useEffect(() => observeTypingVisibility(ref.current, setVisible), [ref]);

  useEffect(() => {
    if (cycle.key !== key) setCycle({ key, ...initialTypingState() });
  }, [key, cycle.key]);

  useEffect(() => {
    if (cycle.key !== key || reduced || !visible || !tabActive || !lengths.length) return undefined;
    const { delay, steps } = typingTick(cycle, lengths);
    const timer = setTimeout(() => setCycle(current => current.key === key ? { key, ...advanceTyping(current, lengths, steps) } : current), delay);
    return () => clearTimeout(timer);
  }, [cycle, key, lengths, reduced, visible, tabActive]);

  const current = letters[state.index] || [];
  const staticText = reduced;
  const count = staticText ? current.length : state.count;
  return { text: current.slice(0, count).join(''), rest: current.slice(count).join(''), full: current.join(''), staticText, active: visible && tabActive && !staticText && !!current.length };
}
