import { api, sb } from '@core/online/client';
import { watch } from 'vue';
import { useGame, type OnlineView } from '../stores/game';

/**
 * Keeps an online game in step with the server:
 *  - listens for this player's view (realtime), with a slow poll as a safety net;
 *  - when the server's deadline passes (a computer player's turn, collecting a
 *    trick, the next round, or someone taking too long), asks it to take the next
 *    step. Every browser at the table does this; the server acts only once.
 */
export function useOnlineSync(): void {
  const game = useGame();

  watch(
    () => game.online?.gameId ?? null,
    (gameId, _old, onCleanup) => {
      if (!gameId) return;
      const channel = sb()
        .channel(`view-${gameId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'seat_views', filter: `game_id=eq.${gameId}` }, (p) =>
          game.receiveOnline(p.new as OnlineView),
        )
        .subscribe();
      void game.refreshOnline();
      const poll = setInterval(() => void game.refreshOnline(), 4000);
      const onVisible = () => document.visibilityState === 'visible' && void game.refreshOnline();
      document.addEventListener('visibilitychange', onVisible);
      onCleanup(() => {
        clearInterval(poll);
        document.removeEventListener('visibilitychange', onVisible);
        void sb().removeChannel(channel);
      });
    },
    { immediate: true },
  );

  watch(
    () => [game.online?.gameId ?? null, game.online?.version ?? -1, game.online?.deadlineAt ?? 0, game.game?.phase === 'gameOver'] as const,
    ([gameId, version, deadlineAt, over], _old, onCleanup) => {
      if (!gameId || version < 0 || over) return;
      let cancelled = false;
      let timer: ReturnType<typeof setTimeout>;
      const tick = async () => {
        if (cancelled) return;
        try {
          const r = await api<{ wait?: number }>('tick', { gameId });
          if (cancelled) return;
          if (r.wait) timer = setTimeout(tick, r.wait + 150 + Math.random() * 250);
          else void game.refreshOnline();
        } catch {
          // someone else already took the step (or a network blip): the view will catch up
          if (!cancelled) timer = setTimeout(() => void game.refreshOnline(), 800);
        }
      };
      // a little random delay so the browsers at a table don't all ask at the same instant
      timer = setTimeout(tick, Math.max(0, deadlineAt - Date.now()) + 120 + Math.random() * 300);
      onCleanup(() => {
        cancelled = true;
        clearTimeout(timer);
      });
    },
    { immediate: true },
  );
}
