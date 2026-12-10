// Bura online — one Supabase Edge Function for everything the server decides:
// guest accounts and e-mail linking, free coins, lobby rooms, and every game move.
// The full game (all hidden cards) lives in `games`; each player only ever gets
// `seat_views` rows with their own cards (see src/engine/online.ts).
//
// Deployed with verify_jwt = false: the function checks the caller's token itself.
import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import { applyMove, createGame, currentActor, forfeit, hasForfeited, IllegalMoveError, makeRng, mediumMove, moveForSeat, seatView } from './engine.js';

type Json = Record<string, unknown>;
type Mode = '2' | '3' | '4' | '2x2';
interface Seat {
  uid?: string;
  nick?: string;
  avatar?: number;
  bot?: boolean;
  left?: boolean;
}
interface Room {
  id: string;
  owner: string;
  stake: number;
  mode: Mode;
  penalty_limit: number;
  trump_change: boolean;
  bura_wins: boolean;
  redeal: boolean;
  private: boolean;
  seats: (Seat | null)[];
  status: 'waiting' | 'playing' | 'finished';
  game_id: string | null;
  version: number;
}
interface GameRow {
  id: string;
  room_id: string;
  // deno-lint-ignore no-explicit-any
  state: any;
  version: number;
  seat_users: (string | null)[];
  stakes: number[];
  timeouts: number[];
  deadline: string;
  updated_at: string;
  settled: boolean;
}

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db: SupabaseClient = createClient(URL_, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  // x-region: the app asks for the function to run next to the database (eu-central-1)
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  // Without this the browser / app asks again before every request after 5 s of quiet: one more trip to the server.
  'Access-Control-Max-Age': '86400',
};

class Fail extends Error {
  constructor(public code: string, public status = 400) {
    super(code);
  }
}

const out = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const SEATS: Record<Mode, number> = { '2': 2, '3': 3, '4': 4, '2x2': 4 };
const START_COINS = 1000;
const GIFT = 300;
const REFILL_BELOW = 200;
const STAKES = [0, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
// How long each kind of wait lasts on the server (ms).
const T_HUMAN = 30_000;
const T_DECIDE = 15_000;
const T_BOT = 450;
const T_TRICK = 900;
const T_ROUND = 5_000;
/** A computer's step may be asked for this much ahead of its time (the phone asks early to hide the network delay). */
const EARLY_MAX = 400;
const AWAY_AFTER = 2; // decision timeouts in a row (redeal / Bura) → the computer decides at once from then on
// Not moving in time (lead / answer) or leaving the table loses the game: see `forfeit` in the engine.

function randomSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] | 0;
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function cleanNick(v: unknown): string {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
  return s || "O'yinchi";
}
function cleanAvatar(v: unknown): number {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 1 && n <= 24 ? n : 3;
}

async function userOf(req: Request): Promise<string> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) throw new Fail('auth', 401);
  // The sign-in token is checked here with the project's public key (fetched once, then kept in memory),
  // so a move does not wait for a call to the auth server. That call is still made if this check fails.
  try {
    const { data } = await db.auth.getClaims(token);
    const claims = data?.claims;
    if (claims && claims.role === 'authenticated' && typeof claims.sub === 'string' && claims.sub) return claims.sub;
  } catch {
    // checked below
  }
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new Fail('auth', 401);
  return data.user.id;
}

async function profileOf(uid: string) {
  const { data } = await db.from('profiles').select('*').eq('id', uid).maybeSingle();
  if (data) return data;
  const { data: made, error } = await db.from('profiles').insert({ id: uid }).select('*').single();
  if (error) throw new Fail('profile');
  return made;
}

async function changeCoins(uid: string, delta: number): Promise<number | null> {
  if (delta === 0) return (await profileOf(uid)).coins;
  const { data, error } = await db.rpc('change_coins', { p_user: uid, p_delta: delta });
  if (error) throw new Fail('coins');
  return data === null ? null : Number(data);
}

