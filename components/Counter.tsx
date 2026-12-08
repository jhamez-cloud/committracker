'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties
} from 'react';

interface Slot {
  key: string;
  digit: number;
  place: number;
}

interface ListSlot extends Slot {
  start: number;
}

interface Item {
  pos: number;
  vel: number;
  target: number;
  shown: number;
  shownVel: number;
  shownTarget: number;
  exiting: boolean;
  el: HTMLElement | null;
  numerals: HTMLElement[] | null;
}

interface Engine {
  items: Map<string, Item>;
  raf: number;
  last: number;
  ready: boolean;
  value: number;
  widths: number[];
}

const ROOT =
  'relative inline-flex items-baseline leading-none whitespace-nowrap [direction:ltr] [unicode-bidi:isolate]';
const SR = 'absolute -m-px h-px w-px overflow-hidden border-0 p-0 whitespace-nowrap [clip-path:inset(50%)]';
const ROW = 'inline-flex items-baseline select-none';
const DIGIT =
  'relative box-content inline-block opacity-[var(--counter-shown,1)] text-center leading-[1em]';
const SIZER = 'invisible';
const WINDOW =
  'pointer-events-none absolute top-[calc(var(--counter-fade,0em)*-1)] right-0 bottom-[calc(var(--counter-fade,0em)*-1)] left-0 overflow-hidden';
const STRIP = 'absolute inset-0';
const NUMERAL = 'absolute inset-0 flex items-center justify-center will-change-transform';
const MEASURE =
  'pointer-events-none invisible absolute top-0 left-0 h-0 overflow-hidden whitespace-nowrap *:inline-block';

const DIGITS = [...'0123456789'];
const DURATION = 0.24;
const FREQUENCY = (Math.PI * 2) / DURATION;
const PRESENCE = (Math.PI * 2) / (DURATION * 0.85);
const counterStyle = {
  fontSize: '1.125rem',
  fontVariantNumeric: 'tabular-nums',
  '--counter-fade': '0.3em'
} as CSSProperties;
const MASK =
  'linear-gradient(to bottom, rgba(0, 0, 0, 0) 0, rgba(0, 0, 0, 0.0355) calc(var(--counter-fade, 0em) * 0.1667), rgba(0, 0, 0, 0.2099) calc(var(--counter-fade, 0em) * 0.3333), rgba(0, 0, 0, 0.5) calc(var(--counter-fade, 0em) * 0.5), rgba(0, 0, 0, 0.7901) calc(var(--counter-fade, 0em) * 0.6667), rgba(0, 0, 0, 0.9645) calc(var(--counter-fade, 0em) * 0.8333), #000 var(--counter-fade, 0em), #000 calc(100% - var(--counter-fade, 0em)), rgba(0, 0, 0, 0.9645) calc(100% - var(--counter-fade, 0em) * 0.8333), rgba(0, 0, 0, 0.7901) calc(100% - var(--counter-fade, 0em) * 0.6667), rgba(0, 0, 0, 0.5) calc(100% - var(--counter-fade, 0em) * 0.5), rgba(0, 0, 0, 0.2099) calc(100% - var(--counter-fade, 0em) * 0.3333), rgba(0, 0, 0, 0.0355) calc(100% - var(--counter-fade, 0em) * 0.1667), rgba(0, 0, 0, 0) 100%)';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const mod = (value: number, base: number) => ((value % base) + base) % base;

const wrap = (offset: number) => mod(offset + 5, 10) - 5;

const prefersReduced = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

function stepBetween(from: number, to: number, change: number) {
  const up = mod(to - from, 10);
  if (change > 0 || up === 0) return up;
  if (change < 0 || up > 5) return up - 10;
  return up;
}

function slotsFor(value: number): Slot[] {
  const label = String(value);
  return [...label].map((char, index) => {
    const place = label.length - index - 1;
    return { key: `i${place}`, place, digit: Number(char) };
  });
}

const makeItem = (position: number, shown: number): Item => ({
  pos: position,
  vel: 0,
  target: position,
  shown,
  shownVel: 0,
  shownTarget: shown,
  exiting: false,
  el: null,
  numerals: null
});

