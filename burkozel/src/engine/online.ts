import { DECK_SIZE } from './deck';
import type { Card, GameEvent, GameState, Move, RoundResult, Trick } from './types';
import { knownMask } from './view';

/**
 * Online play: the server keeps the full game; each player receives a *view*:
 *
 *  - every card the player may not know is replaced by a placeholder id
 *    (≥ HIDDEN_BASE): other hands, the deck, other players' face-down throws,
 *    the hidden last card; the RNG state is wiped so nobody can predict a deal;
 *  - seats are turned so that the reader is always seat 0 (the UI draws seat 0
 *    at the bottom), keeping the clockwise order.
 *
 * Placeholders are positional and stable while a card stays where it is, so the
 * table animations keep working (keys don't change under the player's eyes).
 */
export const HIDDEN_BASE = 100;
/** Stand-in for the face-down last card while it is still hidden (≥ 0 so the deck shows it). */
export const HIDDEN_FINAL = 99;

export function isHiddenCard(c: Card): boolean {
  return c >= HIDDEN_BASE || c === HIDDEN_FINAL;
}

function redactTrick(t: Trick | null, known: boolean[], salt: number): Trick | null {
  if (!t) return null;
  return {
    ...t,
    plays: t.plays.map((p, pi) => ({
      ...p,
      cards: p.cards.map((c, ci) => (known[c] ? c : 1000 + salt * 20 + pi * 4 + ci)),
    })),
  };
}

/** Hide what `seat` may not see (seat numbers unchanged). */
export function redactFor(state: GameState, seat: number): GameState {
  const known = knownMask(state, seat);
  const hands = state.hands.map((h, s) => (s === seat ? h.slice() : h.map((_, i) => 200 + s * 10 + i)));
  const deck = state.deck.map((_, i) => 300 + i);
  let k = 0;
  const taken = state.taken.map((t) => t.map((c) => (known[c] ? c : 400 + k++)));
  const discardOwner = state.discardOwner.map((o, c) => (o === seat && known[c] ? o : -1));
  const finalHidden = state.finalCard >= 0 && !(state.trumpChanged || state.finalHolder === seat);
  return {
    ...state,
    rng: 0,
    hands,
    deck,
    taken,
    discardOwner,
    finalCard: finalHidden ? HIDDEN_FINAL : state.finalCard,
    trick: redactTrick(state.trick, known, state.trickNo % 50),
    lastTrick: redactTrick(state.lastTrick, known, (state.trickNo + 49) % 50),
  };
}

function rotateEvents(events: GameEvent[], r: (s: number) => number): GameEvent[] {
  return events.map((e) => ('player' in e ? { ...e, player: r(e.player) } : e));
}

function rotateResult(res: RoundResult | null, r: (s: number) => number): RoundResult | null {
  if (!res) return null;
  return { ...res, buraWinner: res.buraWinner >= 0 ? r(res.buraWinner) : res.buraWinner };
}

function rotateTrick(t: Trick | null, r: (s: number) => number): Trick | null {
  if (!t) return null;
  return {
    ...t,
    leader: r(t.leader),
    winner: t.winner >= 0 ? r(t.winner) : t.winner,
    plays: t.plays.map((p) => ({ ...p, player: r(p.player) })),
  };
}

/** Turn the seats so `seat` becomes seat 0 (clockwise order kept). */
export function rotateFor(state: GameState, seat: number): GameState {
  const n = state.numSeats;
  const r = (s: number) => (s - seat + n) % n;
  const bySeat = <T>(arr: readonly T[]): T[] => arr.map((_, i) => arr[(i + seat) % n]);
  const keep = (s: number) => (s >= 0 ? r(s) : s);
  return {
    ...state,
    players: bySeat(state.players),
    teams: state.teams.map((t) => ({ ...t, members: t.members.map(r).sort((a, b) => a - b) })),
    roundStarter: r(state.roundStarter),
    active: bySeat(state.active),
    trumpHolder: keep(state.trumpHolder),
    finalHolder: keep(state.finalHolder),
    hands: bySeat(state.hands),
    taken: bySeat(state.taken),
    tricksWon: bySeat(state.tricksWon),
    discardOwner: state.discardOwner.map(keep),
    trick: rotateTrick(state.trick, r),
    lastTrick: rotateTrick(state.lastTrick, r),
    turn: r(state.turn),
    pending: state.pending.map(r),
    declared: state.declared.map((d) => ({ ...d, player: r(d.player) })),
    comboLeader: r(state.comboLeader),
    roundResult: rotateResult(state.roundResult, r),
    history: state.history.map((h) => rotateResult(h, r)!),
    events: rotateEvents(state.events, r),
  };
}

/** What the player in `seat` receives. */
export function seatView(state: GameState, seat: number): GameState {
  return rotateFor(redactFor(state, seat), seat);
}

/** A move a client sent (always as seat 0) turned into the real seat. */
export function moveForSeat(move: Move, seat: number): Move {
  if (!('player' in move)) return move;
  return { ...move, player: seat } as Move;
}

/** Every real card id (0..35) that appears anywhere in a view. Used by tests. */
export function realCardsIn(view: GameState): Set<Card> {
  const out = new Set<Card>();
  const add = (c: Card) => {
    if (c >= 0 && c < DECK_SIZE) out.add(c);
  };
  view.hands.forEach((h) => h.forEach(add));
  view.deck.forEach(add);
  view.taken.forEach((t) => t.forEach(add));
  for (const t of [view.trick, view.lastTrick]) t?.plays.forEach((p) => p.cards.forEach(add));
  view.faceUp.forEach(add);
  add(view.trumpCard);
  if (view.finalCard >= 0) add(view.finalCard);
  view.discardOwner.forEach((o, c) => o >= 0 && add(c));
  return out;
}
