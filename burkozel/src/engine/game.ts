import { detectCombo, strongestDeclaration } from './combos';
import { DECK_SIZE, createDeck, randomInt, shuffle, sumPoints, suitOf } from './deck';
import { allSameSuit, combinations, findCover, holdsAll, removeCards } from './rules';
import { scoreRound } from './scoring';
import type {
  Card,
  ComboKind,
  GameEvent,
  GameState,
  Mode,
  Move,
  PlayerInfo,
  RoundResult,
  RuleSettings,
  TablePlay,
  TeamState,
  Trick,
} from './types';

export const HAND_SIZE = 4;
/** TAXMIN: at most 3 redeals per round. */
export const MAX_REDEALS = 3;

export class IllegalMoveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IllegalMoveError';
  }
}

export const DEFAULT_RULES: RuleSettings = {
  mode: '4',
  hideTrump: false,
  blindPlay: false,
  combos: 'always',
  fourEnds: false,
  buraWinsRound: false,
  redeal: false,
  trumpChange: true,
  penaltyLimit: 12,
};

export function seatCount(mode: Mode): number {
  return mode === '2' ? 2 : mode === '3' ? 3 : 4;
}

export interface NewGameOptions {
  settings: RuleSettings;
  seed: number;
  /** Seat 0 is always the human in the app; tests may make everyone an AI. */
  names?: string[];
  humans?: boolean[];
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

export function createGame(opts: NewGameOptions): GameState {
  const { settings } = opts;
  const n = seatCount(settings.mode);
  const players: PlayerInfo[] = [];
  for (let i = 0; i < n; i++) {
    players.push({
      name: opts.names?.[i] ?? (i === 0 ? 'Player' : `Bot ${i}`),
      isHuman: opts.humans ? !!opts.humans[i] : i === 0,
      team: settings.mode === '2x2' ? i % 2 : i,
    });
  }
  const teamCount = settings.mode === '2x2' ? 2 : n;
  const teams: TeamState[] = [];
  for (let t = 0; t < teamCount; t++) {
    teams.push({ members: players.map((p, i) => (p.team === t ? i : -1)).filter((i) => i >= 0), penalty: 0, out: false });
  }

  let rng = (opts.seed | 0) ^ 0x5bd1e995;
  let starter: number;
  [starter, rng] = randomInt(rng, n);

  const base: GameState = {
    settings,
    rng,
    numSeats: n,
    players,
    teams,
    round: 0,
    roundStarter: starter,
    active: players.map(() => true),
    deck: [],
    trumpCard: 0,
    trump: 0,
    trumpHolder: -1,
    finalCard: -1,
    finalHolder: -1,
    trumpChanged: false,
    hands: players.map(() => []),
    taken: players.map(() => []),
    tricksWon: players.map(() => 0),
    faceUp: [],
    discardOwner: new Array(DECK_SIZE).fill(-1),
    trick: null,
    lastTrick: null,
    trickNo: 0,
    phase: 'lead',
    turn: starter,
    pending: [],
    declared: [],
    comboLeader: starter,
    blind: players.map(() => false),
    multiplier: 1,
    nextMultiplier: 1,
    redeals: 0,
    roundResult: null,
    history: [],
    winnerTeam: -1,
    events: [],
  };
  return startRound(base, starter, 1, []);
}

/** Next active seat after `seat` in turn order. */
export function nextActive(state: Pick<GameState, 'active' | 'numSeats'>, seat: number): number {
  for (let i = 1; i <= state.numSeats; i++) {
    const s = (seat + i) % state.numSeats;
    if (state.active[s]) return s;
  }
  return seat;
}

/** Active seats in turn order starting at `from` (inclusive if active). */
export function seatsFrom(state: Pick<GameState, 'active' | 'numSeats'>, from: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < state.numSeats; i++) {
    const s = (from + i) % state.numSeats;
    if (state.active[s]) out.push(s);
  }
  return out;
}

export function activeTeams(state: Pick<GameState, 'teams'>): number[] {
  return state.teams.map((t, i) => (t.out ? -1 : i)).filter((i) => i >= 0);
}

