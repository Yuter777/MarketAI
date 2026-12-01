import { create } from 'zustand';
import { LEVEL_UP_COINS, MISSIONS, PROFILE_KEY, avatarUnlockLevel, levelInfo, normalizeProfile, type Counter, type LevelUp, type ProfileData } from './profileData';
import { loadJson, saveJson } from './storage';

export * from './profileData';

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
  saveJson(PROFILE_KEY, p);
}

export const useProfile = create<ProfileStore>((set, get) => {
  const commit = (patch: Partial<ProfileData>) => {
    set({ ...patch, updatedAt: Date.now() });
    persist(get().data());
  };
  return {
    ...normalizeProfile(loadJson<Partial<ProfileData> | null>(PROFILE_KEY, null)),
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
      set({ ...normalizeProfile(p) });
      persist(get().data());
    },
  };
});
