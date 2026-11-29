import { create } from 'zustand';
import { loadJson, saveJson } from './storage';

/**
 * Player profile: name, avatar, experience/levels, coins, mission progress.
 * Saved on the device and (when connected) in the cloud.
 */

export const AVATAR_COUNT = 24;
/** Avatars 1..FREE_AVATARS are free; the rest open with levels (see avatarUnlockLevel). */
export const FREE_AVATARS = 8;

export function avatarSrc(n: number): string {
  return `${import.meta.env.BASE_URL}avatars/av-${String(Math.min(AVATAR_COUNT, Math.max(1, n))).padStart(2, '0')}.svg`;
}

/** Level needed to unlock avatar n. */
export function avatarUnlockLevel(n: number): number {
  return n <= FREE_AVATARS ? 1 : 2 + Math.floor((n - FREE_AVATARS - 1) / 2);
}

/** Fixed avatars for the computer players by seat. */
export const BOT_AVATARS: Record<number, number> = { 1: 1, 2: 4, 3: 7 };

export type Counter = 'games' | 'wins' | 'roundsWon' | 'tricks' | 'combos' | 'buras' | 'winsHard' | 'wins2x2' | 'bigRounds';

export interface MissionDef {
  id: Counter;
  /** Targets for each tier; the reward grows with the tier. */
  targets: number[];
  coins: number[];
  xp: number[];
}

export const MISSIONS: MissionDef[] = [
  { id: 'wins', targets: [1, 3, 10, 25, 50, 100], coins: [50, 100, 200, 400, 800, 1500], xp: [40, 80, 150, 300, 500, 900] },
  { id: 'roundsWon', targets: [3, 10, 30, 100, 250], coins: [40, 80, 160, 400, 800], xp: [30, 60, 120, 300, 600] },
  { id: 'buras', targets: [1, 3, 10, 25], coins: [80, 150, 400, 900], xp: [60, 120, 300, 700] },
  { id: 'combos', targets: [1, 5, 20, 50], coins: [40, 100, 250, 600], xp: [30, 80, 200, 450] },
  { id: 'tricks', targets: [20, 100, 300, 1000], coins: [40, 100, 250, 700], xp: [30, 80, 200, 500] },
  { id: 'winsHard', targets: [1, 5, 20], coins: [150, 400, 1000], xp: [100, 300, 800] },
  { id: 'wins2x2', targets: [1, 5, 20], coins: [80, 250, 700], xp: [60, 200, 500] },
  { id: 'bigRounds', targets: [5, 25, 100], coins: [60, 200, 600], xp: [40, 150, 450] },
];

/** XP needed to go from `level` to `level + 1`. */
export function xpForLevel(level: number): number {
  return 100 + (level - 1) * 60;
}

export function levelInfo(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let rest = xp;
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level);
    level++;
  }
  return { level, into: rest, need: xpForLevel(level) };
}

/** Coins given on every level-up. */
export const LEVEL_UP_COINS = 50;

export interface ProfileData {
  name: string;
  avatar: number;
  xp: number;
  coins: number;
  counters: Record<Counter, number>;
  /** Mission tiers already claimed, per mission. */
  claimed: Record<Counter, number>;
  /** ms timestamp of the last change (used to pick the newer copy when syncing). */
  updatedAt: number;
}

const KEY = 'bura.profile.v1';

const ZERO: Record<Counter, number> = { games: 0, wins: 0, roundsWon: 0, tricks: 0, combos: 0, buras: 0, winsHard: 0, wins2x2: 0, bigRounds: 0 };

export const EMPTY_PROFILE: ProfileData = {
  name: '',
  avatar: 11,
  xp: 0,
  coins: 100,
  counters: { ...ZERO },
  claimed: { ...ZERO },
  updatedAt: 0,
};

function normalize(p: Partial<ProfileData> | null): ProfileData {
  const base = { ...EMPTY_PROFILE, ...(p ?? {}) };
  return { ...base, counters: { ...ZERO, ...(p?.counters ?? {}) }, claimed: { ...ZERO, ...(p?.claimed ?? {}) } };
}

export interface LevelUp {
  level: number;
  coins: number;
}

interface ProfileStore extends ProfileData {
  /** Set by gainXp when a level was reached; the UI shows it and clears it. */
  levelUp: LevelUp | null;
  setName: (name: string) => void;
  setAvatar: (n: number) => void;
  count: (c: Counter, by?: number) => void;
  gainXp: (xp: number) => void;
  claim: (id: Counter) => boolean;
  clearLevelUp: () => void;
  /** Replace everything (cloud restore). */
  replace: (p: ProfileData) => void;
  data: () => ProfileData;
}

function persist(p: ProfileData): void {
  saveJson(KEY, p);
}

export const useProfile = create<ProfileStore>((set, get) => {
  const commit = (patch: Partial<ProfileData>) => {
    set({ ...patch, updatedAt: Date.now() });
    persist(get().data());
  };
  return {
    ...normalize(loadJson<Partial<ProfileData> | null>(KEY, null)),
    levelUp: null,
    data: () => {
      const { name, avatar, xp, coins, counters, claimed, updatedAt } = get();
      return { name, avatar, xp, coins, counters, claimed, updatedAt };
    },
    setName: (name) => commit({ name: name.slice(0, 16) }),
    setAvatar: (avatar) => {
      if (avatarUnlockLevel(avatar) > levelInfo(get().xp).level) return;
      commit({ avatar });
    },
    count: (c, by = 1) => commit({ counters: { ...get().counters, [c]: get().counters[c] + by } }),
    gainXp: (gain) => {
      const before = levelInfo(get().xp).level;
      const xp = get().xp + gain;
      const after = levelInfo(xp).level;
      const bonus = (after - before) * LEVEL_UP_COINS;
      commit({ xp, coins: get().coins + bonus });
      if (after > before) set({ levelUp: { level: after, coins: bonus } });
    },
    claim: (id) => {
      const def = MISSIONS.find((m) => m.id === id);
      const tier = get().claimed[id];
      if (!def || tier >= def.targets.length || get().counters[id] < def.targets[tier]) return false;
      commit({ coins: get().coins + def.coins[tier], claimed: { ...get().claimed, [id]: tier + 1 } });
      get().gainXp(def.xp[tier]);
      return true;
    },
    clearLevelUp: () => set({ levelUp: null }),
    replace: (p) => {
      set({ ...normalize(p) });
      persist(get().data());
    },
  };
});

/** Missions with a reward waiting to be claimed. */
export function claimableCount(p: Pick<ProfileData, 'counters' | 'claimed'>): number {
  return MISSIONS.filter((m) => p.claimed[m.id] < m.targets.length && p.counters[m.id] >= m.targets[p.claimed[m.id]]).length;
}
