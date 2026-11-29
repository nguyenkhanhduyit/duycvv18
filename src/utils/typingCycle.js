// Short phrases retain a natural per-character rhythm. Longer descriptions
// use a time budget so a review never takes ten seconds just to appear.
export const TYPING_TIMING = Object.freeze({
  type: 34, erase: 17, typeBudget: 2600, eraseBudget: 1100,
  hold: 1800, holdMax: 6000, holdPerCharacter: 30, empty: 260, minTick: 16,
});

export function splitGraphemes(value) {
  const text = String(value ?? '');
  return typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), part => part.segment)
    : Array.from(text.normalize('NFC'));
}

export function initialTypingState() {
  return { index: 0, count: 0, phase: 'type' };
}

/** One grapheme for short phrases; multiple only when limited by frame rate. */
export function advanceTyping(state, lengths, steps = 1) {
  if (!lengths.length) return initialTypingState();
  const index = state.index % lengths.length;
  const length = lengths[index];
  const step = Math.max(1, Math.floor(steps) || 1);
  if (state.phase === 'hold') return { index, count: Math.max(0, length - 1), phase: length <= 1 ? 'empty' : 'erase' };
  if (state.phase === 'erase') {
    const count = Math.max(0, state.count - step);
    return { index, count, phase: count ? 'erase' : 'empty' };
  }
  if (state.phase === 'empty') {
    const next = (index + 1) % lengths.length;
    return { index: next, count: Math.min(1, lengths[next]), phase: lengths[next] <= 1 ? 'hold' : 'type' };
  }
  const count = Math.min(length, state.count + step);
  return { index, count, phase: count >= length ? 'hold' : 'type' };
}

/** Bound updates to roughly one per display frame, adapting to long content. */
export function typingTick(state, lengths, timing = TYPING_TIMING) {
  const length = Math.max(1, lengths[state.index ?? 0] || 1);
  if (state.phase === 'hold') return { delay: Math.max(timing.hold, Math.min(timing.holdMax, length * timing.holdPerCharacter)), steps: 1 };
  if (state.phase === 'empty') return { delay: timing.empty, steps: 1 };
  const erase = state.phase === 'erase';
  const nominal = Math.min(erase ? timing.erase : timing.type, (erase ? timing.eraseBudget : timing.typeBudget) / length);
  const steps = Math.max(1, Math.ceil(timing.minTick / nominal));
  return { delay: Math.max(timing.minTick, nominal * steps), steps };
}

export function typingDelay(state, lengths, timing = TYPING_TIMING) {
  return typingTick(state, lengths, timing).delay;
}
