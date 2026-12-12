import type { Pose } from './lib/anim';

/** The table as in the game's 2-player view, laid out for 1080 × 1920. */
export const TABLE = {
  deck: { x: 70, y: 790, w: 175 }, // at the left edge, partly off screen (as in the game)
  trumpOut: { x: 330, y: 790 }, // where the trump card is turned over
  trump: { x: 196, y: 790 }, // its place, under the deck
  count: { x: 96, y: 600 }, // cards left in the deck
  opp: { x: 540, y: 330, size: 160 }, // the opponent's avatar
  oppHand: { x: 540, y: 500, w: 112, gap: 50 },
  hand: { x: 540, y: 1480, w: 232, gap: 176 },
  trickA: { x: 466, y: 900 }, // the led card
  trickB: { x: 614, y: 936 }, // the card that beats it
  trickW: 214,
  pile: { x: 950, y: 1150, w: 118 }, // your taken tricks
  score: { x: 540, y: 1196 },
} as const;

/** A card in your fanned hand: slot i of n. */
export function handSlot(i: number, n: number, faceUp = 1): Pose {
  const c = i - (n - 1) / 2;
  const h = TABLE.hand;
  return { x: h.x + c * h.gap, y: h.y + c * c * 10, rot: c * 4.5, w: h.w, faceUp };
}

/** A face-down card in the opponent's hand, under the avatar. */
export function oppSlot(i: number, n: number): Pose {
  const c = i - (n - 1) / 2;
  const h = TABLE.oppHand;
  return { x: h.x + c * h.gap, y: h.y + c * c * 4, rot: c * 7, w: h.w, faceUp: 0 };
}

export const deckPose = (): Pose => ({ x: TABLE.deck.x, y: TABLE.deck.y, rot: 0, w: TABLE.deck.w, faceUp: 0 });
