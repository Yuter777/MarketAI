import { sumPoints } from '../deck';
import { followOptions, leadOptions, legalMoves } from '../game';
import { combinations } from '../rules';
import type { Card, GameState, Move } from '../types';
import { unknownCards } from '../view';
import {
  type AiContext,
  beatProbability,
  cheapestDiscard,
  currentBestOwner,
  isTrump,
  laterSeats,
  pick,
  sameTeam,
  setKeepValue,
  tablePointsEstimate,
} from './common';

/** Opponent cards still to come in this trick (or, for a lead, all opponents' cards). */
function opponentCards(state: GameState, me: number, seats: readonly number[]): number {
  let m = 0;
  for (const s of seats) if (!sameTeam(state, s, me)) m += state.hands[s].length;
  return m;
}

function opponentsOf(state: GameState, me: number): number[] {
  const out: number[] = [];
  for (let s = 0; s < state.numSeats; s++) if (state.active[s] && s !== me && !sameTeam(state, s, me)) out.push(s);
  return out;
}

/** Score a lead option: expected card points kept minus what may be lost, minus spent trump power. */
export function scoreLead(state: GameState, me: number, set: readonly Card[], unknown: readonly Card[]): number {
  const opps = opponentsOf(state, me);
  const m = opponentCards(state, me, opps);
  const p = beatProbability(set, unknown, Math.ceil(m / Math.max(1, opps.length)) * 1.6, state);
  const k = set.length;
  const pts = sumPoints(set);
  const gainHold = pts + k * opps.length * 1.2;
  const lossBeaten = pts + k * 3;
  let trumpCost = 0;
  for (const c of set) if (isTrump(c, state)) trumpCost += setKeepValue([c], state) - sumPoints([c]);
  // Leading several low cards together makes opponents give up more cards.
  const lowBonus = set.filter((c) => sumPoints([c]) === 0 && !isTrump(c, state)).length > 1 ? 0.8 * k : 0;
  return (1 - p) * gainHold - p * lossBeaten - trumpCost + lowBonus;
}

function chooseLead(state: GameState, me: number, rng: () => number): Move {
  const unknown = unknownCards(state, me);
  const options = leadOptions(state, me);
  let best = options[0];
  let bestScore = -Infinity;
  for (const o of options) {
    const s = scoreLead(state, me, o, unknown) + rng() * 0.01;
    if (s > bestScore) {
      bestScore = s;
      best = o;
    }
  }
  return { type: 'lead', player: me, cards: best };
}

/** Best discard: cheap cards, or — when a partner holds the trick safely — points for the partner. */
function chooseDiscard(state: GameState, me: number, k: number, partnerSafe: boolean): Card[] {
  const hand = state.hands[me];
  if (partnerSafe) {
    // "Smear": give the partner plain point cards, keep trumps.
    const plain = hand.filter((c) => !isTrump(c, state)).sort((a, b) => sumPoints([b]) - sumPoints([a]));
    if (plain.length >= k) return plain.slice(0, k);
  }
  return cheapestDiscard(hand, k, state);
}

function chooseFollow(state: GameState, me: number): Move {
  const trick = state.trick!;
  const k = trick.count;
  const unknown = unknownCards(state, me);
  const later = laterSeats(state, me);
  const laterOppCards = opponentCards(state, me, later);
  const owner = currentBestOwner(state);
  const partnerHolds = owner !== me && sameTeam(state, owner, me);
  const tablePts = tablePointsEstimate(state, me);

  if (partnerHolds) {
    const pOver = beatProbability(trick.plays[trick.bestIndex].cards, unknown, laterOppCards, state);
    return { type: 'discard', player: me, cards: chooseDiscard(state, me, k, pOver < 0.35) };
  }

  const { beats } = followOptions(state, me);
  const discard = chooseDiscard(state, me, k, false);
  const discardScore = -sumPoints(discard) - 0.1 * setKeepValue(discard, state);

  let bestBeat: Card[] | null = null;
  let bestScore = -Infinity;
  for (const set of beats) {
    const pHold = 1 - beatProbability(set, unknown, laterOppCards, state);
    const pts = sumPoints(set);
    const spent = setKeepValue(set, state) - pts; // trump power used up
    const score = pHold * (tablePts + pts) - (1 - pHold) * pts - spent * 0.6;
    if (score > bestScore) {
      bestScore = score;
      bestBeat = set;
    }
  }
  if (bestBeat && bestScore > discardScore) return { type: 'beat', player: me, cards: bestBeat };
  return { type: 'discard', player: me, cards: discard };
}

/** Medium: sensible heuristics, only public information. */
export function mediumMove(state: GameState, me: number, ctx: AiContext): Move {
  switch (state.phase) {
    case 'combo':
      return { type: 'combo', player: me, declare: true };
    case 'redeal':
      return { type: 'redeal', player: me, redeal: true }; // TAXMIN: AI always asks for a redeal of a 0-point hand
    case 'blind':
      return { type: 'blind', player: me, blind: false };
    case 'lead':
      if (state.blind[me]) return pick(legalMoves(state), ctx.rng);
      return chooseLead(state, me, ctx.rng);
    case 'follow':
      if (state.blind[me]) return pick(legalMoves(state), ctx.rng);
      return chooseFollow(state, me);
    default: {
      const moves = legalMoves(state);
      return moves[0];
    }
  }
}

/**
 * Fast policy for Monte-Carlo playouts: cheap greedy rules, no card counting.
 * Must be quick — it runs thousands of times per decision.
 */
export function quickMove(state: GameState, me: number, rng: () => number): Move {
  switch (state.phase) {
    case 'combo':
      return { type: 'combo', player: me, declare: true };
    case 'redeal':
      return { type: 'redeal', player: me, redeal: false };
    case 'blind':
      return { type: 'blind', player: me, blind: false };
    case 'lead': {
      const hand = state.hands[me];
      if (state.blind[me]) return { type: 'blindPlay', player: me, cards: [pick(hand, rng)] };
      // Lead the cheapest single card (random tie-break), sometimes a pair of low cards.
      let best = hand[0];
      let bestV = Infinity;
      for (const c of hand) {
        const v = setKeepValue([c], state) + rng() * 0.5;
        if (v < bestV) {
          bestV = v;
          best = c;
        }
      }
      return { type: 'lead', player: me, cards: [best] };
    }
    case 'follow': {
      const trick = state.trick!;
      const k = trick.count;
      const hand = state.hands[me];
      if (state.blind[me]) {
        const sets = combinations(hand, k);
        return { type: 'blindPlay', player: me, cards: pick(sets, rng) };
      }
      const owner = currentBestOwner(state);
      const discard = cheapestDiscard(hand, k, state);
      if (owner !== me && sameTeam(state, owner, me)) return { type: 'discard', player: me, cards: discard };
      const { beats } = followOptions(state, me);
      if (beats.length === 0) return { type: 'discard', player: me, cards: discard };
      let best = beats[0];
      let bestCost = Infinity;
      for (const s of beats) {
        const cost = setKeepValue(s, state) - sumPoints(s);
        if (cost < bestCost) {
          bestCost = cost;
          best = s;
        }
      }
      let table = 0;
      for (const p of trick.plays) table += sumPoints(p.cards);
      if (bestCost < 1 || table + sumPoints(best) >= bestCost * 1.2 || sumPoints(discard) > 2) {
        return { type: 'beat', player: me, cards: best };
      }
      return { type: 'discard', player: me, cards: discard };
    }
    default:
      return legalMoves(state)[0];
  }
}
