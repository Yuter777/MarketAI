import type { Card, Rank, Suit } from './types';

export const SUIT_COUNT = 4;
export const RANK_COUNT = 9;
export const DECK_SIZE = 36;

/** Card points by rank index: 6,7,8,9 = 0; J(V)=2; Q(D)=3; K=4; 10=10; A(T)=11. */
export const RANK_POINTS: readonly number[] = [0, 0, 0, 0, 2, 3, 4, 10, 11];

export const RANK_ACE: Rank = 8;
export const RANK_TEN: Rank = 7;

export function makeCard(suit: Suit, rank: Rank): Card {
  return suit * RANK_COUNT + rank;
}

export function suitOf(card: Card): Suit {
  return ((card / RANK_COUNT) | 0) as Suit;
}

export function rankOf(card: Card): Rank {
  return (card % RANK_COUNT) as Rank;
}

export function cardPoints(card: Card): number {
  return RANK_POINTS[card % RANK_COUNT];
}

export function sumPoints(cards: readonly Card[]): number {
  let s = 0;
  for (const c of cards) s += RANK_POINTS[c % RANK_COUNT];
  return s;
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (let c = 0; c < DECK_SIZE; c++) deck.push(c);
  return deck;
}

/**
 * mulberry32 step. Returns [value in [0,1), next state].
 * Keeping the state as a plain number lets the reducer stay pure.
 */
export function nextRandom(state: number): [number, number] {
  const t = (state + 0x6d2b79f5) | 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return [((r ^ (r >>> 14)) >>> 0) / 4294967296, t];
}

/** Integer in [0, n). */
export function randomInt(state: number, n: number): [number, number] {
  const [v, s] = nextRandom(state);
  return [Math.floor(v * n), s];
}

/** Fisher–Yates shuffle with the seeded RNG. Does not mutate the input. */
export function shuffle(cards: readonly Card[], state: number): [Card[], number] {
  const out = cards.slice();
  let s = state;
  for (let i = out.length - 1; i > 0; i--) {
    let j: number;
    [j, s] = randomInt(s, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return [out, s];
}

/** A plain `() => number` RNG built on mulberry32, for AI code and simulations. */
export function makeRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    const [v, n] = nextRandom(s);
    s = n;
    return v;
  };
}
