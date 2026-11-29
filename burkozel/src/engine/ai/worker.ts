/// <reference lib="webworker" />
import { makeRng } from '../deck';
import type { AiLevel, GameState, Move } from '../types';
import { chooseMove } from './index';

export interface AiRequest {
  id: number;
  level: AiLevel;
  state: GameState;
  player: number;
  seed: number;
  timeBudgetMs: number;
}

export interface AiResponse {
  id: number;
  move?: Move;
  error?: string;
}

self.onmessage = (e: MessageEvent<AiRequest>) => {
  const { id, level, state, player, seed, timeBudgetMs } = e.data;
  try {
    const move = chooseMove(level, state, player, { rng: makeRng(seed), timeBudgetMs });
    (self as unknown as Worker).postMessage({ id, move } satisfies AiResponse);
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) } satisfies AiResponse);
  }
};
