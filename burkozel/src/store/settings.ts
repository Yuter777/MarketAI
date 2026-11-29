import { create } from 'zustand';
import { DEFAULT_RULES } from '../engine/game';
import type { AiLevel, ComboMode, Mode, RuleSettings } from '../engine/types';
import type { Lang } from '../i18n';
import { loadJson, saveJson } from './storage';

/** Table felt: a fixed design or a random one for each new game. */
export type TableChoice = 'random' | 1 | 2 | 3 | 4;
export type TableId = 1 | 2 | 3 | 4;
export type CardBackStyle = 'blue' | 'red' | 'green' | 'violet';
/** Corner letters of the court cards and ace: В Д К Т / V D K T / J Q K A. */
export type IndexStyle = 'cyr' | 'lat' | 'intl';
export type SortMode = 'left' | 'right' | 'none';
export type CollectMode = 'tap' | 'auto';

export interface AppSettings {
  lang: Lang;
  table: TableChoice;
  indexStyle: IndexStyle;
  cardBack: CardBackStyle;
  sort: SortMode;
  highlight: boolean;
  collect: CollectMode;
  mode: Mode;
  aiLevel: AiLevel;
  sound: boolean;
  /** First-game "how to play" note has been dismissed. */
  hintSeen: boolean;
  // rules
  hideTrump: boolean;
  blindPlay: boolean;
  combos: ComboMode;
  fourEnds: boolean;
  buraWinsRound: boolean;
  redeal: boolean;
}

const KEY = 'burkozel.settings.v2';

function initialLang(): Lang {
  const l = (typeof navigator !== 'undefined' ? navigator.language : 'uz').toLowerCase();
  if (l.startsWith('en')) return 'en';
  if (l.startsWith('uz')) return 'uz';
  if (/^(ru|kk|be|ky|tg|hy|az|uk)/.test(l)) return 'ru';
  return 'uz';
}

export const DEFAULT_SETTINGS: AppSettings = {
  lang: initialLang(),
  table: 1,
  indexStyle: 'cyr',
  cardBack: 'blue',
  sort: 'left',
  highlight: true,
  collect: 'auto',
  mode: '4',
  aiLevel: 'medium',
  sound: true,
  hintSeen: false,
  hideTrump: DEFAULT_RULES.hideTrump,
  blindPlay: DEFAULT_RULES.blindPlay,
  combos: DEFAULT_RULES.combos,
  fourEnds: DEFAULT_RULES.fourEnds,
  buraWinsRound: DEFAULT_RULES.buraWinsRound,
  redeal: DEFAULT_RULES.redeal,
};

export function rulesFrom(s: AppSettings): RuleSettings {
  return {
    mode: s.mode,
    hideTrump: s.hideTrump,
    blindPlay: s.blindPlay,
    combos: s.combos,
    fourEnds: s.fourEnds,
    buraWinsRound: s.buraWinsRound,
    redeal: s.redeal,
    penaltyLimit: DEFAULT_RULES.penaltyLimit,
  };
}

interface SettingsStore extends AppSettings {
  set: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
}

export const useSettings = create<SettingsStore>((setState, get) => ({
  ...DEFAULT_SETTINGS,
  ...loadJson<Partial<AppSettings>>(KEY, {}),
  set: (key, value) => {
    setState({ [key]: value } as Partial<SettingsStore>);
    const { set: _omit, ...rest } = get();
    void _omit;
    saveJson(KEY, rest);
  },
}));
