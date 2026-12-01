import {
  LEVEL_UP_COINS,
  MISSIONS,
  PROFILE_KEY,
  avatarUnlockLevel,
  levelInfo,
  normalizeProfile,
  type Counter,
  type LevelUp,
  type ProfileData,
} from '@core/store/profileData';
import { loadJson, saveJson } from '@core/store/storage';
import { defineStore } from 'pinia';

/** Name, avatar, experience, coins and missions, kept in this browser (same rules as the apps). */
export const useProfile = defineStore('profile', {
  state: () => ({
    ...normalizeProfile(loadJson<Partial<ProfileData> | null>(PROFILE_KEY, null)),
    /** Set when a level was reached; the UI shows it and clears it. */
    levelUp: null as LevelUp | null,
  }),
  actions: {
    data(): ProfileData {
      const { name, avatar, xp, coins, counters, claimed, updatedAt } = this;
      return { name, avatar, xp, coins, counters: { ...counters }, claimed: { ...claimed }, updatedAt };
    },
    commit(patch: Partial<ProfileData>) {
      Object.assign(this, patch, { updatedAt: Date.now() });
      saveJson(PROFILE_KEY, this.data());
    },
    setName(name: string) {
      this.commit({ name: name.slice(0, 16) });
    },
    setAvatar(n: number) {
      if (avatarUnlockLevel(n) > levelInfo(this.xp).level) return;
      this.commit({ avatar: n });
    },
    count(c: Counter, by = 1) {
      this.commit({ counters: { ...this.counters, [c]: this.counters[c] + by } });
    },
    gainXp(gain: number) {
      const before = levelInfo(this.xp).level;
      const xp = this.xp + gain;
      const after = levelInfo(xp).level;
      const bonus = (after - before) * LEVEL_UP_COINS;
      this.commit({ xp, coins: this.coins + bonus });
      if (after > before) this.levelUp = { level: after, coins: bonus };
    },
    claim(id: Counter): boolean {
      const def = MISSIONS.find((m) => m.id === id);
      const tier = this.claimed[id];
      if (!def || tier >= def.targets.length || this.counters[id] < def.targets[tier]) return false;
      this.commit({ coins: this.coins + def.coins[tier], claimed: { ...this.claimed, [id]: tier + 1 } });
      this.gainXp(def.xp[tier]);
      return true;
    },
    clearLevelUp() {
      this.levelUp = null;
    },
  },
});
