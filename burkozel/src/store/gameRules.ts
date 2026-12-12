import { suitOf } from '../engine/deck';
import { bestPlay, comboCandidates, maxLeadCount } from '../engine/game';
import { allSameSuit, findCover } from '../engine/rules';
import type { Card, GameState, Move } from '../engine/types';

/** How the human (seat 0) plays: what is picked for them, what a tap on the table means (shared by the app and the web site). */

const HUMAN = 0;

export function humanTurn(g: GameState): boolean {
  return (g.phase === 'lead' || g.phase === 'follow') && g.turn === HUMAN && g.active[HUMAN];
}

/**
 * Cards picked for the human automatically — only when there is nothing to choose:
 * a Bura on offer → the whole hand; leading with nothing but trumps → all of them;
 * answering when the whole hand has to go (e.g. against a Bura) → all of it.
 * Otherwise nothing is suggested — the player chooses.
 */
export function autoSelection(g: GameState): Card[] {
  const hand = g.hands[HUMAN];
  if (comboKindForHuman(g)) return hand.slice();
  if (!humanTurn(g)) return [];
  if (g.phase === 'lead') {
    const allTrumps = hand.length >= 2 && hand.every((c) => suitOf(c) === g.trump);
    return allTrumps && hand.length <= maxLeadCount(g) ? hand.slice() : [];
  }
  return g.trick && g.trick.count === hand.length ? hand.slice() : [];
}

/** Play `cards` for the human: a lead, or (when answering) beat if they can, else throw them. */
export function playSelection(game: GameState, cards: Card[], play: (m: Move) => boolean): boolean {
  if (game.phase === 'lead') {
    if (cards.length >= 1 && cards.length <= maxLeadCount(game) && allSameSuit(cards)) return play({ type: 'lead', player: HUMAN, cards });
    return false;
  }
  const trick = game.trick!;
  if (cards.length !== trick.count) return false;
  const canBeat = findCover(bestPlay(trick).cards, cards, game.trump) !== null;
  return play({ type: canBeat ? 'beat' : 'discard', player: HUMAN, cards });
}

/** Pre-select the human's combination cards when the combo window opens on them. */
export function comboKindForHuman(g: GameState): string | null {
  if (g.phase !== 'combo' || g.turn !== HUMAN) return null;
  return comboCandidates(g, g.comboLeader).find((c) => c.player === HUMAN)?.kind ?? null;
}
