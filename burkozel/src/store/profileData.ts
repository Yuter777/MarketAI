/**
 * Player profile data and rules (shared by the app and the web site): avatars,
 * missions, levels. Saved on the device and (when connected) in the cloud.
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

export const PROFILE_KEY = 'bura.profile.v1';

export const ZERO: Record<Counter, number> = { games: 0, wins: 0, roundsWon: 0, tricks: 0, combos: 0, buras: 0, winsHard: 0, wins2x2: 0, bigRounds: 0 };

export const EMPTY_PROFILE: ProfileData = {
  name: '',
  avatar: 3,
  xp: 0,
  coins: 100,
  counters: { ...ZERO },
  claimed: { ...ZERO },
  updatedAt: 0,
};

export function normalizeProfile(p: Partial<ProfileData> | null): ProfileData {
  const base = { ...EMPTY_PROFILE, ...(p ?? {}) };
  return { ...base, counters: { ...ZERO, ...(p?.counters ?? {}) }, claimed: { ...ZERO, ...(p?.claimed ?? {}) } };
}

export interface LevelUp {
  level: number;
  coins: number;
}

/** Missions with a reward waiting to be claimed. */
export function claimableCount(p: Pick<ProfileData, 'counters' | 'claimed'>): number {
  return MISSIONS.filter((m) => p.claimed[m.id] < m.targets.length && p.counters[m.id] >= m.targets[p.claimed[m.id]]).length;
}
