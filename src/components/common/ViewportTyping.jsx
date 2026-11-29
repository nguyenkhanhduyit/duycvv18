import { useRef } from 'react';
import { useLoopTyping } from '../../hooks/useLoopTyping.js';

/** Keep accessible source and full text dimensions while typing/erasing repeatedly. */
export default function ViewportTyping({ text }) {
  const ref = useRef(null);
  const value = String(text || '');
  const cycle = useLoopTyping([value], ref);
  return <span ref={ref} className={`viewport-typing${cycle.staticText ? '' : ' is-typing'}`}>
    <span className="viewport-typing__full">{value}</span>
    {!cycle.staticText && <span className="viewport-typing__visual" aria-hidden="true">{cycle.text}{cycle.active && <span className="viewport-typing__caret" />}<span className="viewport-typing__rest">{cycle.rest}</span></span>}
  </span>;
}
