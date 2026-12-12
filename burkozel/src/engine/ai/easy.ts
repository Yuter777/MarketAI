import { legalMoves } from '../game';
import type { GameState, Move } from '../types';
import { type AiContext, pick } from './common';

/** Easy: a uniformly random legal move — always within the rules, never clever. */
export function easyMove(state: GameState, player: number, ctx: AiContext): Move {
  const moves = legalMoves(state);
  if (moves.length === 0) throw new Error(`No legal moves for seat ${player} in phase ${state.phase}`);
  return pick(moves, ctx.rng);
}
