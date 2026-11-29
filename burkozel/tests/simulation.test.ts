import { describe, expect, it } from 'vitest';
import { chooseMove } from '../src/engine/ai';
import { makeRng } from '../src/engine/deck';
import { applyMove, createGame, currentActor, totalPointsInPlay } from '../src/engine/game';
import type { AiLevel, GameState, Mode, RuleSettings } from '../src/engine/types';
import { rules } from './helpers';

const MAX_STEPS = 20000;

interface SimStats {
  games: number;
  rounds: number;
  winners: number[];
}

function playGame(settings: RuleSettings, seed: number, levels: AiLevel[], stats: SimStats): GameState {
  const n = settings.mode === '2' ? 2 : settings.mode === '3' ? 3 : 4;
  let g = createGame({ settings, seed, humans: new Array(n).fill(false) });
  const rng = makeRng(seed * 7919 + 1);
  for (let step = 0; step < MAX_STEPS; step++) {
    if (g.phase === 'gameOver') {
      stats.games++;
      stats.winners[g.winnerTeam] = (stats.winners[g.winnerTeam] ?? 0) + 1;
      return g;
    }
    // Invariant: the 120 points are always all somewhere.
    if (totalPointsInPlay(g) !== 120) throw new Error(`points leak at step ${step}`);
    if (g.phase === 'trickEnd') {
      g = applyMove(g, { type: 'collect' });
      continue;
    }
    if (g.phase === 'roundEnd') {
      const r = g.roundResult!;
      const sum = r.activeTeams.reduce((a, t) => a + r.points[t], 0);
      if (r.buraWinner < 0 && sum !== 120) throw new Error(`round points ${sum} ≠ 120`);
      stats.rounds++;
      g = applyMove(g, { type: 'nextRound' });
      continue;
    }
    const actor = currentActor(g);
    if (actor === null) throw new Error(`stuck in phase ${g.phase}`);
    g = applyMove(g, chooseMove(levels[actor], g, actor, { rng, timeBudgetMs: 5, maxPlayouts: 8 }));
  }
  throw new Error(`game ${seed} did not finish in ${MAX_STEPS} steps`);
}

describe('full-game simulation', () => {
  it('4 easy AIs play 1000 games without errors or endless loops; every round sums to 120', () => {
    const stats: SimStats = { games: 0, rounds: 0, winners: [] };
    for (let seed = 1; seed <= 1000; seed++) {
      const g = playGame(rules({ mode: '4' }), seed, ['easy', 'easy', 'easy', 'easy'], stats);
      expect(g.winnerTeam).toBeGreaterThanOrEqual(0);
      // exactly one player left, everyone else reached the 12-point limit
      expect(g.teams.filter((t) => !t.out)).toHaveLength(1);
      expect(g.teams.filter((t) => t.out).every((t) => t.penalty >= 12)).toBe(true);
    }
    expect(stats.games).toBe(1000);
    expect(stats.rounds).toBeGreaterThan(1000);
  });

  const variants: { mode: Mode; extra: Partial<RuleSettings> }[] = [
    { mode: '2', extra: {} },
    { mode: '3', extra: { combos: 'first', fourEnds: true } },
    { mode: '2x2', extra: { combos: 'always', buraWinsRound: true, redeal: true } },
    { mode: '4', extra: { combos: 'off', hideTrump: true } },
    { mode: '2', extra: { combos: 'always', fourEnds: true, buraWinsRound: true, redeal: true, hideTrump: true } },
  ];
  for (const v of variants) {
    it(`mode ${v.mode} ${JSON.stringify(v.extra)}: 150 easy/medium games finish cleanly`, () => {
      const stats: SimStats = { games: 0, rounds: 0, winners: [] };
      for (let seed = 1; seed <= 150; seed++) {
        playGame(rules({ mode: v.mode, ...v.extra }), seed, ['medium', 'easy', 'medium', 'easy'], stats);
      }
      expect(stats.games).toBe(150);
    });
  }

  it('hard AI (tiny budget) plays complete games legally', () => {
    const stats: SimStats = { games: 0, rounds: 0, winners: [] };
    for (let seed = 1; seed <= 6; seed++) {
      playGame(rules({ mode: '3', combos: 'always', hideTrump: seed % 2 === 0 }), seed, ['hard', 'medium', 'easy'], stats);
    }
    expect(stats.games).toBe(6);
  });
});
