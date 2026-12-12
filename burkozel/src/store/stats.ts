import { create } from 'zustand';
import type { Mode } from '../engine/types';
import { EMPTY_STATS, STATS_KEY, withGame, withRound, type Stats } from './statsData';
import { loadJson, saveJson } from './storage';

export * from './statsData';

interface StatsStore extends Stats {
  recordRound: (won: boolean) => void;
  recordGame: (mode: Mode, won: boolean) => void;
  reset: () => void;
}

function persist(s: Stats): void {
  const { gamesPlayed, gamesWon, roundsPlayed, roundsWon, streak, bestStreak, byMode } = s;
  saveJson(STATS_KEY, { gamesPlayed, gamesWon, roundsPlayed, roundsWon, streak, bestStreak, byMode });
}

export const useStats = create<StatsStore>((set, get) => ({
  ...EMPTY_STATS,
  ...loadJson<Partial<Stats>>(STATS_KEY, {}),
  recordRound: (won) => {
    set((s) => withRound(s, won));
    persist(get());
  },
  recordGame: (mode, won) => {
    set((s) => withGame(s, mode, won));
    persist(get());
  },
  reset: () => {
    set({ ...EMPTY_STATS });
    persist(EMPTY_STATS);
  },
}));