// ---------------------------------------------------------------- accounts

async function guest(body: Json) {
  const email = `g-${crypto.randomUUID()}@guest.bura.app`;
  const password = crypto.randomUUID() + crypto.randomUUID();
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { guest: true } });
  if (error || !data.user) throw new Fail('guest');
  await db.from('profiles').insert({ id: data.user.id, nick: cleanNick(body.nick), avatar: cleanAvatar(body.avatar), coins: START_COINS });
  return { email, password };
}

async function me(uid: string) {
  const profile = await profileOf(uid);
  const { data: u } = await db.auth.admin.getUserById(uid);
  const email = u?.user?.email ?? '';
  const linked = !!email && !email.endsWith('@guest.bura.app');
  const room = await activeRoomOf(uid);
  return { profile, email: linked ? email : null, room };
}

async function setProfile(uid: string, body: Json) {
  await profileOf(uid);
  const { data } = await db
    .from('profiles')
    .update({ nick: cleanNick(body.nick), avatar: cleanAvatar(body.avatar), updated_at: new Date().toISOString() })
    .eq('id', uid)
    .select('*')
    .single();
  return { profile: data };
}

async function link(uid: string, body: Json) {
  const email = String(body.email ?? '').trim().toLowerCase();
  const password = String(body.password ?? '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.endsWith('@guest.bura.app')) throw new Fail('bad_email');
  if (password.length < 6) throw new Fail('short_password');
  const { error } = await db.auth.admin.updateUserById(uid, { email, password, email_confirm: true, user_metadata: { guest: false } });
  if (error) throw new Fail(/already|exists|registered/i.test(error.message) ? 'email_taken' : 'link');
  return { email };
}

/** Once a day: a gift of coins, or a refill to the start amount when nearly broke. */
async function gift(uid: string) {
  const p = await profileOf(uid);
  const today = new Date().toISOString().slice(0, 10);
  if (p.last_gift === today) throw new Fail('gift_taken');
  const add = p.coins < REFILL_BELOW ? START_COINS - p.coins : GIFT;
  const { data } = await db
    .from('profiles')
    .update({ coins: p.coins + add, last_gift: today, updated_at: new Date().toISOString() })
    .eq('id', uid)
    .eq('coins', p.coins)
    .select('*')
    .maybeSingle();
  if (!data) throw new Fail('retry', 409);
  return { added: add, profile: data };
}

// ---------------------------------------------------------------- rooms

async function activeRoomOf(uid: string): Promise<Room | null> {
  const { data } = await db
    .from('rooms')
    .select('*')
    .in('status', ['waiting', 'playing'])
    // a JSON string: postgrest-js would turn an array into a Postgres array literal, not jsonb
    .contains('seats', JSON.stringify([{ uid }]))
    .order('updated_at', { ascending: false })
    .limit(5);
  const rooms = (data ?? []) as Room[];
  // a player who left a running game is no longer "in" it
  return rooms.find((r) => r.seats.some((s) => s?.uid === uid && !s.left)) ?? null;
}

async function loadRoom(id: string): Promise<Room> {
  const { data } = await db.from('rooms').select('*').eq('id', String(id)).maybeSingle();
  if (!data) throw new Fail('no_room', 404);
  return data as Room;
}

async function saveRoom(room: Room, patch: Partial<Room>): Promise<Room | null> {
  const { data } = await db
    .from('rooms')
    .update({ ...patch, version: room.version + 1, updated_at: new Date().toISOString() })
    .eq('id', room.id)
    .eq('version', room.version)
    .select('*')
    .maybeSingle();
  return (data as Room) ?? null;
}

async function seatOf(uid: string) {
  const p = await profileOf(uid);
  return { uid, nick: p.nick, avatar: p.avatar } as Seat;
}

/** Leave any room the player is still waiting in (one table at a time). */
async function leaveWaiting(uid: string) {
  const r = await activeRoomOf(uid);
  if (r && r.status === 'waiting') await leave(uid, { roomId: r.id });
  if (r && r.status === 'playing') throw new Fail('in_game');
}

async function create(uid: string, body: Json) {
  await leaveWaiting(uid);
  const mode = (['2', '3', '4', '2x2'].includes(String(body.mode)) ? String(body.mode) : '2') as Mode;
  const stake = STAKES.includes(Number(body.stake)) ? Number(body.stake) : 100;
  const password = String(body.password ?? '').trim();
  if ((await changeCoins(uid, -stake)) === null) throw new Fail('no_coins');
  const seats: (Seat | null)[] = new Array(SEATS[mode]).fill(null);
  seats[0] = await seatOf(uid);
  const { data, error } = await db
    .from('rooms')
    .insert({
      owner: uid,
      stake,
      mode,
      penalty_limit: Number(body.penaltyLimit) === 24 ? 24 : 12,
      trump_change: body.trumpChange !== false,
      bura_wins: !!body.buraWins,
      redeal: !!body.redeal,
      private: password.length > 0,
      seats,
    })
    .select('*')
    .single();
  if (error || !data) {
    await changeCoins(uid, stake);
    throw new Fail('create');
  }
  if (password) await db.from('room_secrets').insert({ room_id: data.id, password_hash: await sha256(`${data.id}:${password}`) });
  return { room: data };
}

async function join(uid: string, body: Json) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const room = await loadRoom(String(body.roomId));
    if (room.seats.some((s) => s?.uid === uid && !s.left)) return { room };
    if (room.status !== 'waiting') throw new Fail('started');
    const free = room.seats.findIndex((s) => s === null);
    if (free < 0) throw new Fail('full');
    if (room.private) {
      const { data: sec } = await db.from('room_secrets').select('password_hash').eq('room_id', room.id).maybeSingle();
      if (!sec || sec.password_hash !== (await sha256(`${room.id}:${String(body.password ?? '').trim()}`))) throw new Fail('password');
    }
    if (attempt === 0) await leaveWaiting(uid);
    if ((await changeCoins(uid, -room.stake)) === null) throw new Fail('no_coins');
    const seats = room.seats.slice();
    seats[free] = await seatOf(uid);
    const saved = await saveRoom(room, { seats });
    if (!saved) {
      await changeCoins(uid, room.stake); // somebody else changed the room first — try again
      continue;
    }
    if (seats.every((s) => s !== null)) {
      const started = await startGame(saved);
      return { room: started.room, row: rowFor(started.game, uid) };
    }
    return { room: saved };
  }
  throw new Fail('busy', 409);
}

