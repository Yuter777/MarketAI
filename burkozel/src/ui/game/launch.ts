import type { Card } from '../../engine/types';

/**
 * Where the human's cards were on screen the moment they were played, so the
 * table card can fly in from exactly there. One cheap measurement per move —
 * replaces Framer's shared-layout (layoutId) animation, which re-measured every
 * card on the table on every render and made the game stutter on phones.
 */
export interface Launch {
  /** Centre, relative to the table column. */
  x: number;
  y: number;
  /** Unscaled card width and current tilt. */
  w: number;
  rotate: number;
  scale: number;
}

const launches = new Map<Card, Launch>();

function readTransform(el: HTMLElement): { rotate: number; scale: number } {
  const t = el.style.transform || '';
  const r = /rotate\((-?[\d.]+)deg\)/.exec(t);
  const s = /scale\(([\d.]+)\)/.exec(t);
  return { rotate: r ? Number(r[1]) : 0, scale: s ? Number(s[1]) : 1 };
}

/** Remember the on-screen position of these hand cards (call right before playing them). */
export function rememberLaunch(cards: readonly Card[]): void {
  if (typeof document === 'undefined') return;
  for (const c of cards) {
    const el = document.querySelector<HTMLElement>(`[data-card="${c}"]`);
    if (!el) continue;
    const column = el.closest<HTMLElement>('[data-table-column]');
    const r = el.getBoundingClientRect();
    const p = column ? column.getBoundingClientRect() : { left: 0, top: 0 };
    launches.set(c, { x: r.left - p.left + r.width / 2, y: r.top - p.top + r.height / 2, w: el.offsetWidth, ...readTransform(el) });
  }
}

export function launchOf(card: Card): Launch | undefined {
  return launches.get(card);
}
