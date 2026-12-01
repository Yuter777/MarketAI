import { create } from 'zustand';
import { DEFAULT_SETTINGS, SETTINGS_KEY, sanitizeSettings, type AppSettings } from './settingsData';
import { loadJson, saveJson } from './storage';

export * from './settingsData';

interface SettingsStore extends AppSettings {
  set: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
}

export const useSettings = create<SettingsStore>((setState, get) => ({
  ...DEFAULT_SETTINGS,
  ...sanitizeSettings(loadJson<Partial<AppSettings>>(SETTINGS_KEY, {})),
  set: (key, value) => {
    setState({ [key]: value } as Partial<SettingsStore>);
    const { set: _omit, ...rest } = get();
    void _omit;
    saveJson(SETTINGS_KEY, rest);
  },
}));
