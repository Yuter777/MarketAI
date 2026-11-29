import type { Mode } from '../../engine/types';
import { useT } from '../../i18n';
import { useStats } from '../../store/stats';
import { Button } from '../components/Modal';
import { ScreenFrame } from './ScreenFrame';

export function StatsScreen() {
  const t = useT();
  const s = useStats();
  const rate = s.gamesPlayed ? Math.round((s.gamesWon / s.gamesPlayed) * 100) : 0;
  const tiles: [string, string | number][] = [
    [t('gamesPlayed'), s.gamesPlayed],
    [t('gamesWon'), s.gamesWon],
    [t('winRate'), `${rate}%`],
    [t('roundsPlayed'), s.roundsPlayed],
    [t('roundsWon'), s.roundsWon],
    [t('bestStreak'), s.bestStreak],
  ];
  const modes: [Mode, string][] = [
    ['2', '2'],
    ['3', '3'],
    ['4', '4'],
    ['2x2', t('teams')],
  ];
  return (
    <ScreenFrame title={t('stats')}>
      {s.gamesPlayed === 0 && <div className="mb-3 text-white/70">{t('noStats')}</div>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-white/5 p-3">
            <div className="text-2xl font-extrabold tabular-nums">{value}</div>
            <div className="text-xs text-white/70">{label}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {modes.map(([m, label]) => {
          const ms = s.byMode[m];
          return (
            <div key={m} className="rounded-xl bg-white/5 p-3 text-sm">
              <div className="font-bold">
                {t('players')}: {label}
              </div>
              <div className="text-white/75 tabular-nums">
                {ms ? `${ms.won} / ${ms.played}` : '0 / 0'}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="danger" onClick={s.reset} disabled={s.gamesPlayed === 0 && s.roundsPlayed === 0}>
          {t('resetStats')}
        </Button>
      </div>
    </ScreenFrame>
  );
}
