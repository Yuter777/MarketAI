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
  handCard: number;
  oppCard: number;
  avatar: number;
  trick: Rect;
  info: Rect;
  handZone: Rect;
  bottomRowY: number;
  humanPenalty: Pt;
  humanPile: Pt;
  trumpIcon: Pt;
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
  const handCard = Math.round(clamp(w * 0.21, 62, 124));
  const oppCard = Math.round(clamp(w * 0.085, 26, 50));
  const avatar = Math.round(clamp(w * 0.15, 50, 80));

  const bottomRowY = bottom - 30; // centre line of the trump icon / pile row
  const handZoneH = Math.round(handCard * 1.4 + 30);
  const handZone: Rect = { x: pad, y: bottomRowY - 26 - handZoneH, w: w - pad * 2, h: handZoneH };
  const info: Rect = { x: pad, y: handZone.y - 8 - 44, w: w - pad * 2, h: 44 };
  const humanPenalty: Pt = { x: w / 2, y: info.y - 28 };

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
      seats[1] = {
        pos: 'left',
        avatar: { x: pad + avatar / 2, y: sideY },
        penalty: { x: pad + oppCard * 0.75 + 26, y: cardsY },
        pile: { x: pad + oppCard * 0.6, y: sideY - avatar / 2 - oppCard * 0.9 },
        deck: { x: pad + avatar + oppCard * 1.2, y: sideY },
        cards: { x: 0, y: cardsY },
        bubble: { x: pad, y: sideY + avatar / 2 + 24, side: 'right', maxW: w * 0.44 },
      };
      seats[3] = {
        pos: 'right',
        avatar: { x: w - pad - avatar / 2, y: sideY },
        penalty: { x: w - pad - oppCard * 0.75 - 26, y: cardsY },
        pile: { x: w - pad - oppCard * 0.6, y: sideY - avatar / 2 - oppCard * 0.9 },
        deck: { x: w - pad - avatar - oppCard * 1.2, y: sideY },
        cards: { x: w, y: cardsY },
        bubble: { x: w - pad, y: sideY + avatar / 2 + 24, side: 'left', maxW: w * 0.44 },
      };
      trickLeft = pad + avatar * 0.95;
      trickRight = w - pad - avatar * 0.95;
    }
  }

  const trickBottom = humanPenalty.y - 24;
  const trick: Rect = { x: trickLeft, y: trickTop, w: trickRight - trickLeft, h: Math.max(90, trickBottom - trickTop) };

  seats[0] = {
    pos: 'bottom',
    avatar: { x: w / 2, y: handZone.y + handZone.h / 2 },
    penalty: humanPenalty,
    pile: { x: w - pad - oppCard * 0.9, y: bottomRowY },
    deck: { x: pad + oppCard * 1.2, y: humanPenalty.y - 6 },
    cards: { x: w / 2, y: handZone.y + handZone.h / 2 },
    bubble: { x: w / 2, y: humanPenalty.y, side: 'right', maxW: w / 2 - pad },
  };

  return {
    w,
    h,
    left,
    top,
    bottom,
    pad,
    handCard,
    oppCard,
    avatar,
    trick,
    info,
    handZone,
    bottomRowY,
    humanPenalty,
    humanPile: seats[0].pile,
    trumpIcon: { x: pad + 24, y: bottomRowY },
    seats,
  };
}

/** Table-card width for a trick of `count` columns that must fit the trick area. */
export function tableCardWidth(L: TableLayout, count: number, depth: number): number {
  const byWidth = (L.trick.w - 18) / (count + 0.25 * depth + 0.3);
  const byHeight = L.trick.h / (1.4 + 0.26 * depth + 0.15);
  return Math.round(clamp(Math.min(L.w * 0.2, byWidth, byHeight), 36, 110));
}

function readInsets(): { top: number; bottom: number } {
  // env() values are only readable through CSS; Capacitor also injects --safe-area-inset-* on older WebViews.
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding-top:max(env(safe-area-inset-top,0px),var(--safe-area-inset-top,0px));padding-bottom:max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px))';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const res = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
  probe.remove();
  return res;
}

export function useTableLayout(numSeats: number): TableLayout {
  const calc = () => {
    const ins = readInsets();
    return computeLayout(window.innerWidth, window.innerHeight, numSeats, ins.top, ins.bottom);
  };
  const [L, setL] = useState(calc);
  useEffect(() => {
    const on = () => setL(calc());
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
  return L;
}
