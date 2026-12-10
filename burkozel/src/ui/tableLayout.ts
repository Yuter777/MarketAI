import type { Pt, Rect, SeatPos } from './geometry';

/**
 * Table geometry of the phone app (portrait). The other players sit around the top
 * with square avatars: one across (2 players), two close together (3 players), or
 * left, across and right (4 players). Each one's penalty is written large on the
 * felt under their cards. The deck lies at the left edge, the human's taken cards at
 * the right edge, and the hand runs into a white panel along the bottom that holds
 * the action button and the human's avatar; the human's own penalty is written on
 * the felt just above the hand.
 */

export interface SeatSpot {
  pos: SeatPos;
  /** Centre of the square avatar. */
  avatar: Pt;
  /** Centre of the fan of cards the player holds (tucked under the avatar). */
  fan: Pt;
  /** The player's taken tricks. */
  pile: Pt;
  /** Status label ("Beat", "Took"…): bottom-centre anchor, just above the avatar. */
  status: Pt;
  /** Centre of the big penalty number written on the felt. */
  penalty: Pt;
  /** Round points / final place under the penalty number: top-centre anchor. */
  badge: Pt;
}

export interface TableGeom {
  w: number;
  h: number;
  /** Left offset of the portrait column inside the window (wide screens get a centred column). */
  left: number;
  top: number;
  bottom: number;
  pad: number;
  /** Centre line of the top bar (menu and sound buttons, rule icons, bet). */
  barY: number;
  /** Side of an opponent's square avatar. */
  avatar: number;
  /** Width of an opponent's card back. */
  oppCard: number;
  /** Font size of the penalty numbers on the felt. */
  numSize: number;
  /** Width of a card in the human's hand and the y of its top edge (cards run under the panel). */
  handCard: number;
  handTop: number;
  /** The white bottom panel: its top and the height of its content (safe area below it). */
  panelTop: number;
  panelH: number;
  /** The human's avatar in the panel. */
  me: { avatar: Pt; size: number };
  trick: Rect;
  /** Deck + trump card at the left edge (centre point and card width). */
  deck: Pt & { w: number };
  humanPile: Pt;
  humanPileW: number;
  /** Seat 0 is the human (avatar in the panel), the others are around the top. */
  seats: Record<number, SeatSpot>;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** x of the players at the top, as fractions of the width (2 players: across; 3: close together). */
const ROW: Record<number, number[]> = {
  2: [0.5],
  3: [0.3, 0.7],
};

export function computeTableLayout(winW: number, winH: number, numSeats: number, insetTop = 0, insetBottom = 0): TableGeom {
  const w = Math.min(winW, Math.round(winH * 0.75));
  const h = winH;
  const left = Math.round((winW - w) / 2);
  const top = insetTop;
  const bottom = h - insetBottom;
  const pad = 8;

  const barY = top + 26;
  const avatar = Math.round(clamp(w * 0.17, 56, 88));
  const oppCard = Math.round(avatar * 0.5);
  const numSize = Math.round(avatar * 0.55);
  const handCard = Math.round(clamp(w * 0.28, 74, 150));
  const panelH = Math.round(clamp(h * 0.09, 64, 86));
  const panelTop = bottom - panelH;
  const handTop = Math.round(panelTop - handCard * 1.4 * 0.78);
  const meSize = panelH - 12;
  const me = { avatar: { x: w / 2, y: panelTop + panelH / 2 }, size: meSize };

  const avatarY = Math.round(top + 50 + avatar / 2);
  const fanH = oppCard * 1.4;
  const deckW = Math.round(clamp(w * 0.16, 48, 88));
  const humanPileW = Math.round(oppCard * 1.3);
  /** The penalty number of a player whose avatar is centred at y: under the fan of cards. */
  const numberUnder = (y: number) => Math.round(y + avatar / 2 + fanH * 0.75 + numSize * 0.5 + 6);
  /** Keep a number (and the "+N" written after it at the end of a round) on the screen. */
  const numberX = (x: number) => Math.round(clamp(x, pad + numSize * 0.7, w - pad - numSize * 2.1));

  const seats: Record<number, SeatSpot> = {};
  const spot = (pos: SeatPos, x: number, y: number, pileSide: number): SeatSpot => {
    const penalty = { x: numberX(x), y: numberUnder(y) };
    return {
      pos,
      avatar: { x, y },
      fan: { x, y: y + avatar * 0.45 },
      // the taken pile lies beside the avatar, on the side facing the middle of the table
      pile: { x: Math.round(x + pileSide * (avatar / 2 + oppCard * 0.75)), y: Math.round(y + avatar * 0.1) },
      status: { x: Math.round(clamp(x, 52, w - 52)), y: y - avatar / 2 + 16 },
      penalty,
      badge: { x: Math.round(clamp(penalty.x, 50, w - 50)), y: Math.round(penalty.y + numSize * 0.5 + 2) },
    };
  };

  if (numSeats === 4) {
    // left, across and right: the side players sit at the screen edges, a little lower
    const sideY = Math.round(avatarY + avatar * 0.8);
    seats[1] = spot('left', pad + avatar / 2, sideY, 1);
    seats[2] = spot('top', w / 2, avatarY, 1);
    seats[3] = spot('right', w - pad - avatar / 2, sideY, -1);
  } else {
    const xs = ROW[numSeats] ?? ROW[2];
    for (let s = 1; s < numSeats; s++) {
      const x = Math.round(w * xs[s - 1]);
      const pos: SeatPos = numSeats === 3 ? (s === 1 ? 'topLeft' : 'topRight') : 'top';
      seats[s] = spot(pos, x, avatarY, x > w / 2 + 1 ? -1 : 1);
    }
  }

  // the human's penalty: on the felt just above the hand (clear of a lifted card)
  const meNumber: Pt = { x: Math.round(w / 2), y: Math.round(handTop - 30 - numSize / 2) };

  // the middle of the table: under the other players' numbers, above the human's
  let trickTop = 0;
  for (let s = 1; s < numSeats; s++) trickTop = Math.max(trickTop, seats[s].penalty.y + numSize * 0.5 + 8);
  trickTop = Math.round(trickTop);
  let trickBottom = Math.round(meNumber.y - numSize / 2 - 6);
  // short screens: the trick may run over the human's number rather than get too small
  const minTrickH = Math.round(w * 0.62);
  if (trickBottom - trickTop < minTrickH) trickBottom = Math.max(trickBottom, Math.min(handTop - 14, trickTop + minTrickH));
  const trickLeft = Math.round(deckW * 0.95);
  const trickRight = Math.round(w - humanPileW * 0.95);
  const trick: Rect = { x: trickLeft, y: trickTop, w: trickRight - trickLeft, h: Math.max(90, trickBottom - trickTop) };
  const midY = trick.y + trick.h / 2;
  const deck = { x: Math.round(-deckW * 0.18), y: Math.round(midY), w: deckW };
  const humanPile: Pt = { x: Math.round(w - humanPileW * 0.35), y: Math.round(midY) };

  seats[0] = {
    pos: 'bottom',
    avatar: me.avatar,
    fan: { x: w / 2, y: handTop + handCard * 0.6 },
    pile: humanPile,
    status: { x: w / 2, y: panelTop - 6 },
    penalty: meNumber,
    badge: { x: w / 2, y: Math.round(meNumber.y + numSize * 0.5 + 2) },
  };

  return { w, h, left, top, bottom, pad, barY, avatar, oppCard, numSize, handCard, handTop, panelTop, panelH, me, trick, deck, humanPile, humanPileW, seats };
}
