import { RANK_ACE, RANK_TEN, makeCard, rankOf, suitOf } from './deck';
import type { Card, ComboKind, RuleSettings, Suit } from './types';

/**
 * Priority when several players hold a combination at the same time.
 * TAXMIN: Bura > Moskva > Molodka > 4 konca (bigger number = stronger).
 */
export const COMBO_PRIORITY: Readonly<Record<ComboKind, number>> = {
  bura: 4,
  moskva: 3,
  molodka: 2,
  fourEnds: 1,
};

/** Bura — four trumps. */
export function isBura(hand: readonly Card[], trump: Suit): boolean {
  return hand.length === 4 && hand.every((c) => suitOf(c) === trump);
}

/** Moskva — three aces, one of them the trump ace (the fourth card is free). */
export function isMoskva(hand: readonly Card[], trump: Suit): boolean {
  if (hand.length !== 4) return false;
  const aces = hand.filter((c) => rankOf(c) === RANK_ACE).length;
  return aces >= 3 && hand.includes(makeCard(trump, RANK_ACE));
}

/** Molodka — four cards of one plain (non-trump) suit. */
export function isMolodka(hand: readonly Card[], trump: Suit): boolean {
  if (hand.length !== 4) return false;
  const s = suitOf(hand[0]);
  return s !== trump && hand.every((c) => suitOf(c) === s);
}

/** 4 konca — four "ends": every card is a ten or an ace. TAXMIN (switchable). */
export function isFourEnds(hand: readonly Card[]): boolean {
  if (hand.length !== 4) return false;
  return hand.every((c) => rankOf(c) === RANK_TEN || rankOf(c) === RANK_ACE);
}

/** The strongest combination in a 4-card hand, or null. */
export function detectCombo(
  hand: readonly Card[],
  trump: Suit,
  settings: Pick<RuleSettings, 'combos' | 'fourEnds'>,
): ComboKind | null {
  if (settings.combos === 'off' || hand.length !== 4) return null;
  if (isBura(hand, trump)) return 'bura';
  if (isMoskva(hand, trump)) return 'moskva';
  if (isMolodka(hand, trump)) return 'molodka';
  if (settings.fourEnds && isFourEnds(hand)) return 'fourEnds';
  return null;
}

/** Pick the winning declaration; ties go to the first in turn order (input order). */
export function strongestDeclaration<T extends { kind: ComboKind }>(declared: readonly T[]): T | null {
  let best: T | null = null;
  for (const d of declared) {
    if (best === null || COMBO_PRIORITY[d.kind] > COMBO_PRIORITY[best.kind]) best = d;
  }
  return best;
}
