import type { Mode } from '../engine/types';

export interface ModeStats {
  played: number;
  won: number;
}

export interface Stats {
  gamesPlayed: number;
  gamesWon: number;
  roundsPlayed: number;
  roundsWon: number;
  streak: number;
  bestStreak: number;
  byMode: Partial<Record<Mode, ModeStats>>;
}

export const STATS_KEY = 'burkozel.stats.v1';

export const EMPTY_STATS: Stats = { gamesPlayed: 0, gamesWon: 0, roundsPlayed: 0, roundsWon: 0, streak: 0, bestStreak: 0, byMode: {} };

/** Stats after one more round. */
export function withRound(s: Stats, won: boolean): Stats {
  return { ...s, roundsPlayed: s.roundsPlayed + 1, roundsWon: s.roundsWon + (won ? 1 : 0) };
}

/** Stats after one more game in `mode`. */
export function withGame(s: Stats, mode: Mode, won: boolean): Stats {
  const m = s.byMode[mode] ?? { played: 0, won: 0 };
  const streak = won ? s.streak + 1 : 0;
  return {
    ...s,
    gamesPlayed: s.gamesPlayed + 1,
    gamesWon: s.gamesWon + (won ? 1 : 0),
    streak,
    bestStreak: Math.max(s.bestStreak, streak),
    byMode: { ...s.byMode, [mode]: { played: m.played + 1, won: m.won + (won ? 1 : 0) } },
  };
}
