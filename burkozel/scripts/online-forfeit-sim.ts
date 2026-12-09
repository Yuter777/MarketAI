/**
 * Online rule check against the real server: a player who does not move in time
 * loses, and so does a player who leaves the table.
 *
 *   NODE_USE_ENV_PROXY=1 npx tsx scripts/online-forfeit-sim.ts
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { currentActor } from '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { ONLINE_KEY, ONLINE_URL } from '../src/online/config';

interface Player {
  name: string;
  sb: SupabaseClient;
  uid: string;
}

async function call(p: Player | null, body: Record<string, unknown>) {
  const sb = p?.sb ?? createClient(ONLINE_URL, ONLINE_KEY);
  const { data, error } = await sb.functions.invoke('api', { body });
  if (error) {
    const ctx = (error as { context?: { text?: () => Promise<string> } }).context;
    const text = ctx && typeof ctx.text === 'function' ? await ctx.text() : error.message;
    throw new Error(`${p?.name ?? 'anon'} ${body.action}: ${text}`);
  }
  return data;
}

async function guest(name: string): Promise<Player> {
  const creds = await call(null, { action: 'guest', nick: name, avatar: 5 });
  const sb = createClient(ONLINE_URL, ONLINE_KEY, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signInWithPassword(creds);
  if (error) throw error;
  return { name, sb, uid: data.user!.id };
}

async function view(p: Player, gameId: string): Promise<{ version: number; view: GameState } | null> {
  const { data } = await p.sb.from('seat_views').select('version, view').eq('game_id', gameId).eq('user_id', p.uid).maybeSingle();
  return data as never;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const coins = async (p: Player) => (await call(p, { action: 'me' })).profile.coins as number;

async function table(a: Player, b: Player): Promise<string> {
  const created = await call(a, { action: 'create', mode: '2', stake: 100, penaltyLimit: 12, trumpChange: true, redeal: false });
  const joined = await call(b, { action: 'join', roomId: created.room.id });
  if (joined.room.status !== 'playing') throw new Error('room did not start');
  return joined.room.game_id as string;
}

function check(ok: boolean, what: string) {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${what}`);
  if (!ok) process.exitCode = 1;
}

async function main() {
  const a = await guest('MuddatA');
  const b = await guest('MuddatB');
  const [a0, b0] = [await coins(a), await coins(b)];

  // 1) nobody moves: whoever's turn it is loses when the time is up
  const g1 = await table(a, b);
  const v0 = (await view(a, g1))!.view; // a sees itself as seat 0
  const actorForA = currentActor(v0);
  console.log('game 1:', g1, 'phase', v0.phase, 'actor (as a sees it)', actorForA);
  const t0 = Date.now();
  let over: GameState | null = null;
  while (Date.now() - t0 < 80_000) {
    await sleep(3000);
    const r = await call(a, { action: 'tick', gameId: g1 }).catch((e) => ({ error: String(e) }));
    const v = (await view(a, g1))!.view;
    if (v.phase === 'gameOver') {
      over = v;
      console.log(`  game over after ${Math.round((Date.now() - t0) / 1000)} s`, JSON.stringify(r));
      break;
    }
  }
  check(!!over, 'the game ended because a player ran out of time');
  if (over) {
    const loserSeat = actorForA ?? -1;
    check(over.events.some((e) => e.type === 'forfeit'), 'the players were told about the forfeit');
    check(over.winnerTeam === over.players[loserSeat === 0 ? 1 : 0].team, 'the other player won');
  }
  await sleep(1500);
  const [a1, b1] = [await coins(a), await coins(b)];
  console.log(`  coins a ${a0}→${a1}, b ${b0}→${b1}`);
  check(a1 + b1 === a0 + b0 && Math.abs(a1 - a0) === 100, 'the pot went to the winner');

  // 2) leaving the table loses at once
  const g2 = await table(a, b);
  await sleep(1000);
  const roomOfB = (await call(b, { action: 'me' })).room;
  await call(b, { action: 'leave', roomId: roomOfB.id });
  await sleep(1500);
  const after = (await view(a, g2))!.view;
  check(after.phase === 'gameOver' && after.winnerTeam === after.players[0].team, 'the player who stayed won when the other left');
  const [a2, b2] = [await coins(a), await coins(b)];
  console.log(`  coins a ${a1}→${a2}, b ${b1}→${b2}`);
  check(a2 - a1 === 100 && b1 - b2 === 100, 'the leaver lost the stake, the other got the pot');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
