import { rankOf, suitOf } from './deck';
import type { Card, Suit } from './types';

/** Does `a` beat `b`? Higher card of the same suit, or any trump over a non-trump. */
export function beats(a: Card, b: Card, trump: Suit): boolean {
  const sa = suitOf(a);
  const sb = suitOf(b);
  if (sa === sb) return rankOf(a) > rankOf(b);
  return sa === trump;
}

/**
 * Find a pairing in which every card of `cover` beats a distinct card of `target`.
 * Returns cover-index -> target-index mapping, or null if the set cannot beat.
 * At most 4 cards, so trying every permutation (max 24) is plenty.
 */
export function findCover(target: readonly Card[], cover: readonly Card[], trump: Suit): number[] | null {
  const n = target.length;
  if (cover.length !== n || n === 0) return null;
  const used: boolean[] = new Array(n).fill(false);
  const assign: number[] = new Array(n).fill(-1);
  const dfs = (i: number): boolean => {
    if (i === n) return true;
    for (let t = 0; t < n; t++) {
      if (!used[t] && beats(cover[i], target[t], trump)) {
        used[t] = true;
        assign[i] = t;
        if (dfs(i + 1)) return true;
        used[t] = false;
      }
    }
    return false;
  };
  return dfs(0) ? assign : null;
}

export function canBeat(target: readonly Card[], cover: readonly Card[], trump: Suit): boolean {
  return findCover(target, cover, trump) !== null;
}

export function allSameSuit(cards: readonly Card[]): boolean {
  if (cards.length === 0) return false;
  const s = suitOf(cards[0]);
  for (let i = 1; i < cards.length; i++) if (suitOf(cards[i]) !== s) return false;
  return true;
}

/** All k-element subsets of `items` (order of items preserved). */
export function combinations<T>(items: readonly T[], k: number): T[][] {
  const out: T[][] = [];
  const n = items.length;
  if (k <= 0 || k > n) return out;
  const idx: number[] = [];
  for (let i = 0; i < k; i++) idx.push(i);
  for (;;) {
    out.push(idx.map((i) => items[i]));
    let i = k - 1;
    while (i >= 0 && idx[i] === n - k + i) i--;
    if (i < 0) break;
    idx[i]++;
    for (let j = i + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
  }
  return out;
}

/** True if every card of `cards` is in `hand` and there are no duplicates. */
export function holdsAll(hand: readonly Card[], cards: readonly Card[]): boolean {
  const seen = new Set<Card>();
  for (const c of cards) {
    if (seen.has(c) || !hand.includes(c)) return false;
    seen.add(c);
  }
  return true;
}

export function removeCards(hand: readonly Card[], cards: readonly Card[]): Card[] {
  return hand.filter((c) => !cards.includes(c));
}

/** Sort for display: by suit (trumps last), then by strength. */
export function sortHand(hand: readonly Card[], trump: Suit, direction: 'asc' | 'desc' = 'asc'): Card[] {
  const key = (c: Card) => {
    const s = suitOf(c);
    const suitKey = s === trump ? 4 : s;
    return suitKey * 10 + rankOf(c);
  };
  const out = hand.slice().sort((a, b) => key(a) - key(b));
  return direction === 'asc' ? out : out.reverse();
}
