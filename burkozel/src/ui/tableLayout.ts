import type { Pt, Rect, SeatPos } from './geometry';

/**
 * Table geometry of the phone app (portrait): the other players sit in a row along
 * the top with square avatars, the deck lies at the left edge, the human's taken
 * cards at the right edge, the hand runs into a white panel along the bottom that
 * holds the action button, the human's avatar and their score.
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
  /** Round result / final place badge: top-centre anchor. */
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
  /** Seat 0 is the human (avatar in the panel), the others are along the top. */
  seats: Record<number, SeatSpot>;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** x of the other players' avatars, as fractions of the width (seats 1, 2, 3 left to right = clockwise). */
const ROW: Record<number, number[]> = {
  2: [0.5],
  3: [0.28, 0.72],
  4: [0.17, 0.5, 0.83],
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
  const handCard = Math.round(clamp(w * 0.28, 74, 150));
  const panelH = Math.round(clamp(h * 0.09, 64, 86));
  const panelTop = bottom - panelH;
  const handTop = Math.round(panelTop - handCard * 1.4 * 0.78);
  const meSize = panelH - 12;
  const me = { avatar: { x: w / 2, y: panelTop + panelH / 2 }, size: meSize };

  const avatarY = top + 50 + avatar / 2;
  const fanH = oppCard * 1.4;
  const badgeY = avatarY + avatar / 2 + fanH * 0.75 + 8;
  const deckW = Math.round(clamp(w * 0.16, 48, 88));
  const humanPileW = Math.round(oppCard * 1.3);

  const trickTop = Math.round(badgeY + 30);
  const trickBottom = handTop - 14;
  const trickLeft = Math.round(deckW * 0.95);
  const trickRight = Math.round(w - humanPileW * 0.95);
  const trick: Rect = { x: trickLeft, y: trickTop, w: trickRight - trickLeft, h: Math.max(90, trickBottom - trickTop) };
  const midY = trick.y + trick.h / 2;
  const deck = { x: Math.round(-deckW * 0.18), y: Math.round(midY), w: deckW };
  const humanPile: Pt = { x: Math.round(w - humanPileW * 0.35), y: Math.round(midY) };

  const seats: Record<number, SeatSpot> = {};
  const xs = ROW[numSeats] ?? ROW[4];
  for (let s = 1; s < numSeats; s++) {
    const x = Math.round(w * xs[s - 1]);
    // the taken pile lies on the side facing the middle of the table
    const side = x > w / 2 + 1 ? -1 : 1;
    seats[s] = {
      pos: numSeats === 4 ? (['bottom', 'left', 'top', 'right'] as SeatPos[])[s] : numSeats === 3 ? (s === 1 ? 'topLeft' : 'topRight') : 'top',
      avatar: { x, y: avatarY },
      fan: { x, y: avatarY + avatar * 0.45 },
      pile: { x: x + side * (avatar / 2 + oppCard * 0.75), y: avatarY + avatar * 0.1 },
      status: { x, y: avatarY - avatar / 2 + 16 },
      badge: { x: Math.round(clamp(x, 56, w - 56)), y: badgeY },
    };
  }
  seats[0] = {
    pos: 'bottom',
    avatar: me.avatar,
    fan: { x: w / 2, y: handTop + handCard * 0.6 },
    pile: humanPile,
    status: { x: w / 2, y: panelTop - 6 },
    badge: { x: w / 2, y: panelTop - 64 },
  };

  return { w, h, left, top, bottom, pad, barY, avatar, oppCard, handCard, handTop, panelTop, panelH, me, trick, deck, humanPile, humanPileW, seats };
}
