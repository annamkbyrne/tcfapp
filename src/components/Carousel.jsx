import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './hooks.js';

/**
 * A scroll-snap carousel that never needs a swipe: the track takes arrow keys, Home and End,
 * and Previous / Next buttons sit under it. No auto-advance. Slides hold no controls, so none are made inert
 * (inert would hide them from screen readers).
 *
 * props: label (accessible name), items (array), renderItem(item, i), prevLabel, nextLabel,
 *        position(i, total) -> visible and spoken "3 of 6", announce(i) -> optional spoken text,
 *        dots(i, total) -> optional aria-label for dot buttons, dotsLabel, className
 */
export function Carousel({ label, hint, items, renderItem, prevLabel, nextLabel, position, announce, dotLabel, dotsLabel, slideLabel, className = '' }) {
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const [spoken, setSpoken] = useState('');
  const lockUntil = useRef(0); // ignore scroll events caused by our own buttons and keys
  const reduced = useReducedMotion();
  const total = items.length;

  const goTo = useCallback((i, byControl = true) => {
    const el = track.current;
    const target = el?.children[Math.max(0, Math.min(total - 1, i))];
    if (!el || !target) return;
    target.scrollIntoView?.({ behavior: reduced ? 'auto' : 'smooth', inline: 'start', block: 'nearest' });
    lockUntil.current = Date.now() + 800;
    setIndex(Math.max(0, Math.min(total - 1, i)));
    if (byControl && announce) setSpoken(announce(Math.max(0, Math.min(total - 1, i))));
  }, [announce, reduced, total]);

  // Keep the current index in step with swipes and trackpad drags.
  useEffect(() => {
    const el = track.current;
    if (!el) return undefined;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (Date.now() < lockUntil.current) return;
        const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
        if (atEnd) { setIndex(total - 1); return; }
        const w = el.children[0]?.getBoundingClientRect().width || 1;
        const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
        const i = Math.round(el.scrollLeft / (w + gap));
        setIndex(Math.max(0, Math.min(total - 1, i)));
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [total]);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(total - 1); }
  };
  const press = (i) => (e) => { if (e.currentTarget.getAttribute('aria-disabled') === 'true') return; goTo(i); };

  return (
    <div className={`carousel ${className}`.trim()} role="group" aria-roledescription="carousel" aria-label={label}>
      <div ref={track} role="group" className="carousel-track" tabIndex={0} aria-label={hint ? `${label}. ${hint}` : label} onKeyDown={onKeyDown}>
        {items.map((item, i) => (
          <div
            key={i}
            className="carousel-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={slideLabel ? slideLabel(i, total) : position(i, total)}
          >
            {renderItem(item, i)}
          </div>
        ))}
      </div>
      <div className="carousel-controls">
        <button type="button" className="btn btn-outline" aria-disabled={index === 0} onClick={press(index - 1)}>{prevLabel}</button>
        {dotLabel ? (
          <div className="dots" role="group" aria-label={dotsLabel}>
            {items.map((_, i) => (
              <button key={i} type="button" className="dot" aria-label={dotLabel(i, total)} aria-current={i === index ? 'true' : 'false'} onClick={() => goTo(i)} />
            ))}
          </div>
        ) : null}
        <p className="carousel-position" aria-hidden="true">{position(index, total)}</p>
        <button type="button" className="btn btn-outline" aria-disabled={index === total - 1} onClick={press(index + 1)}>{nextLabel}</button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{spoken}</p>
    </div>
  );
}
