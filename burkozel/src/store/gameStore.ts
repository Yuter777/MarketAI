import { create } from 'zustand';
import { suitOf } from '../engine/deck';
import { IllegalMoveError, applyMove, createGame, hasForfeited, maxLeadCount } from '../engine/game';
import type { Card, GameEvent, GameState, Move, Suit } from '../engine/types';
import { type TKey, translate } from '../i18n';
import { api, sb, userId } from '../online/client';
import { setSeatIdentities, type SeatIdentity } from '../online/identity';
import { seatName } from '../ui/names';
import { rememberLaunch } from '../ui/game/launch';
import { autoSelection, humanTurn, playSelection } from './gameRules';
import { playSound } from '../ui/sound';
import { resolveTable } from '../ui/theme';
import { rulesFrom, useSettings, type TableId } from './settings';
import { useProfile } from './profile';
import { useStats } from './stats';
import { loadJson, removeKey, saveJson } from './storage';

export { autoSelection, comboKindForHuman, humanTurn, playSelection } from './gameRules';

export type Screen = 'home' | 'newGame' | 'profile' | 'settings' | 'rules' | 'game' | 'online' | 'room';
/** Round intro: the deal animation runs, then play. */
export type Intro = 'dealing' | 'done';

export interface Toast {
  id: number;
  text: string;
}

export interface Bubble {
  id: number;
  text: string;
}

interface SaveData {
  game: GameState;
  resultRecorded: boolean;
  tableId: TableId;
}

const SAVE_KEY = 'burkozel.save.v2';
const HUMAN = 0;

/** An online game being shown: the server decides, this phone shows its own view. */
export interface OnlineMatch {
  roomId: string;
  gameId: string;
  /** Last view version shown. */
  version: number;
  /** When (local clock, ms) the server will take the next step if nobody moves. */
  deadlineAt: number;
  /** How long that wait is in all (ms) — the turn timer around the avatar runs down over it. */
  deadlineTotal: number;
  /** A move of ours is on its way to the server. */
  sending: boolean;
}

/** A row of `seat_views` as the server writes it (the server also sends the caller's row back with each answer). */
export interface OnlineView {
  game_id?: string;
  version: number;
  deadline: string;
  updated_at: string;
  view: GameState;
}

interface GameStore {
  screen: Screen;
  game: GameState | null;
  tableId: TableId;
  intro: Intro;
  selected: Card[];
  toast: Toast | null;
  banner: { id: number; text: string; suit?: Suit } | null;
  bubbles: Partial<Record<number, Bubble>>;
  /** Bumped to make the selected cards shake (invalid action). */
  shake: number;
  exitDialog: boolean;
  aboutOpen: boolean;
  resultRecorded: boolean;
  /** Increments on every applied move, so async AI answers for stale states are dropped. */
  version: number;
  /** Set while an online game is on the table. */
  online: OnlineMatch | null;
  setScreen: (s: Screen) => void;
  /** Open an online game (identities: who sits where, seat 0 = this player). */
  startOnline: (roomId: string, gameId: string, identities: SeatIdentity[]) => void;
  /** A newer view of the online game arrived (`force`: also the same version, to undo a move shown ahead of the server). */
  receiveOnline: (row: OnlineView, force?: boolean) => void;
  /** Leave the online table (a bot finishes the game for us) and go back to the lobby. */
  leaveOnline: () => void;
  newGame: () => void;
  hasSave: () => boolean;
  resume: () => void;
  /** Tap on a card in the human's hand. */
  tapCard: (c: Card) => void;
  /** Tap on the middle of the table: play the selection (lead / beat-or-throw / declare). */
  tapTable: () => void;
  /** A card dragged up onto the table: play it (with the selection it belongs to). */
  dragPlay: (c: Card) => void;
  /** Go on now: the next round (after a round), collect a trick in "on tap" mode. */
  tapScreen: () => void;
  finishDeal: () => void;
  play: (move: Move) => boolean;
  showToast: (text: string) => void;
  setExitDialog: (open: boolean) => void;
  setAbout: (open: boolean) => void;
  leaveToMenu: () => void;
}

let ids = 1;
/** Online: a view that arrived during the deal animation, shown right after it. */
let heldView: OnlineView | null = null;

function loadSave(): SaveData | null {
  const s = loadJson<SaveData | null>(SAVE_KEY, null);
  if (!s || !s.game || s.game.phase === 'gameOver') return null;
  // Saves from older versions may sit in a phase that no longer exists (blind play).
  if (!['redeal', 'combo', 'lead', 'follow', 'trickEnd', 'roundEnd'].includes(s.game.phase)) return null;
  return s;
}