async function leave(uid: string, body: Json) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const room = await loadRoom(String(body.roomId));
    const seat = room.seats.findIndex((s) => s?.uid === uid);
    if (seat < 0) return { ok: true };
    if (room.status === 'waiting') {
      const seats = room.seats.slice();
      seats[seat] = null;
      const humans = seats.filter((s) => s?.uid).length;
      if (humans === 0) {
        const { data } = await db.from('rooms').delete().eq('id', room.id).eq('version', room.version).select('id');
        if (!data?.length) continue;
      } else {
        const owner = room.owner === uid ? seats.find((s) => s?.uid)!.uid! : room.owner;
        if (!(await saveRoom(room, { seats, owner }))) continue;
      }
      await changeCoins(uid, room.stake);
      return { ok: true };
    }
    if (room.status === 'playing') {
      // leaving a running game loses it: the stake stays in the pot, the computer plays the
      // player's cards until the round ends (with two teams the other one wins at once)
      const seats = room.seats.slice();
      seats[seat] = { ...seats[seat]!, left: true };
      if (!(await saveRoom(room, { seats }))) continue;
      if (room.game_id) await forfeitSeat(room.game_id, seat);
      return { ok: true };
    }
    return { ok: true };
  }
  throw new Fail('busy', 409);
}

async function start(uid: string, body: Json) {
  const room = await loadRoom(String(body.roomId));
  if (room.owner !== uid) throw new Fail('not_owner', 403);
  if (room.status !== 'waiting') return { room };
  const started = await startGame(room);
  return { room: started.room, row: rowFor(started.game, uid) };
}

