/**
 * End-to-end check of online play against the real server: guest accounts sit at
 * one table and play a whole game through the API, each seeing only its own view.
 *
 *   npx tsx scripts/online-sim.ts [mode=2] [stake=100]
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { legalMoves } from '../src/engine/game';
import { realCardsIn } from '../src/engine/online';
import type { GameState, Move } from '../src/engine/types';
import { ONLINE_KEY, ONLINE_URL } from '../src/online/config';

const mode = process.argv[2] ?? '2';
const stake = Number(process.argv[3] ?? 100);
const seats = mode === '2' ? 2 : mode === '3' ? 3 : 4;

interface Player {
  name: string;
  sb: SupabaseClient;
  uid: string;
  gameId?: string;
  coins0?: number;
}

async function call(p: Player | null, body: Record<string, unknown>) {
  const sb = p?.sb ?? createClient(ONLINE_URL, ONLINE_KEY);
  const { data, error } = await sb.functions.invoke('api', { body });
  if (error) {
    const ctx = (error as { context?: { text?: () => Promise<string>; body?: unknown } }).context;
    const text = ctx && typeof ctx.text === 'function' ? await ctx.text() : `${error.message} ${JSON.stringify(ctx ?? {})}`;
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

async function view(p: Player): Promise<{ version: number; deadline: string; updated_at: string; view: GameState } | null> {
  const { data, error } = await p.sb.from('seat_views').select('version, deadline, updated_at, view').eq('game_id', p.gameId!).eq('user_id', p.uid).maybeSingle();
  if (error) throw error;
  return data as never;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const players: Player[] = [];
  for (let i = 0; i < seats; i++) players.push(await guest(`Sinov${i + 1}`));
  for (const p of players) p.coins0 = (await call(p, { action: 'me' })).profile.coins;
  console.log('guests:', players.map((p) => `${p.name}=${p.coins0}`).join(' '));

  // the first one opens a table, the others take "quick game"
  const created = await call(players[0], { action: 'create', mode, stake, penaltyLimit: 12, trumpChange: true });
  let room = created.room;
  console.log('room', room.id, 'stake', room.stake);
  for (const p of players.slice(1)) room = (await call(p, { action: 'quick', mode })).room;
  if (room.status !== 'playing') throw new Error(`room not started: ${room.status}`);
  for (const p of players) p.gameId = room.game_id;
  console.log('game', room.game_id, 'started');

  // a player who is not seated must not read anyone's view
  const outsider = await guest('Begona');
  const { data: peek } = await outsider.sb.from('seat_views').select('seat').eq('game_id', room.game_id);
  if (peek && peek.length) throw new Error('an outsider can read seat views!');

  let moves = 0;
  let ticks = 0;
  let checks = 0;
  const t0 = Date.now();
  for (let loop = 0; loop < 4000; loop++) {
    let acted = false;
    let over = false;
    for (const p of players) {
      const v = await view(p);
      if (!v) continue;
      const g = v.view;
      // nothing hidden may leak into a view
      const real = realCardsIn(g);
      const mine = new Set(g.hands[0]);
      for (let s = 1; s < g.numSeats; s++) for (const c of g.hands[s]) if (c < 36) throw new Error(`${p.name} sees seat ${s}'s card ${c}`);
      for (const c of g.deck) if (c < 36) throw new Error(`${p.name} sees the deck`);
      void real;
      void mine;
      checks++;
      if (g.phase === 'gameOver') {
        over = true;
        continue;
      }
      const myTurn = ['lead', 'follow', 'combo', 'redeal'].includes(g.phase) && g.turn === 0;
      if (myTurn) {
        const options = legalMoves(g);
        const move: Move = options[Math.floor(Math.random() * options.length)];
        try {
          await call(p, { action: 'move', gameId: p.gameId, move });
          moves++;
          acted = true;
        } catch (e) {
          if (!/stale|not_your_turn/.test(String(e))) throw e;
        }
      } else if (Date.parse(v.deadline) - Date.parse(v.updated_at) - (Date.now() - Date.parse(v.updated_at)) <= 0) {
        const r = await call(p, { action: 'tick', gameId: p.gameId }).catch((e) => {
          if (/stale/.test(String(e))) return null;
          throw e;
        });
        if (r && !r.wait) {
          ticks++;
          acted = true;
        }
      }
    }
    if (over) break;
    if (!acted) await sleep(250);
  }
  const final = await view(players[0]);
  const g = final!.view;
  console.log(`finished: phase ${g.phase}, rounds ${g.round}, moves ${moves}, server steps ${ticks}, view checks ${checks}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (g.phase !== 'gameOver') throw new Error('game did not finish');
  await sleep(500);
  const after = [];
  for (const p of players) after.push((await call(p, { action: 'me' })).profile);
  const pot = stake * seats;
  const delta = after.map((pr, i) => pr.coins - players[i].coins0!);
  console.log('coins change:', players.map((p, i) => `${p.name} ${delta[i] >= 0 ? '+' : ''}${delta[i]}`).join(', '), 'games:', after.map((a) => a.games).join(','), 'wins:', after.map((a) => a.wins).join(','));
  const total = delta.reduce((a, b) => a + b, 0);
  if (total !== 0 && !(g.winnerTeam < 0 && total === -pot)) throw new Error(`coins not conserved: ${total}`);
  const { data: r2 } = await players[0].sb.from('rooms').select('status').eq('id', room.id).single();
  console.log('room status:', r2!.status);
  console.log('OK');
}

main().catch((e) => {
  console.error('FAILED:', e.message ?? e);
  process.exit(1);
});