function persistGame(game: GameState | null, resultRecorded: boolean, tableId: TableId): void {
  if (!game || game.phase === 'gameOver') {
    removeKey(SAVE_KEY);
    return;
  }
  saveJson(SAVE_KEY, { game, resultRecorded, tableId } satisfies SaveData);
}

/**
 * Save after the move's animation frame has started: writing the whole game to
 * storage on the same tick as the move made the card animation stutter.
 * Several moves in a row are written once, with the latest state.
 */
let pendingSave: (() => void) | null = null;
function persistSoon(game: GameState | null, resultRecorded: boolean, tableId: TableId): void {
  const first = pendingSave === null;
  pendingSave = () => persistGame(game, resultRecorded, tableId);
  if (!first) return;
  setTimeout(() => {
    const run = pendingSave;
    pendingSave = null;
    run?.();
  }, 120);
}

/** Write a pending save right away (app going to the background, leaving the table). */
export function flushSave(): void {
  const run = pendingSave;
  pendingSave = null;
  run?.();
}

function t(key: TKey, params?: Record<string, string | number>): string {
  return translate(useSettings.getState().lang, key, params);
}

function name(seat: number): string {
  return seatName(seat, useSettings.getState().lang);
}

export const useGame = create<GameStore>((set, get) => {
  const say = (seat: number, key: TKey) => showStatus(get, set, seat, t(key));

  const shake = () => {
    set((s) => ({ shake: s.shake + 1 }));
    playSound('error', useSettings.getState().sound);
  };

  return {
    screen: 'home',
    game: null,
    tableId: 1,
    intro: 'done',
    selected: [],
    toast: null,
    banner: null,
    bubbles: {},
    shake: 0,
    exitDialog: false,
    aboutOpen: false,
    resultRecorded: false,
    version: 0,
    online: null,

    setScreen: (screen) => set({ screen }),

    startOnline: (roomId, gameId, identities) => {
      heldView = null;
      setSeatIdentities(identities);
      set((s) => ({
        online: { roomId, gameId, version: -1, deadlineAt: Date.now() + 30_000, deadlineTotal: 30_000, sending: false },
        game: null,
        intro: 'done',
        selected: [],
        toast: null,
        banner: null,
        bubbles: {},
        screen: 'game',
        resultRecorded: false,
        exitDialog: false,
        tableId: 1,
        version: s.version + 1,
      }));
    },

    receiveOnline: (row, force = false) => {
      const st = get();
      const on = st.online;
      if (!on || !row?.view) return;
      if (row.game_id && row.game_id !== on.gameId) return;
      if (row.version < on.version || (row.version === on.version && !force)) return;
      // the same version again (force): only put the server's cards back, its events were shown already
      const fresh = row.version > on.version;
      const prev = st.game;
      const next = row.view;
      // While the cards are being dealt, later moves wait until the deal animation ends.
      if (fresh && st.intro === 'dealing' && prev && prev.round === next.round && !next.events.some((e) => e.type === 'redeal')) {
        if (!heldView || heldView.version < row.version) heldView = row;
        return;
      }
      const sound = useSettings.getState().sound;
      // a card (set) went onto the table (our own move was shown already, when it was made)
      const plays = (g: GameState | null) => (g?.trick ? g.trick.plays.length : 0);
      if (fresh && prev && next.trick && (plays(next) > plays(prev) || (prev.trick === null && plays(next) > 0))) {
        playSound('card', sound);
        const last = next.trick.plays[next.trick.plays.length - 1];
        if (last.kind !== 'lead') say(last.player, last.kind === 'beat' ? 'stBeat' : 'stThrow');
      }
      let resultRecorded = st.resultRecorded;
      if (fresh && prev) for (const ev of next.events) handleEvent(ev, next, get, set, sound);
      if (fresh && prev && (next.phase === 'roundEnd' || next.phase === 'gameOver') && prev.phase !== 'roundEnd' && prev.phase !== 'gameOver') {
        const r = next.roundResult;
        if (r && prev.active[HUMAN]) recordRoundProgress(next);
        if (!resultRecorded && next.phase === 'gameOver') {
          const won = next.winnerTeam === next.players[HUMAN].team;
          recordGameProgress(next, won);
          setTimeout(() => playSound(won ? 'win' : 'lose', sound), 900);
          resultRecorded = true;
        }
      }
      // new cards on the table (first view, next round, redeal) play the deal animation
      let intro: Intro = st.intro;
      if (!prev || prev.round !== next.round || (fresh && next.events.some((e) => e.type === 'redeal'))) intro = 'dealing';
      const deadlineTotal = Math.max(0, Date.parse(row.deadline) - Date.parse(row.updated_at));
      const deadlineAt = Date.now() + deadlineTotal;
      set((s) => ({
        game: next,
        selected: intro === 'done' ? autoSelection(next) : [],
        resultRecorded,
        intro,
        version: s.version + 1,
        online: { ...on, version: row.version, deadlineAt, deadlineTotal, sending: false },
      }));
    },

    leaveOnline: () => {
      const on = get().online;
      if (on) void api('leave', { roomId: on.roomId }).catch(() => {});
      setSeatIdentities(null);
      set({ online: null, game: null, screen: 'online', exitDialog: false, selected: [] });
    },

    newGame: () => {
      const settings = useSettings.getState();
      const seed = (Math.random() * 0x7fffffff) | 0;
      const game = createGame({ settings: rulesFrom(settings), seed });
      const tableId = resolveTable(settings.table, seed);
      set((s) => ({
        game,
        tableId,
        intro: 'dealing',
        selected: [],
        toast: null,
        banner: null,
        bubbles: {},
        screen: 'game',
        resultRecorded: false,
        exitDialog: false,
        version: s.version + 1,
      }));
      pendingSave = null;
      persistGame(game, false, tableId);
      playSound('deal', useSettings.getState().sound);
    },

    hasSave: () => loadSave() !== null,

    resume: () => {
      const save = loadSave();
      if (!save) return;
      set((s) => ({
        game: save.game,
        tableId: save.tableId ?? 1,
        resultRecorded: save.resultRecorded,
        intro: 'done',
        selected: autoSelection(save.game),
        toast: null,
        banner: null,
        bubbles: {},
        screen: 'game',
        exitDialog: false,
        version: s.version + 1,
      }));
    },

    tapCard: (c) => {
      const { game, selected, intro } = get();
      if (!game || intro !== 'done' || !humanTurn(game)) return;
      const sound = useSettings.getState().sound;
      let next: Card[];
      if (game.phase === 'lead') {
        // One tap picks up the whole suit (it is always led together); tap a picked card to put them all back.
        if (selected.includes(c)) next = [];
        else if (selected.length > 0 && suitOf(selected[0]) === suitOf(c)) next = [...selected, c].slice(0, maxLeadCount(game));
        else {
          const same = game.hands[HUMAN].filter((x) => suitOf(x) === suitOf(c) && x !== c);
          next = [c, ...same].slice(0, maxLeadCount(game));
        }
      } else {
        const need = game.trick!.count;
        next = selected.includes(c) ? selected.filter((x) => x !== c) : [...selected, c].slice(-need);
      }
      set({ selected: next });
      playSound('click', sound);
    },

    tapTable: () => {
      const { game, selected, intro, play } = get();
      if (!game || intro !== 'done') return;
      if (game.phase === 'trickEnd') {
        if (useSettings.getState().collect === 'tap') play({ type: 'collect' });
        return;
      }
      if (game.phase === 'combo' && game.turn === HUMAN) {
        play({ type: 'combo', player: HUMAN, declare: true });
        return;
      }
      if (!humanTurn(game)) return;
      if (!playSelection(game, selected, play)) shake();
    },

    dragPlay: (c) => {
      const { game, selected, intro, play } = get();
      if (!game || intro !== 'done') return;
      if (game.phase === 'combo' && game.turn === HUMAN) {
        play({ type: 'combo', player: HUMAN, declare: true });
        return;
      }
      if (!humanTurn(game)) return;
      let cards: Card[];
      if (game.phase === 'lead') {
        // The dragged card leads together with every other card of its suit (playSelection adds them).
        cards = selected.includes(c) ? selected : [c];
      } else {
        const need = game.trick!.count;
        cards = selected.includes(c) ? selected : [...selected, c].slice(-need);
        if (cards.length < need) {
          // Not enough cards yet: keep the dragged one selected and wait for the rest.
          set({ selected: cards });
          playSound('click', useSettings.getState().sound);
          return;
        }
      }
      if (!playSelection(game, cards, play)) {
        set({ selected: cards });
        shake();
      }
    },

    tapScreen: () => {
      const { game, intro, online } = get();
      if (!game || intro !== 'done') return;
      if (online) return; // online the server moves the game on by itself
      if (game.phase === 'roundEnd') {
        get().play({ type: 'nextRound' });
        return;
      }
      if (game.phase === 'trickEnd' && useSettings.getState().collect === 'tap') get().play({ type: 'collect' });
    },

    finishDeal: () => {
      set((s) => ({ intro: 'done', selected: s.game ? autoSelection(s.game) : [], version: s.version + 1 }));
      const held = heldView;
      heldView = null;
      if (held && get().online) get().receiveOnline(held);
    },

    play: (move) => {
      const game = get().game;
      if (!game) return false;
      if ('player' in move && move.player === HUMAN) rememberLaunch(game.hands[HUMAN]);
      const on = get().online;
      if (on) {
        // Online: check it here first, then let the server decide.
        if (!('player' in move) || move.player !== HUMAN || on.sending || hasForfeited(game, HUMAN)) return false;
        let local: GameState;
        try {
          local = applyMove(game, move);
        } catch (e) {
          if (e instanceof IllegalMoveError) {
            shake();
            return false;
          }
          throw e;
        }
        if (move.type === 'lead' || move.type === 'beat' || move.type === 'discard') {
          // Our own cards go onto the table at once; the server's answer (the same cards) follows.
          const sound = useSettings.getState().sound;
          playSound('card', sound);
          if (move.type !== 'lead') say(HUMAN, move.type === 'beat' ? 'stBeat' : 'stThrow');
          set((s) => ({ game: { ...local, events: [] }, selected: [], version: s.version + 1, online: { ...on, sending: true } }));
        } else set({ online: { ...on, sending: true } });
        api<{ version?: number; row?: OnlineView }>('move', { gameId: on.gameId, move })
          .then((r) => (r?.row ? get().receiveOnline(r.row) : refreshOnline(get)))
          .catch(() => {
            const cur = get().online;
            if (cur) set({ online: { ...cur, sending: false } });
            shake();
            // the move did not count: show the server's table again
            void refreshOnline(get, true);
          });
        return true;
      }
      let next: GameState;
      try {
        next = applyMove(game, move);
      } catch (e) {
        if (e instanceof IllegalMoveError) {
          shake();
          return false;
        }
        throw e;
      }
      const sound = useSettings.getState().sound;
      if (move.type === 'lead' || move.type === 'beat' || move.type === 'discard') {
        playSound('card', sound);
        if (move.type !== 'lead') say(move.player, move.type === 'beat' ? 'stBeat' : 'stThrow');
      }
      if (move.type === 'combo' && !move.declare) say(move.player, 'stPass');
      let resultRecorded = get().resultRecorded;
      for (const ev of next.events) handleEvent(ev, next, get, set, sound);

      if (next.phase === 'roundEnd' || next.phase === 'gameOver') {
        const r = next.roundResult;
        if (r && game.phase !== 'roundEnd' && game.active[HUMAN]) {
          useStats.getState().recordRound(r.winners.includes(next.players[HUMAN].team));
        }
        if (r && game.phase !== 'roundEnd' && game.active[HUMAN]) recordRoundProgress(next);
        const humanOut = next.teams[next.players[HUMAN].team].out;
        if (!resultRecorded && (humanOut || next.phase === 'gameOver')) {
          const won = next.phase === 'gameOver' && next.winnerTeam === next.players[HUMAN].team;
          useStats.getState().recordGame(next.settings.mode, won);
          recordGameProgress(next, won);
          setTimeout(() => playSound(won ? 'win' : 'lose', sound), 900);
          resultRecorded = true;
        }
      }
      // New cards on the table (next round, redeal) play the deal animation.
      let intro: Intro = get().intro;
      if (move.type === 'nextRound') intro = 'dealing';
      if (move.type === 'redeal' && move.redeal) intro = 'dealing';
      set((s) => ({ game: next, selected: intro === 'done' ? autoSelection(next) : [], resultRecorded, intro, version: s.version + 1 }));
      persistSoon(next, resultRecorded, get().tableId);
      return true;
    },

    showToast: (text) => {
      const id = ids++;
      set({ toast: { id, text } });
      setTimeout(() => {
        if (get().toast?.id === id) set({ toast: null });
      }, 2200);
    },

    setExitDialog: (exitDialog) => set({ exitDialog }),
    setAbout: (aboutOpen) => set({ aboutOpen }),

    leaveToMenu: () => {
      if (get().online) {
        get().leaveOnline();
        return;
      }
      const { game, resultRecorded, tableId } = get();
      pendingSave = null;
      persistGame(game, resultRecorded, tableId);
      set({ screen: 'home', exitDialog: false, selected: [] });
    },
  };
});