/** Quick game: sit at an open table you can afford with the asked player count, or open one. */
async function quick(uid: string, body: Json) {
  const current = await activeRoomOf(uid);
  if (current) return { room: current };
  const p = await profileOf(uid);
  const mode = ['2', '3', '4', '2x2'].includes(String(body.mode)) ? String(body.mode) : '';
  const since = new Date(Date.now() - 20 * 60_000).toISOString();
  let query = db.from('rooms').select('*').eq('status', 'waiting').eq('private', false).lte('stake', p.coins).gte('updated_at', since);
  // only tables for the asked number of players (the app asks for two)
  if (mode) query = query.eq('mode', mode);
  const { data } = await query.order('created_at', { ascending: true }).limit(30);
  const open = ((data ?? []) as Room[]).filter((r) => r.seats.some((s) => s === null));
  for (const r of open) {
    try {
      return await join(uid, { roomId: r.id });
    } catch (e) {
      if (!(e instanceof Fail)) throw e;
    }
  }
  return await create(uid, { mode: mode || '2', stake: Math.min(100, p.coins >= 100 ? 100 : 0) });
}

// ---------------------------------------------------------------- games

async function loadGame(id: string): Promise<GameRow> {
  const { data } = await db.from('games').select('*').eq('id', String(id)).maybeSingle();
  if (!data) throw new Fail('no_game', 404);
  return data as GameRow;
}

// deno-lint-ignore no-explicit-any
function waitFor(state: any, g: Pick<GameRow, 'seat_users' | 'timeouts'>): number {
  if (state.phase === 'trickEnd') return T_TRICK;
  if (state.phase === 'roundEnd') return T_ROUND;
  if (state.phase === 'gameOver') return 0;
  const actor = currentActor(state);
  if (actor === null) return T_BOT;
  if (!g.seat_users[actor] || g.timeouts[actor] >= AWAY_AFTER) return T_BOT;
  return state.phase === 'lead' || state.phase === 'follow' ? T_HUMAN : T_DECIDE;
}

/** The caller's own `seat_views` row for this game state (sent back so the phone needs no extra read). */
function rowFor(g: GameRow, uid: string) {
  const seat = g.seat_users.indexOf(uid);
  if (seat < 0) return undefined;
  return { game_id: g.id, version: g.version, deadline: g.deadline, updated_at: g.updated_at, view: seatView(g.state, seat) };
}

async function writeViews(g: GameRow) {
  const rows = g.seat_users
    .map((user, seat) => ({ user, seat }))
    .filter((x) => x.user)
    .map(({ user, seat }) => ({ seat, user_id: user, version: g.version, deadline: g.deadline, view: seatView(g.state, seat) }));
  const { error } = await db.rpc('put_views', { p_game: g.id, p_rows: rows });
  if (error) throw new Fail('views');
}

