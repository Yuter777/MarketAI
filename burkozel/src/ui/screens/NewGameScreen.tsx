import type { ReactNode } from 'react';
import type { AiLevel, Mode } from '../../engine/types';
import { useT, type TKey } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings, type AppSettings, type Speed } from '../../store/settings';
import { ScreenShell } from '../components/ScreenShell';

function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#e0313b" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** White pill bar with one choice ticked (like a segmented control). */
function Segments<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex overflow-hidden rounded-2xl bg-white/95 shadow-md">
      {options.map((o, i) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={[
            'flex min-h-[48px] flex-1 items-center justify-center gap-1 text-[18px] font-black',
            value === o.v ? 'bg-white text-[#1e4f8a]' : 'bg-[#e7eef7] text-[#5b7aa3]',
            i > 0 ? 'border-l border-[#c9d6e6]' : '',
          ].join(' ')}
        >
          {o.label}
          {value === o.v && <Check />}
        </button>
      ))}
    </div>
  );
}

const MODE_ICONS: Record<string, ReactNode> = {
  trumpChange: <path d="M7 7h10l-3-3M17 17H7l3 3M17 7v4M7 17v-4" />,
  buraWinsRound: <path d="M4 18h16l-2-10-4 4-2-6-2 6-4-4z" />,
  fourEnds: <path d="M4 6h7v12H4zM13 6h7v12h-7zM7 10v4M16 10v4" />,
  redeal: <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" />,
  blindPlay: <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A9.8 9.8 0 0 1 12 5c5 0 9 5 9 7a11 11 0 0 1-2.6 3.4M6.2 6.2C4 7.6 3 10 3 12c0 2 4 7 9 7a9.6 9.6 0 0 0 4.3-1" />,
  hideTrump: <path d="M6 3h12v18H6zM10 9a2 2 0 1 1 3 1.7c-.7.4-1 .8-1 1.6M12 16v.5" />,
};

type ModeKey = 'trumpChange' | 'buraWinsRound' | 'fourEnds' | 'redeal' | 'blindPlay' | 'hideTrump';
const MODES: { key: ModeKey; label: TKey }[] = [
  { key: 'trumpChange', label: 'modeTrumpChange' },
  { key: 'buraWinsRound', label: 'modeBuraWins' },
  { key: 'fourEnds', label: 'modeFourEnds' },
  { key: 'redeal', label: 'modeRedeal' },
  { key: 'blindPlay', label: 'modeBlind' },
  { key: 'hideTrump', label: 'modeHideTrump' },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <h2 className="mb-2 text-center text-[19px] font-black italic tracking-wide text-white drop-shadow">{title}</h2>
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
      <div className="mb-4 grid grid-cols-[1fr_auto] gap-3">
        <div>
          <h2 className="mb-2 text-center text-[19px] font-black italic tracking-wide drop-shadow">{t('secLevel')}</h2>
          <Segments<AiLevel>
            value={s.aiLevel}
            onChange={set('aiLevel')}
            options={(['easy', 'medium', 'hard'] as const).map((v) => ({ v, label: <span className="text-[15px]">{t(v)}</span> }))}
          />
        </div>
        <div>
          <h2 className="mb-2 text-center text-[19px] font-black italic tracking-wide drop-shadow">{t('secSpeed')}</h2>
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
        <button type="button" className="btn-gold btn-gold-big flex min-w-[220px] items-center justify-center gap-2" onClick={newGame}>
          {t('startBtn')}
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
        </button>
      </div>
    </ScreenShell>
  );
}
