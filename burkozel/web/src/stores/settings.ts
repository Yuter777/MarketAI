import { DEFAULT_SETTINGS, SETTINGS_KEY, sanitizeSettings, type AppSettings } from '@core/store/settingsData';
import { loadJson, saveJson } from '@core/store/storage';
import { defineStore } from 'pinia';

/** Player settings (language, table, sound, last game choices), kept in this browser. */
export const useSettings = defineStore('settings', {
  state: (): AppSettings => ({ ...DEFAULT_SETTINGS, ...sanitizeSettings(loadJson<Partial<AppSettings>>(SETTINGS_KEY, {})) }),
  actions: {
    set<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
      (this.$state as AppSettings)[key] = value;
      saveJson(SETTINGS_KEY, { ...this.$state });
    },
  },
});