/** Fetch this player's latest view of the online game (realtime may miss an update); `force` also re-shows the same version. */
export async function refreshOnline(
  get: () => { online: OnlineMatch | null; receiveOnline: (row: OnlineView, force?: boolean) => void } = useGame.getState,
  force = false,
): Promise<void> {
  const on = get().online;
  if (!on) return;
  const uid = await userId();
  if (!uid) return;
  const { data } = await sb().from('seat_views').select('game_id, version, deadline, updated_at, view').eq('game_id', on.gameId).eq('user_id', uid).maybeSingle();
  if (data) get().receiveOnline(data as OnlineView, force);
}


type Get = () => GameStore;
type Set = (partial: Partial<GameStore> | ((s: GameStore) => Partial<GameStore>)) => void;

function handleEvent(ev: GameEvent, state: GameState, get: Get, set: Set, sound: boolean): void {
  const me = 'player' in ev && ev.player === HUMAN;
  switch (ev.type) {
    case 'combo': {
      showBanner(get, set, `${t(`combo_${ev.kind}` as TKey)}!`);
      showStatus(get, set, ev.player, `${t(`combo_${ev.kind}` as TKey)}!`);
      playSound('combo', sound);
      if (me) {
        const p = useProfile.getState();
        p.count('combos');
        if (ev.kind === 'bura') p.count('buras');
        p.gainXp(ev.kind === 'bura' ? 25 : 15);
      }
      break;
    }
    case 'trumpChanged':
      showBanner(get, set, t('trumpChanged'), ev.suit, 2200);
      playSound('combo', sound);
      break;
    case 'redeal':
      showStatus(get, set, ev.player, t('stRedeal'));
      playSound('deal', sound);
      break;
    case 'trickWon':
      playSound('trick', sound);
      showStatus(get, set, ev.player, t('stTook'));
      if (me) useProfile.getState().count('tricks');
      break;
    case 'forfeit':
      showStatus(get, set, ev.player, t('stTimeUp'));
      if (me) showBanner(get, set, t('forfeitTitle'), undefined, 2200);
      get().showToast(me ? t('forfeitMe') : t('forfeitOther', { name: name(ev.player) }));
      playSound(me ? 'lose' : 'error', sound);
      break;
    case 'trumpDrawn':
      get().showToast(me ? t('youTrumpDrawn') : t('trumpDrawn', { name: name(ev.player) }));
      break;
    case 'buraWin':
      get().showToast(me ? t('youBuraWin') : t('buraWin', { name: name(ev.player) }));
      playSound('combo', sound);
      break;
    case 'roundEnd':
      playSound('round', sound);
      break;
    default:
      break;
  }
  void state;
}

