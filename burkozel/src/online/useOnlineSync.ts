import { useEffect } from 'react';
import { refreshOnline, useGame, type OnlineView } from '../store/gameStore';
import { api, sb } from './client';

/**
 * Keeps an online game in step with the server:
 *  - listens for this player's view (realtime), with a slow poll as a safety net;
 *  - when the server's deadline passes (a computer player's turn, collecting a
 *    trick, the next round, or someone taking too long), asks it to take the next
 *    step. Every phone at the table does this; the server acts only once.
 */
/**
 * Ask for the next step this much before its time: the request is on its way while the
 * time runs out, and the server takes a computer's step right on time (never early for a
 * person). Hides the network delay that made every computer move feel slow.
 */
const AHEAD = 300;

export function useOnlineSync(): void {
  const gameId = useGame((s) => s.online?.gameId ?? null);
  const version = useGame((s) => s.online?.version ?? -1);
  const deadlineAt = useGame((s) => s.online?.deadlineAt ?? 0);
  const over = useGame((s) => s.game?.phase === 'gameOver');

  useEffect(() => {
    if (!gameId) return;
    const receive = (row: unknown) => useGame.getState().receiveOnline(row as OnlineView);
    const channel = sb()
      .channel(`view-${gameId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seat_views', filter: `game_id=eq.${gameId}` }, (p) => receive(p.new))
      .subscribe();
    void refreshOnline();
    const poll = setInterval(() => void refreshOnline(), 4000);
    const onVisible = () => document.visibilityState === 'visible' && void refreshOnline();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
      void sb().removeChannel(channel);
    };
  }, [gameId]);

  useEffect(() => {
    if (!gameId || version < 0 || over) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (cancelled) return;
      try {
        const r = await api<{ wait?: number; row?: OnlineView }>('tick', { gameId });
        // the step's result comes back with the answer: no extra read (and no waiting for realtime)
        if (r.row) useGame.getState().receiveOnline(r.row);
        if (cancelled) return;
        if (r.wait) timer = setTimeout(tick, Math.max(20, r.wait - AHEAD) + Math.random() * 40);
        else if (!r.row) void refreshOnline();
      } catch {
        // someone else already took the step (or a network blip): the view will catch up
        if (!cancelled) timer = setTimeout(() => void refreshOnline(), 800);
      }
    };
    // a little random spread so the phones at a table don't all ask at the same instant
    timer = setTimeout(tick, Math.max(0, deadlineAt - Date.now() - AHEAD) + Math.random() * 40);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [gameId, version, deadlineAt, over]);
}
