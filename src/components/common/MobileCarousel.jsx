import { getSiteI18nValue } from '../../i18n/siteI18n.js';
import { Children, useEffect, useId, useRef, useState } from 'react';
import { readCarouselViewport, carouselTarget } from '../../utils/carouselViewport.js';
import { useSiteLocale } from '../../hooks/useSiteLocale.js';

const copy = {
  vi: ['Mục trước', 'Mục tiếp theo', 'Xem mục', 'Điều hướng'],
  en: ['Previous item', 'Next item', 'Go to item', 'Navigation'],
  zh: ['上一项', '下一项', '查看项目', '导航'],
  ja: ['前へ', '次へ', '項目を表示', 'ナビゲーション'],
  ko: ['이전 항목', '다음 항목', '항목 보기', '탐색'],
};

/** Native scroll: every card remains in the DOM, with bounded navigation for long lists. */
export default function MobileCarousel({ children, className = '', id, label = 'Danh sách nội dung', resetKey, trackRef, compact = false }) {
  const ownRef = useRef(null);
  const generatedId = useId();
  const { locale } = useSiteLocale();
  const [previous, next, go, navigation] = copy[locale] || getSiteI18nValue(locale,'carousel') || copy.vi;
  const items = Children.toArray(children);
  const count = items.length;
  const [view, setView] = useState({ index: 0, overflow: false, start: true, end: true });
  const trackId = id || `carousel-${generatedId}`;

  useEffect(() => {
    const track = ownRef.current;
    if (!track) return undefined;
    let frame = 0;
    const update = () => {
      const state = readCarouselViewport(track, compact);
      setView(old => Object.keys(state).every(key => old[key] === state[key]) ? old : state);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); }); };
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    observer?.observe(track);
    Array.from(track.children).forEach(card => observer?.observe(card));
    track.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    schedule();
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); track.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); };
  }, [count, resetKey, compact]);

  useEffect(() => { ownRef.current?.scrollTo({ left: 0, behavior: 'instant' }); }, [resetKey]);

  const move = (index, direction = 0) => {
    const track = ownRef.current;
    if (!track) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (direction && (compact || !window.matchMedia('(max-width: 768px)').matches)) {
      track.scrollBy({ left: direction * Math.max(80, track.clientWidth * .75), behavior });
      return;
    }
    track.scrollTo({ left: carouselTarget(track, index), behavior });
  };

  return (
    <div className={`mobile-carousel${compact ? ' mobile-carousel--compact' : ''}${view.overflow ? ' has-overflow' : ''}`}>
      <div id={trackId} className={`mobile-carousel__track ${className}`.trim()}
        ref={element => { ownRef.current = element; if (trackRef) trackRef.current = element; }}
        role="region" aria-label={label} tabIndex={view.overflow ? 0 : undefined}
        onKeyDown={event => {
          if (!view.overflow || event.target !== event.currentTarget) return;
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            const direction = event.key === 'ArrowLeft' ? -1 : 1;
            move(event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : view.index + direction,
              ['Home','End'].includes(event.key) ? 0 : direction);
          }
        }}>
        {children}
      </div>
      {view.overflow && count > 1 && (
        <div className="mobile-carousel__controls" role="group" aria-label={`${navigation}: ${label}`}>
          <button className="carousel-arrow" type="button" aria-label={previous} aria-controls={trackId} disabled={view.start} onClick={() => move(view.index - 1, -1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button>
          <div className="carousel-indicator">
            {!compact && <div className="carousel-meta"><span className="carousel-count">{view.index + 1} / {count}</span></div>}
            {!compact && count <= 6 ? <div className="mobile-carousel__dots">
              {items.map((item, index) => <button key={item.key || index} className={`mobile-carousel__dot${index === view.index ? ' is-active' : ''}`} type="button" aria-label={`${go} ${index + 1} / ${count}`} aria-current={index === view.index ? 'true' : undefined} onClick={() => move(index)} />)}
            </div> : <div className="carousel-progress" aria-hidden="true"><span style={{ width: `${compact ? (view.end ? 100 : view.start ? 12 : Math.max(12, (view.index + 1) / count * 100)) : view.end ? 100 : (view.index + 1) / count * 100}%` }} /></div>}
          </div>
          <button className="carousel-arrow" type="button" aria-label={next} aria-controls={trackId} disabled={view.end} onClick={() => move(view.index + 1, 1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button>
        </div>
      )}
    </div>
  );
}
