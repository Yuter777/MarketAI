import type { Mode } from '@core/engine/types';
import { EMPTY_STATS, STATS_KEY, withGame, withRound, type Stats } from '@core/store/statsData';
import { loadJson, saveJson } from '@core/store/storage';
import { defineStore } from 'pinia';

/** Games and rounds played/won against the computer, kept in this browser. */
export const useStats = defineStore('stats', {
  state: (): Stats => ({ ...EMPTY_STATS, ...loadJson<Partial<Stats>>(STATS_KEY, {}) }),
  actions: {
    recordRound(won: boolean) {
      this.$patch(withRound(this.$state, won));
      saveJson(STATS_KEY, { ...this.$state });
    },
    recordGame(mode: Mode, won: boolean) {
      this.$patch(withGame(this.$state, mode, won));
      saveJson(STATS_KEY, { ...this.$state });
    },
    reset() {
      this.$patch({ ...EMPTY_STATS });
      saveJson(STATS_KEY, { ...EMPTY_STATS });
    },
  },
});
