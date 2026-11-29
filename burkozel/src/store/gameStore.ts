import { create } from 'zustand';
import { IllegalMoveError, applyMove, createGame } from '../engine/game';
import type { Card, GameEvent, GameState, Move } from '../engine/types';
import { type TKey, translate } from '../i18n';
import { seatName } from '../ui/names';
import { playSound } from '../ui/sound';
import { rulesFrom, useSettings } from './settings';
import { useStats } from './stats';
import { loadJson, removeKey, saveJson } from './storage';

export type Screen = 'menu' | 'settings' | 'rules' | 'stats' | 'game';

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'good' | 'bad' | 'combo';
}

interface SaveData {
  game: GameState;
  resultRecorded: boolean;
}

const SAVE_KEY = 'burkozel.save.v1';
const SAVE_VERSION_KEY = 'burkozel.save.version';
const SAVE_VERSION = 1;

interface GameStore {
  screen: Screen;
  game: GameState | null;
  selected: Card[];
  toasts: Toast[];
  exitDialog: boolean;
  resultRecorded: boolean;
  /** Increments on every applied move, so async AI answers for stale states are dropped. */
  version: number;
  setScreen: (s: Screen) => void;
  newGame: () => void;
  hasSave: () => boolean;
  resume: () => void;
  toggleSelect: (c: Card) => void;
  clearSelection: () => void;
  /** Apply a move. Returns false (and shows a toast) if the move was illegal. */
  play: (move: Move) => boolean;
  toast: (text: string, tone?: Toast['tone']) => void;
  dismissToast: (id: number) => void;
  setExitDialog: (open: boolean) => void;
  leaveToMenu: () => void;
}

let toastId = 1;

function loadSave(): SaveData | null {
  if (loadJson<number>(SAVE_VERSION_KEY, 0) !== SAVE_VERSION) return null;
  const s = loadJson<SaveData | null>(SAVE_KEY, null);
  if (!s || !s.game || s.game.phase === 'gameOver') return null;
  return s;
}

function persistGame(game: GameState | null, resultRecorded: boolean): void {
  if (!game || game.phase === 'gameOver') {
    removeKey(SAVE_KEY);
    return;
  }
  saveJson(SAVE_VERSION_KEY, SAVE_VERSION);
  saveJson(SAVE_KEY, { game, resultRecorded } satisfies SaveData);
}

function t(key: TKey, params?: Record<string, string | number>): string {
  return translate(useSettings.getState().lang, key, params);
}

function name(seat: number): string {
  return seatName(seat, useSettings.getState().lang);
}

export const useGame = create<GameStore>((set, get) => ({
  screen: 'menu',
  game: null,
  selected: [],
  toasts: [],
  exitDialog: false,
  resultRecorded: false,
  version: 0,

  setScreen: (screen) => set({ screen }),

  newGame: () => {
    const settings = useSettings.getState();
    const seed = (Math.random() * 0x7fffffff) | 0;
    const game = createGame({ settings: rulesFrom(settings), seed });
    set((s) => ({ game, selected: [], toasts: [], screen: 'game', resultRecorded: false, exitDialog: false, version: s.version + 1 }));
    persistGame(game, false);
    playSound('deal', settings.sound);
  },

  hasSave: () => loadSave() !== null,

  resume: () => {
    const save = loadSave();
    if (!save) return;
    set((s) => ({
      game: save.game,
      resultRecorded: save.resultRecorded,
      selected: [],
      toasts: [],
      screen: 'game',
      exitDialog: false,
      version: s.version + 1,
    }));
  },

  toggleSelect: (c) => {
    const sel = get().selected;
    set({ selected: sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c] });
    playSound('click', useSettings.getState().sound);
  },

  clearSelection: () => set({ selected: [] }),

  play: (move) => {
    const game = get().game;
    if (!game) return false;
    let next: GameState;
    try {
      next = applyMove(game, move);
    } catch (e) {
      if (e instanceof IllegalMoveError) {
        get().toast(t(move.type === 'beat' ? 'cannotBeat' : 'illegal'), 'bad');
        playSound('error', useSettings.getState().sound);
        return false;
      }
      throw e;
    }
    const sound = useSettings.getState().sound;
    if (move.type === 'lead' || move.type === 'beat' || move.type === 'discard' || move.type === 'blindPlay') {
      playSound('card', sound);
    }
    let resultRecorded = get().resultRecorded;
    for (const ev of next.events) handleEvent(ev, next, get().toast, sound);

    // Statistics: each finished round, and the game result once (when the human is out or the game ends).
    if (next.phase === 'roundEnd' || next.phase === 'gameOver') {
      const r = next.roundResult;
      if (r && game.phase !== 'roundEnd' && game.active[0]) {
        useStats.getState().recordRound(r.winners.includes(next.players[0].team));
      }
      const humanOut = next.teams[next.players[0].team].out;
      if (!resultRecorded && (humanOut || next.phase === 'gameOver')) {
        const won = next.phase === 'gameOver' && next.winnerTeam === next.players[0].team;
        useStats.getState().recordGame(next.settings.mode, won);
        playSound(won ? 'win' : 'lose', sound);
        resultRecorded = true;
      }
    }
    set((s) => ({ game: next, selected: [], resultRecorded, version: s.version + 1 }));
    persistGame(next, resultRecorded);
    return true;
  },

  toast: (text, tone = 'info') => {
    const id = toastId++;
    set({ toasts: [{ id, text, tone }] });
    setTimeout(() => get().dismissToast(id), 2200);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),

  setExitDialog: (exitDialog) => set({ exitDialog }),

  leaveToMenu: () => {
    const { game, resultRecorded } = get();
    persistGame(game, resultRecorded);
    set({ screen: 'menu', exitDialog: false, selected: [] });
  },
}));

function handleEvent(ev: GameEvent, state: GameState, toast: GameStore['toast'], sound: boolean): void {
  const me = 'player' in ev && ev.player === 0;
  switch (ev.type) {
    case 'combo':
      toast(t('comboDeclared', { name: name(ev.player), combo: t(`combo_${ev.kind}` as TKey) }), 'combo');
      playSound('combo', sound);
      break;
    case 'redeal':
      toast(me ? t('youRedeal') : t('redealDone', { name: name(ev.player) }));
      playSound('deal', sound);
      break;
    case 'trickWon':
      if (ev.points > 0) {
        const text = me ? t('youTake', { n: ev.points }) : t('takesTrick', { name: name(ev.player), n: ev.points });
        toast(text, state.players[ev.player].team === state.players[0].team ? 'good' : 'info');
      }
      playSound('trick', sound);
      break;
    case 'trumpDrawn':
      toast(me ? t('youTrumpDrawn') : t('trumpDrawn', { name: name(ev.player) }));
      break;
    case 'buraWin':
      toast(me ? t('youBuraWin') : t('buraWin', { name: name(ev.player) }), 'combo');
      playSound('combo', sound);
      break;
    case 'roundStart':
      if (state.round > 1) playSound('deal', sound);
      break;
    case 'roundEnd':
      playSound('round', sound);
      break;
    default:
      break;
  }
}
