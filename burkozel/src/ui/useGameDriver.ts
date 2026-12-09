import { useEffect } from 'react';
import { currentActor } from '../engine/game';
import { useOnlineSync } from '../online/useOnlineSync';
import { requestAiMove } from '../store/aiRunner';
import { useGame } from '../store/gameStore';
import { useSettings } from '../store/settings';

const AUTO_COLLECT_MS = 1500;
/** After a round the scores stay on the table this long, then the next round is dealt. */
const ROUND_PAUSE_MS = 4500;
/** `?fast` in the URL shortens all pauses (used by the automated browser run). */
export const SPEED = typeof location !== 'undefined' && new URLSearchParams(location.search).has('fast') ? 0.08 : 1;

/**
 * Drives everything that is not the human: AI moves (with a natural 0.6–1.0 s
 * "thinking" pause) and automatic trick collection. Stale answers are dropped by `version`.
 */
export function useGameDriver(): void {
  const version = useGame((s) => s.version);
  const screen = useGame((s) => s.screen);
  const exitDialog = useGame((s) => s.exitDialog);
  const intro = useGame((s) => s.intro);
  const level = useSettings((s) => s.aiLevel);
  const collect = useSettings((s) => s.collect);
  const speed = useSettings((s) => s.speed);

  const online = useGame((s) => !!s.online);
  useOnlineSync();

  useEffect(() => {
    const { game, play } = useGame.getState();
    // Online the server plays the computer players and moves the game on.
    if (online) return;
    // Everything waits while the "leave?" dialog is open.
    if (!game || screen !== 'game' || exitDialog || intro !== 'done') return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let cancelled = false;
    const spectating = !game.active[0];
    const pace = (speed === 'fast' ? 0.5 : 1) * SPEED;
    const still = () => !cancelled && useGame.getState().version === version;

    if (game.phase === 'trickEnd') {
      if (collect === 'auto' || spectating) {
        timers.push(setTimeout(() => still() && play({ type: 'collect' }), (spectating ? 800 : AUTO_COLLECT_MS) * pace));
      }
    } else if (game.phase === 'roundEnd') {
      // The next round comes by itself after a pause; a human who just dropped out chooses first.
      const humanOut = game.teams[game.players[0].team].out;
      if (spectating) timers.push(setTimeout(() => still() && play({ type: 'nextRound' }), 2600 * pace));
      else if (!humanOut) timers.push(setTimeout(() => still() && play({ type: 'nextRound' }), ROUND_PAUSE_MS * pace));
    } else if (game.phase !== 'gameOver') {
      const actor = currentActor(game);
      if (actor !== null && !(game.players[actor].isHuman && game.active[actor])) {
        const quick = game.phase === 'combo' || game.phase === 'redeal';
        const delay = (spectating ? 350 : quick ? 250 : 600 + Math.random() * 400) * pace;
        const started = performance.now();
        void requestAiMove(level, game, actor).then((move) => {
          const wait = Math.max(0, delay - (performance.now() - started));
          timers.push(setTimeout(() => still() && play(move), wait));
        });
      }
    }
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [version, screen, exitDialog, intro, level, collect, speed, online]);
}
