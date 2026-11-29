import { suitOf } from '../engine/deck';
import { bestPlay, comboCandidates, followOptions, maxLeadCount } from '../engine/game';
import { allSameSuit, findCover, sortHand } from '../engine/rules';
import type { Card, ComboKind, GameState } from '../engine/types';
import type { SortMode } from '../store/settings';

export const HUMAN = 0;

export function displayHand(state: GameState, sort: SortMode): Card[] {
  const hand = state.hands[HUMAN];
  if (state.blind[HUMAN] || sort === 'none') return hand;
  return sortHand(hand, state.trump, sort === 'left' ? 'asc' : 'desc');
}

export function isHumanTurn(state: GameState): boolean {
  return (state.phase === 'lead' || state.phase === 'follow') && state.turn === HUMAN && state.active[HUMAN];
}

/** Cards that can still be added to (or are part of) a legal choice — for highlighting. */
export function playableCards(state: GameState, selected: readonly Card[]): Set<Card> {
  const out = new Set<Card>();
  const hand = state.hands[HUMAN];
  if (!isHumanTurn(state)) return out;
  if (state.blind[HUMAN]) {
    hand.forEach((c) => out.add(c));
    return out;
  }
  if (state.phase === 'lead') {
    const max = maxLeadCount(state);
    if (selected.length === 0) hand.forEach((c) => out.add(c));
    else {
      const s = suitOf(selected[0]);
      for (const c of hand) if (suitOf(c) === s && (selected.includes(c) || selected.length < max)) out.add(c);
    }
    return out;
  }
  const { beats } = followOptions(state, HUMAN);
  for (const set of beats) {
    if (selected.every((c) => set.includes(c))) set.forEach((c) => out.add(c));
  }
  return out;
}

export interface Actions {
  canLead: boolean;
  canBeat: boolean;
  canDiscard: boolean;
  canBlindPlay: boolean;
  need: number;
  comboOffer: ComboKind | null;
}

export function humanActions(state: GameState, selected: readonly Card[]): Actions {
  const res: Actions = { canLead: false, canBeat: false, canDiscard: false, canBlindPlay: false, need: 0, comboOffer: null };
  if (state.phase === 'combo' && state.turn === HUMAN) {
    const cand = comboCandidates(state, state.comboLeader).find((c) => c.player === HUMAN);
    res.comboOffer = cand?.kind ?? null;
    return res;
  }
  if (!isHumanTurn(state)) return res;
  if (state.phase === 'lead') {
    res.need = maxLeadCount(state);
    if (state.blind[HUMAN]) res.canBlindPlay = selected.length === 1;
    else res.canLead = selected.length >= 1 && selected.length <= res.need && allSameSuit(selected);
    return res;
  }
  const trick = state.trick!;
  res.need = trick.count;
  const full = selected.length === trick.count;
  if (state.blind[HUMAN]) {
    res.canBlindPlay = full;
    return res;
  }
  res.canDiscard = full;
  res.canBeat = full && findCover(bestPlay(trick).cards, selected, state.trump) !== null;
  return res;
}