async function startGame(room: Room): Promise<{ room: Room; game: GameRow }> {
  const n = SEATS[room.mode];
  const seats = room.seats.slice();
  let botAvatar = 0;
  const botAvatars = [1, 4, 7, 9];
  for (let i = 0; i < n; i++) if (!seats[i]) seats[i] = { bot: true, avatar: botAvatars[botAvatar++ % botAvatars.length] };
  const seatUsers = seats.map((s) => s?.uid ?? null);
  const settings = {
    mode: room.mode,
    combos: 'always',
    buraWinsRound: room.bura_wins,
    redeal: room.redeal,
    trumpChange: room.trump_change,
    penaltyLimit: room.penalty_limit,
  };
  const state = createGame({ settings, seed: randomSeed(), humans: seatUsers.map((u) => !!u) });
  const base = { seat_users: seatUsers, timeouts: seatUsers.map(() => 0) };
  // + about the time the phones spend dealing the cards out (4 cards a player, then the trump), so a
  // computer that starts plays right after the deal instead of the table standing still
  const deadline = new Date(Date.now() + waitFor(state, base) + state.numSeats * 320 + 250).toISOString();
  const { data: game, error } = await db
    .from('games')
    .insert({ room_id: room.id, state, seat_users: seatUsers, stakes: seatUsers.map((u) => (u ? room.stake : 0)), timeouts: base.timeouts, deadline })
    .select('*')
    .single();
  if (error || !game) throw new Fail('start');
  const saved = await saveRoom(room, { seats, status: 'playing', game_id: game.id });
  if (!saved) {
    await db.from('games').delete().eq('id', game.id);
    throw new Fail('busy', 409);
  }
  await writeViews(game as GameRow);
  return { room: saved, game: game as GameRow };
}

// deno-lint-ignore no-explicit-any
async function commit(g: GameRow, state: any, timeouts: number[]): Promise<GameRow> {
  const deadline = new Date(Date.now() + waitFor(state, { seat_users: g.seat_users, timeouts })).toISOString();
  const { data } = await db
    .from('games')
    .update({ state, version: g.version + 1, timeouts, deadline, updated_at: new Date().toISOString() })
    .eq('id', g.id)
    .eq('version', g.version)
    .select('*')
    .maybeSingle();
  if (!data) throw new Fail('stale', 409);
  const next = data as GameRow;
  await writeViews(next);
  if (state.phase === 'gameOver') await settle(next);
  return next;
}

/** Pay the pot to the winners (once), count games and wins, close the room. */
async function settle(g: GameRow) {
  const { data: claimed } = await db.from('games').update({ settled: true }).eq('id', g.id).eq('settled', false).select('id');
  if (!claimed?.length) return;
  const state = g.state;
  const pot = g.stakes.reduce((a, b) => a + b, 0);
  const winners: string[] =
    state.winnerTeam >= 0
      ? state.teams[state.winnerTeam].members.map((s: number) => g.seat_users[s]).filter((u: string | null) => !!u)
      : [];
  const share = winners.length ? Math.floor(pot / winners.length) : 0;
  for (const uid of new Set(g.seat_users.filter((u): u is string => !!u))) {
    const p = await profileOf(uid);
    const won = winners.includes(uid);
    await db
      .from('profiles')
      .update({ games: p.games + 1, wins: p.wins + (won ? 1 : 0), updated_at: new Date().toISOString() })
      .eq('id', uid);
    if (won && share > 0) await changeCoins(uid, share);
  }
  await db.from('rooms').update({ status: 'finished', updated_at: new Date().toISOString() }).eq('id', g.room_id);
}

async function move(uid: string, body: Json) {
  const g = await loadGame(String(body.gameId));
  const seat = g.seat_users.indexOf(uid);
  if (seat < 0) throw new Fail('not_in_game', 403);
  if (hasForfeited(g.state, seat)) throw new Fail('forfeit');
  if (currentActor(g.state) !== seat) throw new Fail('not_your_turn');
  let state;
  try {
    state = applyMove(g.state, moveForSeat(body.move, seat));
  } catch (e) {
    if (e instanceof IllegalMoveError) throw new Fail('illegal');
    throw e;
  }
  const timeouts = g.timeouts.slice();
  timeouts[seat] = 0; // back at the table
  const next = await commit(g, state, timeouts);
  return { version: next.version, row: rowFor(next, uid) };
}

