import { create } from 'zustand';
import { DEFAULT_RULES } from '../engine/game';
import type { AiLevel, Mode, RuleSettings } from '../engine/types';
import type { Lang } from '../i18n';
import { loadJson, saveJson } from './storage';

/** Table felt: a fixed design or a random one for each new game. */
export type TableChoice = 'random' | 1 | 2 | 3 | 4;
export type TableId = 1 | 2 | 3 | 4;
export type CardBackStyle = 'blue' | 'red';
export type CollectMode = 'tap' | 'auto';
export type Speed = 'normal' | 'fast';

export interface AppSettings {
  lang: Lang;
  table: TableChoice;
  cardBack: CardBackStyle;
  collect: CollectMode;
  sound: boolean;
  /** First-game "how to play" note has been dismissed. */
  hintSeen: boolean;
  // --- last choices on the "new game" screen ---
  mode: Mode;
  aiLevel: AiLevel;
  speed: Speed;
  trumpChange: boolean;
  buraWinsRound: boolean;
  redeal: boolean;
  /** The game is played until someone reaches this many penalty points. */
  penaltyLimit: PenaltyLimit;
}

export type PenaltyLimit = 12 | 24;
export const PENALTY_LIMITS: readonly PenaltyLimit[] = [12, 24];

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
  cardBack: 'blue',
  collect: 'auto',
  sound: true,
  hintSeen: false,
  mode: '4',
  aiLevel: 'medium',
  speed: 'normal',
  trumpChange: DEFAULT_RULES.trumpChange,
  buraWinsRound: DEFAULT_RULES.buraWinsRound,
  redeal: DEFAULT_RULES.redeal,
  penaltyLimit: 12,
};

/** Bura (four trumps) is always on — it is part of the game. */
export function rulesFrom(s: AppSettings): RuleSettings {
  return {
    mode: s.mode,
    combos: 'always',
    buraWinsRound: s.buraWinsRound,
    redeal: s.redeal,
    trumpChange: s.trumpChange,
    penaltyLimit: s.penaltyLimit,
  };
}

interface SettingsStore extends AppSettings {
  set: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
}

/** Stored settings from an older version may hold values that no longer exist. */
function sanitize(saved: Partial<AppSettings>): Partial<AppSettings> {
  const out = { ...saved } as Record<string, unknown>;
  if (out.cardBack !== 'blue' && out.cardBack !== 'red') delete out.cardBack;
  if (!PENALTY_LIMITS.includes(out.penaltyLimit as PenaltyLimit)) delete out.penaltyLimit;
  for (const old of ['indexStyle', 'sort', 'highlight', 'combos', 'hideTrump', 'blindPlay', 'fourEnds']) delete out[old];
  return out as Partial<AppSettings>;
}

export const useSettings = create<SettingsStore>((setState, get) => ({
  ...DEFAULT_SETTINGS,
  ...sanitize(loadJson<Partial<AppSettings>>(KEY, {})),
  set: (key, value) => {
    setState({ [key]: value } as Partial<SettingsStore>);
    const { set: _omit, ...rest } = get();
    void _omit;
    saveJson(KEY, rest);
  },
}));
