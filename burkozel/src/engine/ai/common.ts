import { cardPoints, rankOf, suitOf, sumPoints } from '../deck';
import { bestPlay, nextActive } from '../game';
import { beats, combinations } from '../rules';
import type { Card, GameState, Move } from '../types';

export interface AiContext {
  rng: () => number;
  /** Hard AI: wall-clock budget per move in ms. */
  timeBudgetMs?: number;
  /** Hard AI: playouts per candidate move (upper bound). */
  maxPlayouts?: number;
}

export type AiFn = (state: GameState, player: number, ctx: AiContext) => Move;

export function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

export function isTrump(card: Card, state: GameState): boolean {
  return suitOf(card) === state.trump;
}

/**
 * How much a card is worth to keep in hand: its points, plus a premium for
 * trumps (they win future tricks). The premium shrinks as the deck runs out.
 */
export function keepValue(card: Card, state: GameState): number {
  const base = cardPoints(card);
  if (!isTrump(card, state)) return base + rankOf(card) * 0.15;
  const phase = 0.4 + Math.min(1, state.deck.length / 20);
  return base + (5 + rankOf(card) * 0.6) * phase;
}

export function setKeepValue(cards: readonly Card[], state: GameState): number {
  let s = 0;
  for (const c of cards) s += keepValue(c, state);
  return s;
}

/** Cheapest k cards to give away. */
export function cheapestDiscard(hand: readonly Card[], k: number, state: GameState): Card[] {
  return hand
    .slice()
    .sort((a, b) => keepValue(a, state) - keepValue(b, state))
    .slice(0, k);
}

export function sameTeam(state: GameState, a: number, b: number): boolean {
  return state.players[a].team === state.players[b].team;
}

/** Seats still to answer in the current trick after `player`. */
export function laterSeats(state: GameState, player: number): number[] {
  const trick = state.trick;
  if (!trick) return [];
  const out: number[] = [];
  let s = nextActive(state, player);
  while (s !== trick.leader) {
    out.push(s);
    s = nextActive(state, s);
  }
  return out;
}

/** Probability that some opponent holding `m` unknown cards can beat every card of `set`. */
export function beatProbability(set: readonly Card[], unknown: readonly Card[], m: number, state: GameState): number {
  if (m <= 0 || unknown.length === 0) return 0;
  let p = 1;
  for (const x of set) {
    let h = 0;
    for (const u of unknown) if (beats(u, x, state.trump)) h++;
    const r = h / unknown.length;
    const one = 1 - Math.pow(1 - r, Math.min(m, unknown.length));
    p *= one;
  }
  // A multi-card set needs several beaters in the same hand — harder than the product suggests.
  if (set.length > 1) p *= Math.pow(0.8, set.length - 1);
  return p;
}

/** Visible points on the table plus an estimate for face-down cards. */
export function tablePointsEstimate(state: GameState, me: number): number {
  const trick = state.trick;
  if (!trick) return 0;
  let s = 0;
  for (const p of trick.plays) {
    if (p.kind !== 'discard' || p.player === me) s += sumPoints(p.cards);
    else s += p.cards.length * 1.5;
  }
  return s;
}

export function currentBestOwner(state: GameState): number {
  return state.trick ? bestPlay(state.trick).player : -1;
}

export function allSubsets(cards: readonly Card[], k: number): Card[][] {
  return combinations(cards, k);
}