function Counter({ value }: { value: number }) {
  const rowRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const slots = useMemo(() => slotsFor(value), [value]);
  const [list, setList] = useState<ListSlot[]>(() =>
    slots.map(slot => ({ ...slot, start: slot.digit }))
  );

  const engine = useRef<Engine>({
    items: new Map(),
    raf: 0,
    last: 0,
    ready: false,
    value,
    widths: []
  });

  const paint = (item: Item) => {
    const el = item.el;
    if (!el) return;
    const e = engine.current;
    const shown = clamp(item.shown, 0, 1);
    item.numerals?.forEach((numeral, n) => {
      numeral.style.transform = `translateY(${(wrap(n - item.pos) * 100).toFixed(3)}%)`;
    });
    if (shown >= 1) {
      el.style.width = '';
    } else {
      const at = mod(item.pos, 10);
      const low = Math.floor(at);
      const from = e.widths[low % 10] ?? 0;
      const to = e.widths[(low + 1) % 10] ?? from;
      el.style.width = `${((from + (to - from) * (at - low)) * shown).toFixed(2)}px`;
    }
    el.style.setProperty('--counter-shown', shown >= 1 ? '' : shown.toFixed(3));
  };

  const frame = (now: number) => {
    const e = engine.current;
    e.raf = 0;
    const elapsed = clamp((now - e.last) / 1000, 0, 1 / 20);
    e.last = now;
    const reduced = prefersReduced();
    const done: string[] = [];
    let busy = false;
    e.items.forEach((item, key) => {
      if (reduced) {
        item.pos = item.target;
        item.vel = 0;
        item.shown = item.shownTarget;
        item.shownVel = 0;
      } else if (elapsed > 0) {
        const steps = Math.ceil(elapsed * 240);
        const dt = elapsed / steps;
        for (let i = 0; i < steps; i++) {
          item.vel += (-FREQUENCY * FREQUENCY * (item.pos - item.target) - 2 * FREQUENCY * item.vel) * dt;
          item.pos += item.vel * dt;
          item.shownVel +=
            (-PRESENCE * PRESENCE * (item.shown - item.shownTarget) - 2 * PRESENCE * item.shownVel) * dt;
          item.shown += item.shownVel * dt;
        }
      }
      const settled =
        Math.abs(item.pos - item.target) < 0.002 &&
        Math.abs(item.vel) < 0.02 &&
        Math.abs(item.shown - item.shownTarget) < 0.002 &&
        Math.abs(item.shownVel) < 0.02;
      if (settled) {
        item.target = mod(Math.round(item.target), 10);
        item.pos = item.target;
        item.vel = 0;
        item.shown = item.shownTarget;
        item.shownVel = 0;
        if (item.exiting) done.push(key);
      } else {
        busy = true;
      }
      paint(item);
    });
    if (done.length) {
      done.forEach(key => e.items.delete(key));
      setList(previous => previous.filter(slot => !done.includes(slot.key)));
    }
    if (busy) e.raf = requestAnimationFrame(frame);
  };

  const kick = () => {
    const e = engine.current;
    if (e.raf || typeof window === 'undefined') return;
    e.last = performance.now();
    e.raf = requestAnimationFrame(frame);
  };

  useIsoLayoutEffect(() => {
    const e = engine.current;
    if (!e.ready) {
      slots.forEach(slot => e.items.set(slot.key, makeItem(slot.digit, 1)));
      e.ready = true;
      return;
    }
    const change = value - e.value;
    e.value = value;
    const next = new Set(slots.map(slot => slot.key));
    slots.forEach(slot => {
      let item = e.items.get(slot.key);
      if (!item) {
        item = makeItem(0, 0);
        e.items.set(slot.key, item);
      }
      item.exiting = false;
      item.shownTarget = 1;
      item.target += stepBetween(mod(Math.round(item.target), 10), slot.digit, change);
    });
    e.items.forEach((item, key) => {
      if (next.has(key) || item.exiting) return;
      item.exiting = true;
      item.shownTarget = 0;
      item.target += stepBetween(mod(Math.round(item.target), 10), 0, change);
    });
    setList(previous => {
      const known = new Map(previous.map(slot => [slot.key, slot]));
      const merged = slots.map(slot => ({ ...slot, start: known.get(slot.key)?.start ?? 0 }));
      previous.forEach(slot => {
        if (!next.has(slot.key)) merged.push(slot);
      });
      merged.sort((a, b) => b.place - a.place);
      const same =
        merged.length === previous.length &&
        merged.every(
          (slot, index) =>
            slot.key === previous[index].key && slot.digit === previous[index].digit
        );
      return same ? previous : merged;
    });
    kick();
  }, [slots, value]);

  useIsoLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const e = engine.current;
    row.querySelectorAll<HTMLElement>('[data-slot]').forEach(el => {
      const item = e.items.get(el.dataset.slot ?? '');
      if (!item) return;
      item.el = el;
      item.numerals = [...el.querySelectorAll<HTMLElement>('[data-numeral]')];
      paint(item);
    });
  }, [list]);

  useIsoLayoutEffect(() => {
    const row = measureRef.current;
    if (!row) return undefined;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      const e = engine.current;
      e.widths = [...row.children].map(child => child.getBoundingClientRect().width);
    };
    measure();
    document.fonts?.ready?.then(measure).catch(() => {});
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        alive = false;
      };
    }
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const e = engine.current;
    return () => cancelAnimationFrame(e.raf);
  }, []);

  return (
    <span className={ROOT} style={counterStyle}>
      <span className={SR}>{value}</span>
      <span ref={rowRef} className={ROW} aria-hidden="true">
        {list.map(slot => (
          <span key={slot.key} data-slot={slot.key} className={DIGIT}>
            <span className={SIZER}>{DIGITS[slot.digit]}</span>
            <span className={WINDOW} style={{ maskImage: MASK, WebkitMaskImage: MASK }}>
              <span className={STRIP}>
                {DIGITS.map((char, digit) => (
                  <span
                    key={char}
                    className={NUMERAL}
                    data-numeral=""
                    style={{ transform: `translateY(${wrap(digit - slot.start) * 100}%)` }}
                  >
                    {char}
                  </span>
                ))}
              </span>
            </span>
          </span>
        ))}
      </span>
      <span ref={measureRef} className={MEASURE} aria-hidden="true">
        {DIGITS.map(char => (
          <span key={char}>{char}</span>
        ))}
      </span>
    </span>
  );
}

export default Counter;