/** A short word over a player's avatar ("Beat", "Took", "Pass"…), for a moment. */
function showStatus(get: Get, set: Set, seat: number, text: string, ms = 1700): void {
  const id = ids++;
  set((s) => ({ bubbles: { ...s.bubbles, [seat]: { id, text } } }));
  setTimeout(() => {
    if (get().bubbles[seat]?.id === id) set((s) => ({ bubbles: { ...s.bubbles, [seat]: undefined } }));
  }, ms);
}

function showBanner(get: Get, set: Set, text: string, suit?: Suit, ms = 1600): void {
  const id = ids++;
  set({ banner: { id, text, suit } });
  setTimeout(() => {
    if (get().banner?.id === id) set({ banner: null });
  }, ms);
}

/** Missions / experience after a round the human played. */
function recordRoundProgress(g: GameState): void {
  const r = g.roundResult;
  if (!r) return;
  const team = g.players[HUMAN].team;
  const p = useProfile.getState();
  if (r.winners.includes(team)) {
    p.count('roundsWon');
    p.gainXp(10);
  } else p.gainXp(3);
  if (r.points[team] >= 80) p.count('bigRounds');
}

/** Missions / experience at the end of the human's game. */
function recordGameProgress(g: GameState, won: boolean): void {
  const p = useProfile.getState();
  p.count('games');
  if (won) {
    p.count('wins');
    if (useSettings.getState().aiLevel === 'hard') p.count('winsHard');
    if (g.settings.mode === '2x2') p.count('wins2x2');
  }
  p.gainXp(won ? 60 : 15);
}
