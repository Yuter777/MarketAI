import { suitOf } from '@core/engine/deck';
import { IllegalMoveError, applyMove, bestPlay, createGame, maxLeadCount } from '@core/engine/game';
import type { Card, GameEvent, GameState, Move, Suit } from '@core/engine/types';
import { randomLine, translate, type SayKind, type TKey } from '@core/i18n/dicts';
import { api, sb, userId } from '@core/online/client';
import { setSeatIdentities, type SeatIdentity } from '@core/online/identity';
import { autoSelection, humanTurn, playSelection } from '@core/store/gameRules';
import { rulesFrom, type TableId } from '@core/store/settingsData';
import { loadJson, removeKey, saveJson } from '@core/store/storage';
import { rememberLaunch } from '@core/ui/game/launch';
import { seatName } from '@core/ui/names';
import { playSound } from '@core/ui/sound';
import { resolveTable } from '@core/ui/theme';
import { defineStore } from 'pinia';
import { ref, shallowRef } from 'vue';
import { useProfile } from './profile';
import { useSettings } from './settings';
import { useStats } from './stats';

export type Screen = 'home' | 'newGame' | 'profile' | 'settings' | 'rules' | 'game' | 'online' | 'room';
/** Round intro: wait for a tap, then the deal animation, then play. */
export type Intro = 'tap' | 'dealing' | 'done';

export interface Toast {
  id: number;
  text: string;
}
export interface Bubble {
  id: number;
  text: string;
}

/** An online game being shown: the server decides, this browser shows its own view. */
export interface OnlineMatch {
  roomId: string;
  gameId: string;
  version: number;
  /** When (local clock, ms) the server takes the next step if nobody moves. */
  deadlineAt: number;
  /** A move of ours is on its way to the server. */
  sending: boolean;
}

/** A row of `seat_views` as the server writes it. */
export interface OnlineView {
  version: number;
  deadline: string;
  updated_at: string;
  view: GameState;
}

interface SaveData {
  game: GameState;
  resultRecorded: boolean;
  tableId: TableId;
}

const SAVE_KEY = 'burkozel.save.v2';
const HUMAN = 0;

