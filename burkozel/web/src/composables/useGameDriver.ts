import { currentActor } from '@core/engine/game';
import { requestAiMove } from '@core/store/aiRunner';
import { watch } from 'vue';
import { useGame } from '../stores/game';
import { useSettings } from '../stores/settings';
import { SPEED } from './speed';
import { useOnlineSync } from './useOnlineSync';

const AUTO_COLLECT_MS = 1500;

/**
 * Drives everything that is not the human: AI moves (with a natural 0.6–1.0 s
 * "thinking" pause) and automatic trick collection. Stale answers are dropped by `version`.
 */
export function useGameDriver(): void {
  const game = useGame();
  const settings = useSettings();
  useOnlineSync();

  watch(
    () =>
      [game.version, game.screen, game.exitDialog, game.intro, settings.aiLevel, settings.collect, settings.hintSeen, settings.speed, !!game.online] as const,
    ([version, screen, exitDialog, intro, level, collect, hintSeen, speed, online], _old, onCleanup) => {
      const g = game.game;
      // Online the server plays the computer players and moves the game on.
      if (online) return;
      // Everything waits while a dialog is open (leave? / first-game hint).
      if (!g || screen !== 'game' || exitDialog || intro !== 'done' || !hintSeen) return;
      const timers: ReturnType<typeof setTimeout>[] = [];
      let cancelled = false;
      const spectating = !g.active[0];
      const pace = (speed === 'fast' ? 0.5 : 1) * SPEED;
      const still = () => !cancelled && game.version === version;

      if (g.phase === 'trickEnd') {
        if (collect === 'auto' || spectating) {
          timers.push(setTimeout(() => still() && game.play({ type: 'collect' }), (spectating ? 800 : AUTO_COLLECT_MS) * pace));
        }
      } else if (g.phase === 'roundEnd') {
        // The human taps to go on; when only watching the AIs, go on by itself.
        if (spectating) timers.push(setTimeout(() => still() && game.play({ type: 'nextRound' }), 2600 * pace));
      } else if (g.phase !== 'gameOver') {
        const actor = currentActor(g);
        if (actor !== null && !(g.players[actor].isHuman && g.active[actor])) {
          const quick = g.phase === 'combo' || g.phase === 'redeal';
          const delay = (spectating ? 350 : quick ? 250 : 600 + Math.random() * 400) * pace;
          const started = performance.now();
          void requestAiMove(level, g, actor).then((move) => {
            const wait = Math.max(0, delay - (performance.now() - started));
            if (!cancelled) timers.push(setTimeout(() => still() && game.play(move), wait));
          });
        }
      }
      onCleanup(() => {
        cancelled = true;
        timers.forEach(clearTimeout);
      });
    },
    { immediate: true },
  );
}
