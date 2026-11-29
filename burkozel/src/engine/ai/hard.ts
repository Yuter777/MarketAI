import { sumPoints } from '../deck';
import { applyMove, currentActor, legalMoves } from '../game';
import type { Card, GameState, Move } from '../types';
import { determinize } from '../view';
import { type AiContext, setKeepValue } from './common';
import { mediumMove, quickMove } from './medium';

const DEFAULT_BUDGET_MS = 700;
const DEFAULT_MAX_PLAYOUTS = 400;
const MIN_PLAYOUTS = 24;
const MAX_ROLLOUT_STEPS = 400;

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Round outcome from `me`'s team's point of view: avoid penalties first, then take points. */
export function utility(state: GameState, me: number): number {
  const team = state.players[me].team;
  const r = state.roundResult;
  if (!r) return 0;
  const pen = r.penalties[team] / Math.max(1, r.multiplier);
  const worstOpp = Math.max(
    0,
    ...r.activeTeams.filter((t) => t !== team).map((t) => r.penalties[t] / Math.max(1, r.multiplier)),
  );
  return -pen + 0.5 * worstOpp + (0.6 * r.points[team]) / 120;
}

/** Play a determinized state to the end of the round with the fast policy. */
export function rollout(start: GameState, me: number, rng: () => number): number {
  let s = start;
  for (let i = 0; i < MAX_ROLLOUT_STEPS; i++) {
    if (s.phase === 'roundEnd' || s.phase === 'gameOver') return utility(s, me);
    if (s.phase === 'trickEnd') {
      s = applyMove(s, { type: 'collect' });
      continue;
    }
    const actor = currentActor(s);
    if (actor === null) break;
    s = applyMove(s, quickMove(s, actor, rng));
  }
  return utility(s, me);
}

function key(m: Move): string {
  return 'cards' in m ? `${m.type}:${m.cards.slice().sort((a, b) => a - b).join(',')}` : m.type;
}

/** Candidate moves for the search: all leads/beats, plus the few cheapest discards. */
function candidates(state: GameState): Move[] {
  const moves = legalMoves(state);
  const seen = new Set<string>();
  const leadsAndBeats: Move[] = [];
  const discards: { m: Move; cost: number; pts: number }[] = [];
  for (const m of moves) {
    const k = key(m);
    if (seen.has(k)) continue;
    seen.add(k);
    if (m.type === 'discard') {
      const cards: Card[] = m.cards;
      discards.push({ m, cost: setKeepValue(cards, state) - 0.3 * sumPoints(cards), pts: sumPoints(cards) });
    } else leadsAndBeats.push(m);
  }
  // Keep the cheapest discards, plus the one giving away most points (useful when a partner holds the trick).
  discards.sort((a, b) => a.cost - b.cost);
  const keep = discards.slice(0, 3);
  let smear = discards[0];
  for (const d of discards) if (d.pts > (smear?.pts ?? -1)) smear = d;
  if (smear && !keep.includes(smear)) keep.push(smear);
  return [...leadsAndBeats, ...keep.map((d) => d.m)];
}

/**
 * Hard: card counting + Monte-Carlo. For every candidate move, sample the
 * hidden cards many times (determinization), play the round out with a fast
 * policy and keep the move with the best average outcome.
 */
export function hardMove(state: GameState, me: number, ctx: AiContext): Move {
  if (state.phase !== 'lead' && state.phase !== 'follow') return mediumMove(state, me, ctx);
  if (state.blind[me]) return mediumMove(state, me, ctx);
  const cands = candidates(state);
  if (cands.length === 1) return cands[0];

  const budget = ctx.timeBudgetMs ?? DEFAULT_BUDGET_MS;
  const maxPlayouts = ctx.maxPlayouts ?? DEFAULT_MAX_PLAYOUTS;
  const totals = new Array<number>(cands.length).fill(0);
  let n = 0;
  const t0 = now();
  while (n < maxPlayouts) {
    // Same sample for every candidate (common random numbers ⇒ fairer comparison).
    const world = determinize(state, me, ctx.rng);
    for (let i = 0; i < cands.length; i++) {
      totals[i] += rollout(applyMove(world, cands[i]), me, ctx.rng);
    }
    n++;
    if (n >= MIN_PLAYOUTS && now() - t0 > budget) break;
  }
  let best = 0;
  for (let i = 1; i < cands.length; i++) if (totals[i] > totals[best]) best = i;
  return cands[best];
}