function startRound(prev: GameState, starter: number, round: number, events: GameEvent[]): GameState {
  const active = prev.players.map((p) => !prev.teams[p.team].out);
  let state: GameState = {
    ...prev,
    round,
    roundStarter: starter,
    active,
    blind: prev.players.map(() => false),
    multiplier: prev.nextMultiplier,
    redeals: 0,
    roundResult: null,
    events,
  };
  state = deal(state);
  state.events = [...state.events, { type: 'roundStart', round, trump: state.trump }];

  if (state.settings.blindPlay) {
    const humans = seatsFrom(state, starter).filter((s) => state.players[s].isHuman);
    if (humans.length > 0) return { ...state, phase: 'blind', pending: humans, turn: humans[0] };
  }
  return afterBlind(state);
}

/** Shuffle and deal 4 cards each (one at a time from the starter), then turn the trump card under the deck. */
function deal(state: GameState): GameState {
  const [deck, rng] = shuffle(createDeck(), state.rng);
  const order = seatsFrom(state, state.roundStarter);
  const hands: Card[][] = state.players.map(() => []);
  let k = 0;
  for (let r = 0; r < HAND_SIZE; r++) for (const s of order) hands[s].push(deck[k++]);
  const trumpCard = deck[k++];
  // Trump-change rule: the next card goes face down under the trump card and is drawn last.
  const finalCard = state.settings.trumpChange ? deck[k++] : -1;
  const rest = deck.slice(k);
  rest.push(trumpCard);
  if (finalCard >= 0) rest.push(finalCard);
  return {
    ...state,
    rng,
    deck: rest,
    trumpCard,
    trump: suitOf(trumpCard),
    trumpHolder: -1,
    finalCard,
    finalHolder: -1,
    trumpChanged: false,
    hands,
    taken: state.players.map(() => []),
    tricksWon: state.players.map(() => 0),
    faceUp: [],
    discardOwner: new Array(DECK_SIZE).fill(-1),
    trick: null,
    lastTrick: null,
    trickNo: 0,
    declared: [],
    pending: [],
    turn: state.roundStarter,
    phase: 'lead',
  };
}

function afterBlind(state: GameState): GameState {
  if (state.settings.redeal && state.redeals < MAX_REDEALS) {
    const eligible = seatsFrom(state, state.roundStarter).filter(
      (s) => !state.blind[s] && sumPoints(state.hands[s]) === 0,
    );
    if (eligible.length > 0) return { ...state, phase: 'redeal', pending: eligible, turn: eligible[0] };
  }
  return openTrick(state, state.roundStarter);
}

/** Players who may declare a combination right now. */
export function comboCandidates(state: GameState, leader: number): { player: number; kind: ComboKind }[] {
  const mode = state.settings.combos;
  if (mode === 'off') return [];
  if (mode === 'first' && state.trickNo > 0) return [];
  const seats = seatsFrom(state, leader);
  // TAXMIN: a combination needs everyone to hold 4 cards (so all can answer with four).
  if (seats.some((s) => state.hands[s].length < HAND_SIZE)) return [];
  const out: { player: number; kind: ComboKind }[] = [];
  for (const s of seats) {
    if (state.blind[s]) continue;
    const kind = detectCombo(state.hands[s], state.trump, state.settings);
    if (kind) out.push({ player: s, kind });
  }
  return out;
}

