import { chooseMove } from '../engine/ai';
import type { AiRequest, AiResponse } from '../engine/ai/worker';
import { makeRng } from '../engine/deck';
import type { AiLevel, GameState, Move } from '../engine/types';

const HARD_BUDGET_MS = 750;
let worker: Worker | null = null;
let workerBroken = false;
let nextId = 1;
const waiting = new Map<number, (r: AiResponse) => void>();

function getWorker(): Worker | null {
  if (workerBroken) return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL('../engine/ai/worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<AiResponse>) => {
      const cb = waiting.get(e.data.id);
      if (cb) {
        waiting.delete(e.data.id);
        cb(e.data);
      }
    };
    worker.onerror = () => {
      workerBroken = true;
      for (const cb of waiting.values()) cb({ id: -1, error: 'worker error' });
      waiting.clear();
      worker = null;
    };
    return worker;
  } catch {
    workerBroken = true;
    return null;
  }
}

function seed(): number {
  return (Math.random() * 0x7fffffff) | 0;
}

/** Medium/easy run inline (fast); hard runs in a Web Worker so the UI never freezes. */
export function requestAiMove(level: AiLevel, state: GameState, player: number): Promise<Move> {
  const inline = (budget: number) => chooseMove(level, state, player, { rng: makeRng(seed()), timeBudgetMs: budget });
  if (level !== 'hard') return Promise.resolve(inline(0));
  const w = getWorker();
  if (!w) return Promise.resolve(chooseMove(level, state, player, { rng: makeRng(seed()), timeBudgetMs: 250 }));
  return new Promise((resolve) => {
    const id = nextId++;
    const timer = setTimeout(() => {
      waiting.delete(id);
      resolve(chooseMove('medium', state, player, { rng: makeRng(seed()) }));
    }, 4000);
    waiting.set(id, (r) => {
      clearTimeout(timer);
      if (r.move) resolve(r.move);
      else resolve(chooseMove('medium', state, player, { rng: makeRng(seed()) }));
    });
    const req: AiRequest = { id, level, state, player, seed: seed(), timeBudgetMs: HARD_BUDGET_MS };
    w.postMessage(req);
  });
}
