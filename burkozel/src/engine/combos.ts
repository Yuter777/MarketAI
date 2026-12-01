import { suitOf } from './deck';
import type { Card, ComboKind, RuleSettings, Suit } from './types';

/**
 * The only combination is Bura: all four cards in hand are trumps.
 * (Three aces, four of a plain suit, four tens/aces — none of these is a Bura.)
 * Its owner leads all four cards out of turn.
 */

/** Priority when several players could declare at once (one kind only, ties go to turn order). */
export const COMBO_PRIORITY: Readonly<Record<ComboKind, number>> = {
  bura: 1,
};

/** Bura — four trumps. */
export function isBura(hand: readonly Card[], trump: Suit): boolean {
  return hand.length === 4 && hand.every((c) => suitOf(c) === trump);
}

/** The combination in a 4-card hand (only Bura), or null. */
export function detectCombo(hand: readonly Card[], trump: Suit, settings: Pick<RuleSettings, 'combos'>): ComboKind | null {
  if (settings.combos === 'off' || hand.length !== 4) return null;
  return isBura(hand, trump) ? 'bura' : null;
}

/** Pick the winning declaration; ties go to the first in turn order (input order). */
export function strongestDeclaration<T extends { kind: ComboKind }>(declared: readonly T[]): T | null {
  let best: T | null = null;
  for (const d of declared) {
    if (best === null || COMBO_PRIORITY[d.kind] > COMBO_PRIORITY[best.kind]) best = d;
  }
  return best;
}