function loadSave(): SaveData | null {
  const s = loadJson<SaveData | null>(SAVE_KEY, null);
  if (!s || !s.game || s.game.phase === 'gameOver') return null;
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

/** The game is written just after the move (not on the same tick as its animation). */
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

/** Write a pending save right away (tab hidden or closed). */
export function flushSave(): void {
  const run = pendingSave;
  pendingSave = null;
  run?.();
}

let ids = 1;
let heldView: OnlineView | null = null;
let onlineBots: boolean[] = [];

/**
 * The table: a game against the computer (the engine runs here) or an online
 * game (the server runs it, this browser shows its own view and sends moves).
 */
export const useGame = defineStore('game', () => {
  const settings = useSettings();
  const screen = ref<Screen>('home');
  const game = shallowRef<GameState | null>(null);
  const tableId = ref<TableId>(1);
  const intro = ref<Intro>('done');
  const selected = ref<Card[]>([]);
  const toast = shallowRef<Toast | null>(null);
  const banner = shallowRef<{ id: number; text: string; suit?: Suit } | null>(null);
  const bubbles = shallowRef<Partial<Record<number, Bubble>>>({});
  const shake = ref(0);
  const exitDialog = ref(false);
  const resultRecorded = ref(false);
  /** Increments on every change of the table, so late AI answers for old states are dropped. */
  const version = ref(0);
  const online = shallowRef<OnlineMatch | null>(null);

  const t = (key: TKey, params?: Record<string, string | number>) => translate(settings.lang, key, params);
  const name = (seat: number) => seatName(seat, settings.lang);

  function say(seat: number, kind: SayKind, chance: number) {
    if (seat === HUMAN || Math.random() > chance) return;
    const id = ids++;
    bubbles.value = { ...bubbles.value, [seat]: { id, text: randomLine(settings.lang, kind) } };
    setTimeout(() => {
      if (bubbles.value[seat]?.id === id) bubbles.value = { ...bubbles.value, [seat]: undefined };
    }, 2000);
  }

  function doShake() {
    shake.value++;
    playSound('error', settings.sound);
  }

  function showToast(text: string) {
    const id = ids++;
    toast.value = { id, text };
    setTimeout(() => {
      if (toast.value?.id === id) toast.value = null;
    }, 2200);
  }

  function showBanner(text: string, suit?: Suit, ms = 1600) {
    const id = ids++;
    banner.value = { id, text, suit };
    setTimeout(() => {
      if (banner.value?.id === id) banner.value = null;
    }, ms);
  }

  function handleEvent(ev: GameEvent) {
    const sound = settings.sound;
    const me = 'player' in ev && ev.player === HUMAN;
    const profile = useProfile();
    switch (ev.type) {
      case 'combo':
        showBanner(`${t(`combo_${ev.kind}` as TKey)}!`);
        playSound('combo', sound);
        if (me) {
          profile.count('combos');
          if (ev.kind === 'bura') profile.count('buras');
          profile.gainXp(ev.kind === 'bura' ? 25 : 15);
        }
        break;
      case 'trumpChanged':
        showBanner(t('trumpChanged'), ev.suit, 2200);
        playSound('combo', sound);
        break;
      case 'redeal':
        showToast(me ? t('youRedeal') : t('redealDone', { name: name(ev.player) }));
        playSound('deal', sound);
        break;
      case 'trickWon':
        playSound('trick', sound);
        if (me) profile.count('tricks');
        break;
      case 'trumpDrawn':
        showToast(me ? t('youTrumpDrawn') : t('trumpDrawn', { name: name(ev.player) }));
        break;
      case 'buraWin':
        showToast(me ? t('youBuraWin') : t('buraWin', { name: name(ev.player) }));
        playSound('combo', sound);
        break;
      case 'roundEnd':
        playSound('round', sound);
        break;
      default:
        break;
    }
  }

  function recordRoundProgress(g: GameState) {
    const r = g.roundResult;
    if (!r) return;
    const team = g.players[HUMAN].team;
    const p = useProfile();
    if (r.winners.includes(team)) {
      p.count('roundsWon');
      p.gainXp(10);
    } else p.gainXp(3);
    if (r.points[team] >= 80) p.count('bigRounds');
  }

  function recordGameProgress(g: GameState, won: boolean) {
    const p = useProfile();
    p.count('games');
    if (won) {
      p.count('wins');
      if (settings.aiLevel === 'hard') p.count('winsHard');
      if (g.settings.mode === '2x2') p.count('wins2x2');
    }
    p.gainXp(won ? 60 : 15);
  }

  function setScreen(s: Screen) {
    screen.value = s;
  }

  function reset() {
    selected.value = [];
    toast.value = null;
    banner.value = null;
    bubbles.value = {};
    exitDialog.value = false;
  }

  function newGame() {
    const seed = (Math.random() * 0x7fffffff) | 0;
    const g = createGame({ settings: rulesFrom(settings.$state), seed });
    tableId.value = resolveTable(settings.table, seed);
    game.value = g;
    intro.value = 'tap';
    reset();
    resultRecorded.value = false;
    screen.value = 'game';
    version.value++;
    pendingSave = null;
    persistGame(g, false, tableId.value);
  }

  function hasSave(): boolean {
    return loadSave() !== null;
  }

  function resume() {
    const save = loadSave();
    if (!save) return;
    game.value = save.game;
    tableId.value = save.tableId ?? 1;
    resultRecorded.value = save.resultRecorded;
    intro.value = 'done';
    reset();
    selected.value = autoSelection(save.game);
    screen.value = 'game';
    version.value++;
  }

  function tapCard(c: Card) {
    const g = game.value;
    if (!g || intro.value !== 'done' || !humanTurn(g)) return;
    const cur = selected.value;
    let next: Card[];
    if (g.phase === 'lead') {
      // One tap picks up the whole suit (it is always led together); tap a picked card to put them all back.
      if (cur.includes(c)) next = [];
      else if (cur.length > 0 && suitOf(cur[0]) === suitOf(c)) next = [...cur, c].slice(0, maxLeadCount(g));
      else {
        const same = g.hands[HUMAN].filter((x) => suitOf(x) === suitOf(c) && x !== c);
        next = [c, ...same].slice(0, maxLeadCount(g));
      }
    } else {
      const need = g.trick!.count;
      next = cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c].slice(-need);
    }
    selected.value = next;
    playSound('click', settings.sound);
  }

  function tapTable() {
    const g = game.value;
    if (!g || intro.value !== 'done') return;
    if (g.phase === 'trickEnd') {
      if (settings.collect === 'tap') play({ type: 'collect' });
      return;
    }
    if (g.phase === 'combo' && g.turn === HUMAN) {
      play({ type: 'combo', player: HUMAN, declare: true });
      return;
    }
    if (!humanTurn(g)) return;
    if (!playSelection(g, selected.value, play)) doShake();
  }

  function dragPlay(c: Card) {
    const g = game.value;
    if (!g || intro.value !== 'done') return;
    if (g.phase === 'combo' && g.turn === HUMAN) {
      play({ type: 'combo', player: HUMAN, declare: true });
      return;
    }
    if (!humanTurn(g)) return;
    const cur = selected.value;
    let cards: Card[];
    if (g.phase === 'lead') {
      // The dragged card leads together with every other card of its suit (playSelection adds them).
      cards = cur.includes(c) ? cur : [c];
    } else {
      const need = g.trick!.count;
      cards = cur.includes(c) ? cur : [...cur, c].slice(-need);
      if (cards.length < need) {
        // Not enough cards yet: keep the dragged one selected and wait for the rest.
        selected.value = cards;
        playSound('click', settings.sound);
        return;
      }
    }
    if (!playSelection(g, cards, play)) {
      selected.value = cards;
      doShake();
    }
  }

  function tapScreen() {
    const g = game.value;
    if (!g || online.value) return;
    if (intro.value === 'tap') {
      intro.value = 'dealing';
      playSound('deal', settings.sound);
      return;
    }
    if (g.phase === 'roundEnd') {
      play({ type: 'nextRound' });
      return;
    }
    if (g.phase === 'trickEnd' && settings.collect === 'tap') play({ type: 'collect' });
  }

  function finishDeal() {
    intro.value = 'done';
    selected.value = game.value ? autoSelection(game.value) : [];
    version.value++;
    const held = heldView;
    heldView = null;
    if (held && online.value) receiveOnline(held);
  }

  function play(move: Move): boolean {
    const g = game.value;
    if (!g) return false;
    if ('player' in move && move.player === HUMAN) rememberLaunch(g.hands[HUMAN]);
    const on = online.value;
    if (on) {
      // Online: check it here first (instant feedback), then let the server decide.
      if (!('player' in move) || move.player !== HUMAN || on.sending) return false;
      try {
        applyMove(g, move);
      } catch (e) {
        if (e instanceof IllegalMoveError) {
          doShake();
          return false;
        }
        throw e;
      }
      online.value = { ...on, sending: true };
      api('move', { gameId: on.gameId, move })
        .then(() => refreshOnline())
        .catch(() => {
          if (online.value) online.value = { ...online.value, sending: false };
          doShake();
          void refreshOnline();
        });
      return true;
    }
    let next: GameState;
    try {
      next = applyMove(g, move);
    } catch (e) {
      if (e instanceof IllegalMoveError) {
        doShake();
        return false;
      }
      throw e;
    }
    const sound = settings.sound;
    if (move.type === 'lead' || move.type === 'beat' || move.type === 'discard') {
      playSound('card', sound);
      const p = move.player;
      if (move.type === 'lead') say(p, 'lead', 0.5);
      if (move.type === 'beat' && g.trick) {
        say(p, 'beat', 0.55);
        const victim = bestPlay(g.trick).player;
        if (victim !== p && victim !== HUMAN && g.players[victim].team !== g.players[p].team) {
          setTimeout(() => say(victim, 'overbeaten', 0.6), 700);
        }
      }
      if (move.type === 'discard') say(p, 'discard', 0.45);
    }
    let recorded = resultRecorded.value;
    for (const ev of next.events) handleEvent(ev);
    if (next.phase === 'roundEnd' || next.phase === 'gameOver') {
      const r = next.roundResult;
      if (r && g.phase !== 'roundEnd' && g.active[HUMAN]) {
        useStats().recordRound(r.winners.includes(next.players[HUMAN].team));
        recordRoundProgress(next);
      }
      const humanOut = next.teams[next.players[HUMAN].team].out;
      if (!recorded && (humanOut || next.phase === 'gameOver')) {
        const won = next.phase === 'gameOver' && next.winnerTeam === next.players[HUMAN].team;
        useStats().recordGame(next.settings.mode, won);
        recordGameProgress(next, won);
        setTimeout(() => playSound(won ? 'win' : 'lose', sound), 900);
        recorded = true;
      }
    }
    // New cards on the table (next round, redeal) play the deal animation.
    if (move.type === 'nextRound') intro.value = 'dealing';
    if (move.type === 'redeal' && move.redeal) intro.value = 'dealing';
    game.value = next;
    selected.value = intro.value === 'done' ? autoSelection(next) : [];
    resultRecorded.value = recorded;
    version.value++;
    persistSoon(next, recorded, tableId.value);
    return true;
  }

  // ---------------------------------------------------------------- online

  function startOnline(roomId: string, gameId: string, identities: SeatIdentity[]) {
    heldView = null;
    setSeatIdentities(identities);
    onlineBots = identities.map((i) => !!i.bot);
    online.value = { roomId, gameId, version: -1, deadlineAt: Date.now() + 30_000, sending: false };
    game.value = null;
    intro.value = 'done';
    reset();
    screen.value = 'game';
    resultRecorded.value = false;
    tableId.value = 1;
    version.value++;
  }

  function receiveOnline(row: OnlineView) {
    const on = online.value;
    if (!on || !row?.view || row.version <= on.version) return;
    const prev = game.value;
    const next = row.view;
    // While the cards are being dealt, later moves wait until the deal animation ends.
    if (intro.value === 'dealing' && prev && prev.round === next.round && !next.events.some((e) => e.type === 'redeal')) {
      if (!heldView || heldView.version < row.version) heldView = row;
      return;
    }
    const sound = settings.sound;
    const plays = (x: GameState | null) => (x?.trick ? x.trick.plays.length : 0);
    if (prev && next.trick && (plays(next) > plays(prev) || (prev.trick === null && plays(next) > 0))) {
      playSound('card', sound);
      const last = next.trick.plays[next.trick.plays.length - 1];
      if (last.player !== HUMAN && onlineBots[last.player]) say(last.player, last.kind === 'lead' ? 'lead' : last.kind === 'beat' ? 'beat' : 'discard', 0.4);
    }
    let recorded = resultRecorded.value;
    if (prev) for (const ev of next.events) handleEvent(ev);
    if (prev && (next.phase === 'roundEnd' || next.phase === 'gameOver') && prev.phase !== 'roundEnd' && prev.phase !== 'gameOver') {
      if (next.roundResult && prev.active[HUMAN]) recordRoundProgress(next);
      if (!recorded && next.phase === 'gameOver') {
        const won = next.winnerTeam === next.players[HUMAN].team;
        recordGameProgress(next, won);
        setTimeout(() => playSound(won ? 'win' : 'lose', sound), 900);
        recorded = true;
      }
    }
    // new cards on the table (first view, next round, redeal) play the deal animation
    if (!prev || prev.round !== next.round || next.events.some((e) => e.type === 'redeal')) intro.value = 'dealing';
    const deadlineAt = Date.now() + Math.max(0, Date.parse(row.deadline) - Date.parse(row.updated_at));
    game.value = next;
    selected.value = intro.value === 'done' ? autoSelection(next) : [];
    resultRecorded.value = recorded;
    version.value++;
    online.value = { ...on, version: row.version, deadlineAt, sending: false };
  }

  /** Fetch this player's latest view (realtime may miss an update). */
  async function refreshOnline() {
    const on = online.value;
    if (!on) return;
    const uid = await userId();
    if (!uid) return;
    const { data } = await sb().from('seat_views').select('version, deadline, updated_at, view').eq('game_id', on.gameId).eq('user_id', uid).maybeSingle();
    if (data) receiveOnline(data as OnlineView);
  }

  function leaveOnline() {
    const on = online.value;
    if (on) void api('leave', { roomId: on.roomId }).catch(() => {});
    setSeatIdentities(null);
    online.value = null;
    game.value = null;
    screen.value = 'online';
    exitDialog.value = false;
    selected.value = [];
  }

  function setExitDialog(open: boolean) {
    exitDialog.value = open;
  }

  function leaveToMenu() {
    if (online.value) {
      leaveOnline();
      return;
    }
    pendingSave = null;
    persistGame(game.value, resultRecorded.value, tableId.value);
    screen.value = 'home';
    exitDialog.value = false;
    selected.value = [];
  }

  return {
    screen,
    game,
    tableId,
    intro,
    selected,
    toast,
    banner,
    bubbles,
    shake,
    exitDialog,
    resultRecorded,
    version,
    online,
    setScreen,
    newGame,
    hasSave,
    resume,
    tapCard,
    tapTable,
    dragPlay,
    tapScreen,
    finishDeal,
    play,
    showToast,
    setExitDialog,
    leaveToMenu,
    startOnline,
    receiveOnline,
    refreshOnline,
    leaveOnline,
  };
});
