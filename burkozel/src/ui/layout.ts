import { useEffect, useState } from 'react';

export interface Pt {
  x: number;
  y: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type SeatPos = 'bottom' | 'top' | 'left' | 'right' | 'topLeft' | 'topRight';

export interface SeatGeom {
  pos: SeatPos;
  avatar: Pt;
  penalty: Pt;
  pile: Pt;
  deck: Pt;
  /** Where dealt cards land / the card fan sits. */
  cards: Pt;
  /** Speech bubble anchor; `side` = which edge the bubble is aligned to, `maxW` = room available. */
  bubble: Pt & { side: 'left' | 'right'; maxW: number };
}

export interface TableLayout {
  w: number;
  h: number;
  /** Left offset of the portrait column inside the window (wide screens get a centred column). */
  left: number;
  top: number;
  bottom: number;
  pad: number;
  /** Width of a card in the human's hand. */
  handCard: number;
  /** y of the top edge of an unselected hand card (cards run a little past the bottom edge). */
  handTop: number;
  oppCard: number;
  avatar: number;
  trick: Rect;
  info: Rect;
  humanPenalty: Pt;
  humanPile: Pt;
  /** Card width of the human's own taken-tricks pile. */
  humanPileW: number;
  /** Deck + trump card, fixed at the left edge (centre point and card width). */
  deck: Pt & { w: number };
  seats: Record<number, SeatGeom>;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Where each seat sits (turn order runs clockwise from the bottom). */
export function seatPosition(seat: number, numSeats: number): SeatPos {
  if (seat === 0) return 'bottom';
  if (numSeats === 2) return 'top';
  if (numSeats === 3) return seat === 1 ? 'topLeft' : 'topRight';
  return (['bottom', 'left', 'top', 'right'] as SeatPos[])[seat];
}

export function computeLayout(winW: number, winH: number, numSeats: number, insetTop = 0, insetBottom = 0): TableLayout {
  // Portrait column: phones use the full width; wide windows get a centred phone-shaped column.
  const w = Math.min(winW, Math.round(winH * 0.75));
  const h = winH;
  const left = Math.round((winW - w) / 2);
  const top = insetTop;
  const bottom = h - insetBottom;
  const pad = 10;
  const handCard = Math.round(clamp(w * 0.27, 70, 150));
  const oppCard = Math.round(clamp(w * 0.085, 26, 50));
  const avatar = Math.round(clamp(w * 0.14, 48, 76));

  // Hand: big cards along the bottom, about an eighth of each card below the edge.
  const handTop = Math.round(bottom - handCard * 1.4 * 0.88);
  const info: Rect = { x: pad + 6, y: handTop - 34 - 36, w: w - pad * 2 - 12, h: 36 };
  const humanPenalty: Pt = { x: w / 2, y: info.y - 24 };
  const deckW = Math.round(clamp(w * 0.17, 50, 100));

  const fanH = oppCard * 1.4;
  const seats: Record<number, SeatGeom> = {};
  const four = numSeats === 4;
  let trickTop: number;
  let trickLeft = pad;
  let trickRight = w - pad;

  const topSeat = (x: number, fanY: number): SeatGeom => {
    const avatarY = fanY + fanH + 6 + avatar / 2;
    return {
      pos: 'top',
      avatar: { x, y: avatarY },
      penalty: { x, y: avatarY + avatar / 2 + 40 },
      pile: { x: x - avatar / 2 - oppCard * 0.9, y: avatarY },
      deck: { x: x + avatar / 2 + oppCard * 1.3, y: avatarY },
      cards: { x, y: fanY + fanH / 2 },
      // left of the avatar: the dealer's deck may lie on the right
      bubble: { x: x - avatar / 2 - 6, y: avatarY - avatar * 0.35, side: 'left', maxW: x - avatar / 2 - 6 - pad },
    };
  };

  if (numSeats === 3) {
    const fanY = top + 60;
    const a = topSeat(Math.round(w * 0.24), fanY);
    const b = topSeat(Math.round(w * 0.76), fanY);
    const below = a.avatar.y + avatar / 2 + 24;
    seats[1] = { ...a, pos: 'topLeft', bubble: { x: pad, y: below, side: 'right', maxW: w * 0.46 }, pile: { x: a.avatar.x - avatar / 2 - oppCard * 0.7, y: a.avatar.y + avatar * 0.6 }, deck: { x: a.avatar.x + avatar / 2 + oppCard, y: a.avatar.y + avatar * 0.4 } };
    seats[2] = {
      ...b,
      pos: 'topRight',
      pile: { x: b.avatar.x + avatar / 2 + oppCard * 0.7, y: b.avatar.y + avatar * 0.6 },
      deck: { x: b.avatar.x - avatar / 2 - oppCard, y: b.avatar.y + avatar * 0.4 },
      bubble: { x: w - pad, y: below, side: 'left', maxW: w * 0.46 },
    };
    trickTop = a.penalty.y + 22;
  } else {
    const t = topSeat(w / 2, top + 6);
    seats[numSeats === 2 ? 1 : 2] = t;
    trickTop = t.penalty.y + 20;
    if (four) {
      const sideY = t.penalty.y + 4 + avatar / 2;
      const cardsY = sideY + avatar / 2 + oppCard * 1.9;
      // the penalty number stands just past the fan of cards held at the edge
      const penX = Math.round(oppCard * 1.4 * 0.85 + avatar * 0.3 + 10);
      seats[1] = {
        pos: 'left',
        avatar: { x: pad + avatar / 2, y: sideY },
        penalty: { x: penX, y: cardsY },
        pile: { x: pad + oppCard * 0.6, y: sideY - avatar / 2 - oppCard * 0.9 },
        deck: { x: pad + avatar + oppCard * 1.2, y: sideY },
        cards: { x: 0, y: cardsY },
        bubble: { x: pad, y: sideY + avatar / 2 + 24, side: 'right', maxW: w * 0.44 },
      };
      seats[3] = {
        pos: 'right',
        avatar: { x: w - pad - avatar / 2, y: sideY },
        penalty: { x: w - penX, y: cardsY },
        pile: { x: w - pad - oppCard * 0.6, y: sideY - avatar / 2 - oppCard * 0.9 },
        deck: { x: w - pad - avatar - oppCard * 1.2, y: sideY },
        cards: { x: w, y: cardsY },
        bubble: { x: w - pad, y: sideY + avatar / 2 + 24, side: 'left', maxW: w * 0.44 },
      };
      trickLeft = pad + avatar * 0.95;
      trickRight = w - pad - avatar * 0.95;
    }
  }

  const trickBottom = humanPenalty.y - 22;
  // Keep clear of the deck (left edge) and the human's trick pile (right edge).
  trickLeft = Math.max(trickLeft, Math.round(deckW * 1.25));
  trickRight = Math.min(trickRight, Math.round(w - deckW * 0.95));
  const trick: Rect = { x: trickLeft, y: trickTop, w: trickRight - trickLeft, h: Math.max(90, trickBottom - trickTop) };
  const midY = trick.y + trick.h / 2;
  // Deck in the lower-left corner of the table, under the left player's cards
  // (so it never covers them) and just above the human's info strip.
  const deckH = deckW * 1.4;
  const deckY = Math.max(midY, trickBottom - deckH / 2 - 12);
  const deck = { x: Math.round(-deckW * 0.18), y: Math.round(deckY), w: deckW };
  // The human's own taken tricks lie in front of them: lower right, across from the deck,
  // just above the info strip — clearly on the human's side, not by another player.
  const humanPileW = Math.round(oppCard * 1.15);
  const humanPile: Pt = { x: Math.round(w - pad - humanPileW * 1.3), y: Math.round(deckY + deckH * 0.08) };

  seats[0] = {
    pos: 'bottom',
    avatar: { x: w / 2, y: handTop + handCard * 0.7 },
    penalty: humanPenalty,
    pile: humanPile,
    deck: { x: deck.x, y: deck.y },
    cards: { x: w / 2, y: handTop + handCard * 0.6 },
    bubble: { x: w / 2, y: humanPenalty.y, side: 'right', maxW: w / 2 - pad },
  };

  return { w, h, left, top, bottom, pad, handCard, handTop, oppCard, avatar, trick, info, humanPenalty, humanPile, humanPileW, deck, seats };
}

export interface TrickGrid {
  card: number;
  perRow: number;
  rows: number;
  /** Offset of each answering card on top of the one before (durak style). */
  dx: number;
  dy: number;
}

/**
 * Size the table cards: one row of up to four columns, or two rows when that
 * gives bigger cards. `depth` = how many answers can stack on a column.
 */
export function trickGrid(L: TableLayout, count: number, depth: number): TrickGrid {
  const kx = 0.24;
  const ky = 0.13;
  const fit = (perRow: number, rows: number) => {
    const byW = (L.trick.w - (perRow - 1) * 10) / (perRow * (1 + kx * depth));
    const byH = (L.trick.h - (rows - 1) * 12) / (rows * (1.4 + ky * depth));
    return Math.min(byW, byH, L.w * 0.25);
  };
  const one = fit(count, 1);
  const two = count > 2 ? fit(Math.ceil(count / 2), 2) : 0;
  const useTwo = two > one * 1.15;
  const card = Math.round(clamp(useTwo ? two : one, 34, 130));
  return { card, perRow: useTwo ? Math.ceil(count / 2) : count, rows: useTwo ? 2 : 1, dx: card * kx, dy: card * ky };
}

let probe: HTMLDivElement | null = null;

function readInsets(): { top: number; bottom: number } {
  // env() values are only readable through CSS; Capacitor also injects --safe-area-inset-* on older WebViews.
  // One hidden probe element is kept around (creating one every time dirtied the page's styles).
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;padding-top:max(env(safe-area-inset-top,0px),var(--safe-area-inset-top,0px));padding-bottom:max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px))';
    document.body.appendChild(probe);
  }
  const cs = getComputedStyle(probe);
  return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
}

export function useTableLayout(numSeats: number): TableLayout {
  const calc = () => {
    const ins = readInsets();
    const key = `${numSeats}:${window.innerWidth}x${window.innerHeight}:${ins.top}:${ins.bottom}`;
    return { key, L: computeLayout(window.innerWidth, window.innerHeight, numSeats, ins.top, ins.bottom) };
  };
  const [state, setState] = useState(calc);
  useEffect(() => {
    // Only a real change of size or safe area re-renders the table.
    const on = () => {
      const next = calc();
      setState((cur) => (cur.key === next.key ? cur : next));
    };
    on();
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    const t = setInterval(on, 1500); // safe-area values can arrive after start-up
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('orientationchange', on);
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numSeats]);
  return state.L;
}
