import type { AiLevel, GameState, Move } from '../types';
import type { AiContext, AiFn } from './common';
import { easyMove } from './easy';
import { hardMove } from './hard';
import { mediumMove } from './medium';

export type { AiContext, AiFn } from './common';

export const AI: Readonly<Record<AiLevel, AiFn>> = {
  easy: easyMove,
  medium: mediumMove,
  hard: hardMove,
};

export function chooseMove(level: AiLevel, state: GameState, player: number, ctx: AiContext): Move {
  return AI[level](state, player, ctx);
}