/** Anyone at the table may call this once the deadline has passed: the server takes the next system / bot / timeout step. */
async function tick(uid: string, body: Json) {
  const g = await loadGame(String(body.gameId));
  if (!g.seat_users.includes(uid)) throw new Fail('not_in_game', 403);
  const left = Date.parse(g.deadline) - Date.now();
  if (g.state.phase === 'gameOver') {
    if (!g.settled) await settle(g);
    return { version: g.version, over: true };
  }
  if (left > 0) {
    // The phones ask a moment ahead of the deadline, so the network delay is hidden: a
    // computer's step is then taken right on time. A person's time is never cut short.
    const wait = waitFor(g.state, g);
    if (left > EARLY_MAX || wait === T_HUMAN || wait === T_DECIDE) return { version: g.version, wait: left };
    await new Promise((r) => setTimeout(r, left));
  }
  let state;
  const timeouts = g.timeouts.slice();
  if (g.state.phase === 'trickEnd') state = applyMove(g.state, { type: 'collect' });
  else if (g.state.phase === 'roundEnd') state = applyMove(g.state, { type: 'nextRound' });
  else {
    const actor = currentActor(g.state);
    if (actor === null) return { version: g.version };
    let base = g.state;
    const human = !!g.seat_users[actor] && timeouts[actor] < 99 && !hasForfeited(base, actor);
    if (human && (base.phase === 'lead' || base.phase === 'follow')) {
      // time is up: the player has lost (the computer plays their cards until the round ends)
      base = forfeit(base, actor);
      timeouts[actor] = 99;
    } else if (g.seat_users[actor] && timeouts[actor] < 99) timeouts[actor]++;
    if (base.phase === 'gameOver') state = base;
    else {
      const m = mediumMove(base, actor, { rng: makeRng(randomSeed()) });
      state = applyMove(base, m);
      // the players also learn about the forfeit (it happened just before this move)
      if (base !== g.state) state = { ...state, events: [...base.events, ...state.events] };
    }
  }
  let next;
  try {
    next = await commit(g, state, timeouts);
  } catch (e) {
    // Every phone at the table asks for the step; another one got it in first. Answer with the
    // result, so this phone does not have to wait for it to come by realtime.
    if (!(e instanceof Fail && e.code === 'stale')) throw e;
    const now = await loadGame(g.id);
    return { version: now.version, row: rowFor(now, uid) };
  }
  return { version: next.version, row: rowFor(next, uid) };
}

/** `seat` left the table: their team loses (see `forfeit`); retried if another step got in first. */
async function forfeitSeat(gameId: string, seat: number) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const g = await loadGame(gameId);
    if (g.state.phase === 'gameOver') return;
    const timeouts = g.timeouts.slice();
    timeouts[seat] = 99;
    const state = forfeit(g.state, seat);
    try {
      if (state === g.state) {
        // already lost on time: just make sure the computer plays at once
        await db.from('games').update({ timeouts }).eq('id', g.id);
        return;
      }
      await commit(g, state, timeouts);
      return;
    } catch (e) {
      if (e instanceof Fail && e.code === 'stale') continue;
      throw e;
    }
  }
}

// ---------------------------------------------------------------- entry

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const body = (await req.json().catch(() => ({}))) as Json;
    const action = String(body.action ?? '');
    if (action === 'guest') return out(await guest(body));
    const uid = await userOf(req);
    switch (action) {
      case 'me':
        return out(await me(uid));
      case 'profile':
        return out(await setProfile(uid, body));
      case 'link':
        return out(await link(uid, body));
      case 'gift':
        return out(await gift(uid));
      case 'create':
        return out(await create(uid, body));
      case 'join':
        return out(await join(uid, body));
      case 'leave':
        return out(await leave(uid, body));
      case 'start':
        return out(await start(uid, body));
      case 'quick':
        return out(await quick(uid, body));
      case 'move':
        return out(await move(uid, body));
      case 'tick':
        return out(await tick(uid, body));
      default:
        throw new Fail('unknown_action', 404);
    }
  } catch (e) {
    if (e instanceof Fail) return out({ error: e.code }, e.status);
    console.error(e);
    return out({ error: 'server' }, 500);
  }
});
