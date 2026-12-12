import type { ReactNode } from 'react';
import type { AiLevel, Mode } from '../../engine/types';
import { useT, type TKey } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { PENALTY_LIMITS, useSettings, type AppSettings, type PenaltyLimit, type Speed } from '../../store/settings';
import { Check, MODE_ICONS, Segments } from '../components/Segments';
import { ScreenShell } from '../components/ScreenShell';

type ModeKey = 'trumpChange' | 'buraWinsRound' | 'redeal';
const MODES: { key: ModeKey; label: TKey }[] = [
  { key: 'trumpChange', label: 'modeTrumpChange' },
  { key: 'buraWinsRound', label: 'modeBuraWins' },
  { key: 'redeal', label: 'modeRedeal' },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <h2 className="font-display mb-2 text-center text-[24px] leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]">{title}</h2>
      {children}
    </section>
  );
}

/** "Create game": players, opponents, speed and game-mode tiles, then Start. */
export function NewGameScreen() {
  const t = useT();
  const s = useSettings();
  const newGame = useGame((g) => g.newGame);
  const set = <K extends keyof AppSettings>(k: K) => (v: AppSettings[K]) => s.set(k, v);

  return (
    <ScreenShell title={t('newGameTitle')}>
      <Section title={t('secPlayers')}>
        <Segments<Mode>
          value={s.mode}
          onChange={set('mode')}
          options={[
            { v: '2', label: '2' },
            { v: '3', label: '3' },
            { v: '4', label: '4' },
            { v: '2x2', label: '2×2' },
          ]}
        />
      </Section>
      <Section title={t('secLimit')}>
        <Segments<PenaltyLimit>
          value={s.penaltyLimit}
          onChange={set('penaltyLimit')}
          options={PENALTY_LIMITS.map((v) => ({ v, label: String(v) }))}
        />
      </Section>
      <div className="mb-4 grid grid-cols-[1fr_auto] gap-3">
        <div>
          <h2 className="font-display mb-2 text-center text-[24px] leading-none text-white">{t('secLevel')}</h2>
          <Segments<AiLevel>
            value={s.aiLevel}
            onChange={set('aiLevel')}
            options={(['easy', 'medium', 'hard'] as const).map((v) => ({ v, label: <span className="text-[15px]">{t(v)}</span> }))}
          />
        </div>
        <div>
          <h2 className="font-display mb-2 text-center text-[24px] leading-none text-white">{t('secSpeed')}</h2>
          <Segments<Speed>
            value={s.speed}
            onChange={set('speed')}
            options={[
              { v: 'normal', label: <span aria-label={t('speedNormal')}>▶</span> },
              { v: 'fast', label: <span aria-label={t('speedFast')}>▶▶</span> },
            ]}
          />
        </div>
      </div>
      <Section title={t('secModes')}>
        <div className="grid grid-cols-3 gap-2.5">
          {MODES.map((m) => {
            const on = s[m.key];
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => s.set(m.key, !on)}
                aria-pressed={on}
                className={[
                  'relative flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl px-1 shadow-md transition-colors',
                  on ? 'bg-white text-[#1e4f8a]' : 'bg-white/70 text-[#5b7aa3]',
                ].join(' ')}
              >
                <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {MODE_ICONS[m.key]}
                </svg>
                <span className="text-center text-[12.5px] font-extrabold leading-tight">{t(m.label)}</span>
                {on && (
                  <span className="absolute right-1.5 top-1.5">
                    <Check />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Section>
      <div className="flex justify-center pb-2 pt-1">
        <button type="button" data-testid="start-game" className="btn-gold btn-gold-big flex min-w-[220px] items-center justify-center gap-2" onClick={newGame}>
          {t('startBtn')}
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
        </button>
      </div>
    </ScreenShell>
  );
}
