/**
 * How long online play takes against the real server: a guest opens a table,
 * starts it with the computer and plays, timing every step — its own move until
 * the new view is there, and each computer move as the phone sees it.
 *
 *   NODE_USE_ENV_PROXY=1 npx tsx scripts/online-latency.ts [moves=10] [mode=3] [region]
 *
 * `region` (e.g. eu-central-1) runs the server function next to the database.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { currentActor, legalMoves } from '../src/engine/game';
import type { GameState, Move } from '../src/engine/types';
import { ONLINE_KEY, ONLINE_URL } from '../src/online/config';

const wantMoves = Number(process.argv[2] ?? 10);
const mode = process.argv[3] ?? '3';
const region = process.argv[4];

interface ViewRow {
  version: number;
  deadline: string;
  updated_at: string;
  view: GameState;
}

const times: Record<string, number[]> = {};
function note(what: string, ms: number) {
  (times[what] ??= []).push(ms);
}

async function call(sb: SupabaseClient, body: Record<string, unknown>, what = String(body.action)) {
  const t0 = performance.now();
  const { data, error } = await sb.functions.invoke('api', { body, ...(region ? { region: region as never } : {}) });
  const ms = performance.now() - t0;
  if (error) {
    const ctx = (error as { context?: { text?: () => Promise<string> } }).context;
    const text = ctx && typeof ctx.text === 'function' ? await ctx.text() : error.message;
    throw new Error(`${body.action}: ${text}`);
  }
  note(what, ms);
  return data;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Ask for a step this much before its time, as the app does (src/online/useOnlineSync.ts). */
const AHEAD = 300;

async function main() {
  const anon = createClient(ONLINE_URL, ONLINE_KEY, { auth: { persistSession: false } });
  const creds = await call(anon, { action: 'guest', nick: 'Tezlik', avatar: 3 });
  const sb = createClient(ONLINE_URL, ONLINE_KEY, { auth: { persistSession: false } });
  const { data: auth, error } = await sb.auth.signInWithPassword(creds);
  if (error) throw error;
  const uid = auth.user!.id;
  console.log('guest', uid);
  for (let i = 0; i < 4; i++) await call(sb, { action: 'me' });

  const view = async (gameId: string): Promise<ViewRow> => {
    const t0 = performance.now();
    const { data } = await sb.from('seat_views').select('version, deadline, updated_at, view').eq('game_id', gameId).eq('user_id', uid).single();
    note('read view', performance.now() - t0);
    return data as ViewRow;
  };

  const created = await call(sb, { action: 'create', mode, stake: 0, penaltyLimit: 12, trumpChange: true, redeal: false });
  const t0 = performance.now();
  const started = await call(sb, { action: 'start', roomId: created.room.id });
  const gameId = started.room.game_id as string;
  let v = await view(gameId);
  /** When the current view arrived (its deadline counts from here, like in the app). */
  let got = performance.now();
  console.log(`start → first view ${(performance.now() - t0).toFixed(0)} ms`);

  let played = 0;
  let mismatches = 0;
  let last = performance.now();
  let lastVersion = v.version;
  while (played < wantMoves && v.view.phase !== 'gameOver') {
    const g = v.view;
    const actor = currentActor(g);
    if (actor === 0 && (g.phase === 'lead' || g.phase === 'follow' || g.phase === 'combo' || g.phase === 'redeal')) {
      const options = legalMoves(g);
      const move: Move = options[Math.floor(Math.random() * options.length)];
      const m0 = performance.now();
      const r = await call(sb, { action: 'move', gameId, move });
      // the answer carries the new view (as the app uses it); check it against the table's row
      if (r.row) {
        v = r.row;
        got = performance.now();
        note('my move → new view', performance.now() - m0);
        const read = await view(gameId);
        if (read.version !== v.version || JSON.stringify(read.view) !== JSON.stringify(v.view)) mismatches++;
      } else {
        v = await view(gameId);
        got = performance.now();
        note('my move → new view', performance.now() - m0);
      }
      played++;
      last = performance.now();
      lastVersion = v.version;
      continue;
    }
    // someone else's step: ask a moment before the server's deadline, as the app does
    const total = Date.parse(v.deadline) - Date.parse(v.updated_at);
    const left = got + total - performance.now() - AHEAD;
    if (left > 0) await sleep(left);
    let row: ViewRow | undefined;
    for (let k = 0; k < 20; k++) {
      try {
        const r = await call(sb, { action: 'tick', gameId });
        if (r.wait) {
          note('tick came early (asked again)', 0);
          await sleep(Math.max(20, r.wait - AHEAD));
          continue;
        }
        row = r.row;
      } catch (e) {
        if (!/stale/.test(String(e))) throw e;
      }
      break;
    }
    v = row ?? (await view(gameId));
    got = performance.now();
    if (v.version !== lastVersion) {
      const kind = g.phase === 'trickEnd' ? 'trick collected' : g.phase === 'roundEnd' ? 'next round' : 'computer move';
      note(`${kind} (since previous step)`, performance.now() - last);
      last = performance.now();
      lastVersion = v.version;
    }
  }
  await call(sb, { action: 'leave', roomId: created.room.id }).catch(() => {});

  console.log(`\nregion: ${region ?? 'nearest'}  mode: ${mode}`);
  for (const [what, list] of Object.entries(times)) {
    const s = list.slice().sort((a, b) => a - b);
    const med = s[Math.floor(s.length / 2)];
    console.log(`${what.padEnd(36)} n=${String(s.length).padStart(2)}  median ${med.toFixed(0).padStart(5)} ms  min ${s[0].toFixed(0).padStart(5)}  max ${s[s.length - 1].toFixed(0).padStart(5)}`);
  }
  console.log(`answers whose view differed from the stored row: ${mismatches}`);
  console.log(`\nguest to delete: ${uid}`);
}

main().catch((e) => {
  console.error('FAILED:', e.message ?? e);
  process.exit(1);
});
