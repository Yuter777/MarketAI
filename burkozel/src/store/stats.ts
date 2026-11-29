import { create } from 'zustand';
import type { Mode } from '../engine/types';
import { loadJson, saveJson } from './storage';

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

const KEY = 'burkozel.stats.v1';

const EMPTY: Stats = { gamesPlayed: 0, gamesWon: 0, roundsPlayed: 0, roundsWon: 0, streak: 0, bestStreak: 0, byMode: {} };

interface StatsStore extends Stats {
  recordRound: (won: boolean) => void;
  recordGame: (mode: Mode, won: boolean) => void;
  reset: () => void;
}

function persist(s: Stats): void {
  const { gamesPlayed, gamesWon, roundsPlayed, roundsWon, streak, bestStreak, byMode } = s;
  saveJson(KEY, { gamesPlayed, gamesWon, roundsPlayed, roundsWon, streak, bestStreak, byMode });
}

export const useStats = create<StatsStore>((set, get) => ({
  ...EMPTY,
  ...loadJson<Partial<Stats>>(KEY, {}),
  recordRound: (won) => {
    set((s) => ({ roundsPlayed: s.roundsPlayed + 1, roundsWon: s.roundsWon + (won ? 1 : 0) }));
    persist(get());
  },
  recordGame: (mode, won) => {
    set((s) => {
      const m = s.byMode[mode] ?? { played: 0, won: 0 };
      const streak = won ? s.streak + 1 : 0;
      return {
        gamesPlayed: s.gamesPlayed + 1,
        gamesWon: s.gamesWon + (won ? 1 : 0),
        streak,
        bestStreak: Math.max(s.bestStreak, streak),
        byMode: { ...s.byMode, [mode]: { played: m.played + 1, won: m.won + (won ? 1 : 0) } },
      };
    });
    persist(get());
  },
  reset: () => {
    set({ ...EMPTY });
    persist(EMPTY);
  },
}));