/** Start a new trick: open the combo window if anyone may declare, else let the leader lead. */
function openTrick(state: GameState, leader: number): GameState {
  const candidates = comboCandidates(state, leader);
  if (candidates.length > 0) {
    return {
      ...state,
      phase: 'combo',
      pending: candidates.map((c) => c.player),
      declared: [],
      turn: candidates[0].player,
      trick: null,
      comboLeader: leader,
    };
  }
  return { ...state, phase: 'lead', pending: [], declared: [], turn: leader, trick: null };
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

/** Seat expected to move, or null when the next move is a system move (collect / nextRound) or the game is over. */
export function currentActor(state: GameState): number | null {
  switch (state.phase) {
    case 'blind':
    case 'redeal':
    case 'combo':
    case 'lead':
    case 'follow':
      return state.turn;
    default:
      return null;
  }
}

/** TAXMIN: max cards in a lead = smallest hand among active players (everyone must be able to answer). */
export function maxLeadCount(state: GameState): number {
  let m = HAND_SIZE;
  for (let s = 0; s < state.numSeats; s++) if (state.active[s]) m = Math.min(m, state.hands[s].length);
  return m;
}

/** The set the next follower has to beat. */
export function bestPlay(trick: Trick): TablePlay {
  return trick.plays[trick.bestIndex];
}

/** Lead options: every non-empty same-suit subset of the hand up to maxLeadCount. */
export function leadOptions(state: GameState, player: number): Card[][] {
  const hand = state.hands[player];
  const max = maxLeadCount(state);
  const out: Card[][] = [];
  for (let k = 1; k <= max; k++) {
    for (const set of combinations(hand, k)) if (allSameSuit(set)) out.push(set);
  }
  return out;
}

/** Follow options: [beat sets, discard sets] for the current trick. */
export function followOptions(state: GameState, player: number): { beats: Card[][]; discards: Card[][] } {
  const trick = state.trick;
  if (!trick) return { beats: [], discards: [] };
  const target = bestPlay(trick).cards;
  const sets = combinations(state.hands[player], trick.count);
  const beatsOut: Card[][] = [];
  for (const set of sets) if (findCover(target, set, state.trump)) beatsOut.push(set);
  return { beats: beatsOut, discards: sets };
}

/** All legal moves for the current actor (system moves when no seat is to act). */
export function legalMoves(state: GameState): Move[] {
  const p = currentActor(state);
  switch (state.phase) {
    case 'trickEnd':
      return [{ type: 'collect' }];
    case 'roundEnd':
      return [{ type: 'nextRound' }];
    case 'gameOver':
      return [];
    default:
      break;
  }
  if (p === null) return [];
  switch (state.phase) {
    case 'blind':
      return [
        { type: 'blind', player: p, blind: false },
        { type: 'blind', player: p, blind: true },
      ];
    case 'redeal':
      return [
        { type: 'redeal', player: p, redeal: false },
        { type: 'redeal', player: p, redeal: true },
      ];
    case 'combo':
      return [
        { type: 'combo', player: p, declare: true },
        { type: 'combo', player: p, declare: false },
      ];
    case 'lead':
      if (state.blind[p]) return state.hands[p].map((c) => ({ type: 'blindPlay', player: p, cards: [c] }));
      return leadOptions(state, p).map((cards) => ({ type: 'lead', player: p, cards }));
    case 'follow': {
      if (state.blind[p]) {
        return combinations(state.hands[p], state.trick!.count).map((cards) => ({ type: 'blindPlay', player: p, cards }));
      }
      const { beats: b, discards: d } = followOptions(state, p);
      return [
        ...b.map((cards): Move => ({ type: 'beat', player: p, cards })),
        ...d.map((cards): Move => ({ type: 'discard', player: p, cards })),
      ];
    }
    default:
      return [];
  }
}

export function isLegal(state: GameState, move: Move): boolean {
  try {
    applyMove(state, move);
    return true;
  } catch (e) {
    if (e instanceof IllegalMoveError) return false;
    throw e;
  }
}

/** Card points taken so far, per team index. */
export function teamPoints(state: GameState): number[] {
  const pts = state.teams.map(() => 0);
  for (let s = 0; s < state.numSeats; s++) pts[state.players[s].team] += sumPoints(state.taken[s]);
  return pts;
}

export function playerPoints(state: GameState, seat: number): number {
  return sumPoints(state.taken[seat]);
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

function fail(msg: string): never {
  throw new IllegalMoveError(msg);
}

function expectActor(state: GameState, player: number): void {
  if (currentActor(state) !== player) fail(`Not seat ${player}'s turn (phase ${state.phase}, turn ${state.turn})`);
}

/**
 * Pure reducer: same state + move ⇒ same result. Throws IllegalMoveError on an illegal move.
 */
export function applyMove(state: GameState, move: Move): GameState {
  switch (move.type) {
    case 'blind':
      return onBlind(state, move.player, move.blind);
    case 'redeal':
      return onRedeal(state, move.player, move.redeal);
    case 'combo':
      return onCombo(state, move.player, move.declare);
    case 'lead':
      return onLead(state, move.player, move.cards);
    case 'beat':
      return onBeat(state, move.player, move.cards);
    case 'discard':
      return onDiscard(state, move.player, move.cards);
    case 'blindPlay':
      return onBlindPlay(state, move.player, move.cards);
    case 'collect':
      return onCollect(state);
    case 'nextRound':
      return onNextRound(state);
    default:
      return fail('Unknown move');
  }
}

function onBlind(state: GameState, player: number, blind: boolean): GameState {
  if (state.phase !== 'blind') fail('Not deciding blind play now');
  expectActor(state, player);
  const b = state.blind.slice();
  b[player] = blind;
  const pending = state.pending.slice(1);
  const events: GameEvent[] = blind ? [{ type: 'blind', player }] : [];
  const next: GameState = { ...state, blind: b, pending, events };
  if (pending.length > 0) return { ...next, turn: pending[0] };
  return afterBlind(next);
}

function onRedeal(state: GameState, player: number, redeal: boolean): GameState {
  if (state.phase !== 'redeal') fail('Not deciding redeal now');
  expectActor(state, player);
  if (redeal) {
    let next: GameState = { ...state, redeals: state.redeals + 1, events: [{ type: 'redeal', player }] };
    next = deal(next);
    next = afterBlind(next);
    return { ...next, events: [{ type: 'redeal', player }] };
  }
  const pending = state.pending.slice(1);
  if (pending.length > 0) return { ...state, pending, turn: pending[0], events: [] };
  return openTrick({ ...state, pending: [], events: [] }, state.roundStarter);
}

function onCombo(state: GameState, player: number, declare: boolean): GameState {
  if (state.phase !== 'combo') fail('Not declaring combinations now');
  expectActor(state, player);
  const leader = state.comboLeader;
  let declared = state.declared;
  if (declare) {
    const kind = detectCombo(state.hands[player], state.trump, state.settings);
    if (!kind) fail('No combination in hand');
    declared = [...declared, { player, kind }];
  }
  const pending = state.pending.slice(1);
  if (pending.length > 0) return { ...state, declared, pending, turn: pending[0], events: [] };

  const best = strongestDeclaration(declared);
  const base: GameState = { ...state, declared: [], pending: [], events: [] };
  if (!best) return { ...base, phase: 'lead', turn: leader };
  // The declarer leads all four cards at once, out of turn.
  const cards = state.hands[best.player].slice();
  const next = startTrick(base, best.player, cards, best.kind);
  return { ...next, events: [{ type: 'combo', player: best.player, kind: best.kind }] };
}

function startTrick(state: GameState, leader: number, cards: Card[], combo: ComboKind | null): GameState {
  const hands = state.hands.slice();
  hands[leader] = removeCards(hands[leader], cards);
  const trick: Trick = {
    leader,
    count: cards.length,
    combo,
    plays: [{ player: leader, kind: 'lead', cards }],
    bestIndex: 0,
    winner: -1,
  };
  const trumpHolder = state.trumpHolder >= 0 && cards.includes(state.trumpCard) ? -2 : state.trumpHolder;
  const finalHolder = state.finalHolder >= 0 && cards.includes(state.finalCard) ? -2 : state.finalHolder;
  return {
    ...state,
    hands,
    trick,
    faceUp: [...state.faceUp, ...cards],
    trumpHolder,
    finalHolder,
    phase: 'follow',
    turn: nextActive(state, leader),
    events: [],
  };
}

function onLead(state: GameState, player: number, cards: Card[]): GameState {
  if (state.phase !== 'lead') fail('Not leading now');
  expectActor(state, player);
  if (state.blind[player]) fail('Blind player must use blindPlay');
  if (cards.length < 1 || cards.length > maxLeadCount(state)) fail('Wrong number of cards');
  if (!holdsAll(state.hands[player], cards)) fail('Cards not in hand');
  if (!allSameSuit(cards)) fail('Lead cards must be of one suit');
  return startTrick(state, player, cards.slice(), null);
}

function requireFollow(state: GameState, player: number, cards: Card[]): Trick {
  if (state.phase !== 'follow' || !state.trick) fail('Not following now');
  expectActor(state, player);
  if (cards.length !== state.trick.count) fail(`Must play exactly ${state.trick.count} card(s)`);
  if (!holdsAll(state.hands[player], cards)) fail('Cards not in hand');
  return state.trick;
}

function onBeat(state: GameState, player: number, cards: Card[]): GameState {
  const trick = requireFollow(state, player, cards);
  if (state.blind[player]) fail('Blind player must use blindPlay');
  const cover = findCover(bestPlay(trick).cards, cards, state.trump);
  if (!cover) fail('These cards do not beat the table');
  return addFollow(state, trick, { player, kind: 'beat', cards: cards.slice(), cover });
}

function onDiscard(state: GameState, player: number, cards: Card[]): GameState {
  const trick = requireFollow(state, player, cards);
  if (state.blind[player]) fail('Blind player must use blindPlay');
  return addFollow(state, trick, { player, kind: 'discard', cards: cards.slice() });
}

function onBlindPlay(state: GameState, player: number, cards: Card[]): GameState {
  if (!state.blind[player]) fail('Not a blind player');
  if (state.phase === 'lead') {
    expectActor(state, player);
    if (cards.length !== 1) fail('Blind lead is one card'); // TAXMIN: blind players lead a single card
    if (!holdsAll(state.hands[player], cards)) fail('Cards not in hand');
    return startTrick(state, player, cards.slice(), null);
  }
  const trick = requireFollow(state, player, cards);
  const cover = findCover(bestPlay(trick).cards, cards, state.trump);
  if (cover) return addFollow(state, trick, { player, kind: 'beat', cards: cards.slice(), cover });
  return addFollow(state, trick, { player, kind: 'discard', cards: cards.slice() });
}

function addFollow(state: GameState, trick: Trick, play: TablePlay): GameState {
  const hands = state.hands.slice();
  hands[play.player] = removeCards(hands[play.player], play.cards);
  const plays = [...trick.plays, play];
  const bestIndex = play.kind === 'beat' ? plays.length - 1 : trick.bestIndex;
  let faceUp = state.faceUp;
  let discardOwner = state.discardOwner;
  let trumpHolder = state.trumpHolder;
  if (play.kind === 'beat') {
    faceUp = [...faceUp, ...play.cards];
  } else {
    discardOwner = discardOwner.slice();
    for (const c of play.cards) discardOwner[c] = play.player;
  }
  if (trumpHolder >= 0 && play.cards.includes(state.trumpCard)) trumpHolder = -2;
  const finalHolder = state.finalHolder >= 0 && play.cards.includes(state.finalCard) ? -2 : state.finalHolder;
  const next = nextActive(state, play.player);
  const done = next === trick.leader;
  const newTrick: Trick = { ...trick, plays, bestIndex, winner: done ? plays[bestIndex].player : -1 };
  return {
    ...state,
    hands,
    faceUp,
    discardOwner,
    trumpHolder,
    finalHolder,
    trick: newTrick,
    phase: done ? 'trickEnd' : 'follow',
    turn: done ? newTrick.winner : next,
    events: [],
  };
}

/** Draw from the deck after a trick, starting with the trick winner. */
export function refill(
  state: GameState,
  from: number,
): { hands: Card[][]; deck: Card[]; trumpHolder: number; drewTrump: number; finalHolder: number; drewFinal: number } {
  const hands = state.hands.map((h) => h.slice());
  const deck = state.deck.slice();
  const order = seatsFrom(state, from);
  let trumpHolder = state.trumpHolder;
  let drewTrump = -1;
  let finalHolder = state.finalHolder;
  let drewFinal = -1;
  const draw = (s: number) => {
    const c = deck.shift()!;
    if (c === state.trumpCard && trumpHolder === -1) {
      trumpHolder = s;
      drewTrump = s;
    }
    if (c === state.finalCard && finalHolder === -1) {
      finalHolder = s;
      drewFinal = s;
    }
    hands[s].push(c);
  };
  const need = order.map((s) => Math.max(0, HAND_SIZE - hands[s].length));
  const total = need.reduce((a, b) => a + b, 0);
  if (deck.length >= total) {
    // TAXMIN: enough cards — each player in turn (winner first) fills up to four.
    order.forEach((s, i) => {
      for (let k = 0; k < need[i]; k++) draw(s);
    });
  } else {
    // Not enough: share what is left one card at a time (TAXMIN), trump card comes last.
    let progressed = true;
    while (deck.length > 0 && progressed) {
      progressed = false;
      for (let i = 0; i < order.length && deck.length > 0; i++) {
        if (need[i] > 0) {
          draw(order[i]);
          need[i]--;
          progressed = true;
        }
      }
    }
  }
  return { hands, deck, trumpHolder, drewTrump, finalHolder, drewFinal };
}

function onCollect(state: GameState): GameState {
  if (state.phase !== 'trickEnd' || !state.trick) fail('Nothing to collect');
  const trick = state.trick;
  const winner = trick.winner;
  const all: Card[] = [];
  for (const p of trick.plays) all.push(...p.cards);
  const taken = state.taken.slice();
  taken[winner] = [...taken[winner], ...all];
  const tricksWon = state.tricksWon.slice();
  tricksWon[winner]++;
  const events: GameEvent[] = [{ type: 'trickWon', player: winner, points: sumPoints(all) }];

  let next: GameState = {
    ...state,
    taken,
    tricksWon,
    lastTrick: trick,
    trick: null,
    trickNo: state.trickNo + 1,
  };

  if (trick.combo === 'bura' && state.settings.buraWinsRound && winner === trick.leader) {
    events.push({ type: 'buraWin', player: winner });
    return endRound({ ...next, events }, winner);
  }

  const r = refill(next, winner);
  next = { ...next, hands: r.hands, deck: r.deck, trumpHolder: r.trumpHolder, finalHolder: r.finalHolder };
  if (r.drewTrump >= 0) events.push({ type: 'trumpDrawn', player: r.drewTrump });
  if (r.drewFinal >= 0) {
    // The last card is turned up: its suit is trump from now on.
    const suit = suitOf(next.finalCard);
    next = { ...next, trump: suit, trumpChanged: true };
    events.push({ type: 'trumpChanged', player: r.drewFinal, card: next.finalCard, suit });
  }

  const anyCards = next.hands.some((h, s) => next.active[s] && h.length > 0);
  if (!anyCards) return endRound({ ...next, events }, -1);
  const opened = openTrick(next, winner);
  return { ...opened, events };
}

function endRound(state: GameState, buraWinner: number): GameState {
  const pts = teamPoints(state);
  const act = activeTeams(state);
  const blindTeams = state.teams.map(() => false);
  for (let s = 0; s < state.numSeats; s++) if (state.blind[s]) blindTeams[state.players[s].team] = true;
  const forcedWinner = buraWinner >= 0 ? state.players[buraWinner].team : undefined;
  const out = scoreRound({ points: pts, activeTeams: act, blindTeams, multiplier: state.multiplier, forcedWinner });

  const teams = state.teams.map((t, i) => ({ ...t, penalty: t.penalty + out.penalties[i] }));
  const eliminated: number[] = [];
  for (const i of act) {
    if (teams[i].penalty >= state.settings.penaltyLimit) {
      teams[i].out = true;
      eliminated.push(i);
    }
  }
  const result: RoundResult = {
    round: state.round,
    points: pts,
    penalties: out.penalties,
    totals: teams.map((t) => t.penalty),
    winners: out.winners,
    egg: out.egg,
    multiplier: state.multiplier,
    buraWinner,
    eliminated,
    activeTeams: act,
  };
  const remaining = teams.map((t, i) => (t.out ? -1 : i)).filter((i) => i >= 0);
  const events: GameEvent[] = [...state.events, { type: 'roundEnd' }];
  const base: GameState = {
    ...state,
    teams,
    nextMultiplier: out.nextMultiplier,
    roundResult: result,
    history: [...state.history, result],
    pending: [],
    trick: null,
    events,
  };
  if (remaining.length <= 1) {
    const winnerTeam = remaining.length === 1 ? remaining[0] : -1;
    return { ...base, phase: 'gameOver', winnerTeam, events: [...events, { type: 'gameOver', team: winnerTeam }] };
  }
  return { ...base, phase: 'roundEnd' };
}

function onNextRound(state: GameState): GameState {
  if (state.phase !== 'roundEnd') fail('Round is not over');
  const active = state.players.map((p) => !state.teams[p.team].out);
  // Round 1 starts with a random player; after that the player who took the last
  // trick of the round leads the next one (if they are out, the next player still in).
  const last = state.lastTrick ? state.lastTrick.winner : -1;
  const starter =
    last >= 0 && active[last] ? last : nextActive({ active, numSeats: state.numSeats }, last >= 0 ? last : state.roundStarter);
  return startRound(state, starter, state.round + 1, []);
}

/** Total of all card points in the current round (taken + hands + deck + table). Always 120. */
export function totalPointsInPlay(state: GameState): number {
  let s = 0;
  for (const t of state.taken) s += sumPoints(t);
  for (const h of state.hands) s += sumPoints(h);
  s += sumPoints(state.deck);
  if (state.trick) for (const p of state.trick.plays) s += sumPoints(p.cards);
  return s;
}
