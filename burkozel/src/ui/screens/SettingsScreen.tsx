import type { ReactNode } from 'react';
import { LANGS, useT, type Lang } from '../../i18n';
import { useSettings, type AppSettings, type CardBackStyle, type CollectMode, type TableChoice } from '../../store/settings';
import { CardBack } from '../components/Card';
import { ScreenShell } from '../components/ScreenShell';
import { TABLES } from '../theme';

const LANG_NAMES: Record<Lang, string> = { uz: "O'zbek", ru: 'Русский', en: 'English' };

function Row<T>({ label, value, options, show, onChange }: { label: string; value: T; options: T[]; show: (v: T) => ReactNode; onChange: (v: T) => void }) {
  const i = Math.max(0, options.indexOf(value));
  const step = (d: number) => onChange(options[(i + d + options.length) % options.length]);
  return (
    <div className="flex items-center justify-between gap-2 border-b border-white/10 py-2.5 last:border-0">
      <div className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-[#f5e04a]">{label}</div>
      <div className="flex items-center gap-1.5">
        <button type="button" className="btn-arrow" aria-label="◀" onClick={() => step(-1)}>
          ◀
        </button>
        <div className="value-field">{show(value)}</div>
        <button type="button" className="btn-arrow" aria-label="▶" onClick={() => step(1)}>
          ▶
        </button>
      </div>
    </div>
  );
}

/** Look & feel only: language, table, card back, collecting tricks, sound. */
export function SettingsScreen() {
  const t = useT();
  const s = useSettings();
  const set = <K extends keyof AppSettings>(k: K) => (v: AppSettings[K]) => s.set(k, v);
  return (
    <ScreenShell title={t('settingsTitle')}>
      <div className="rounded-3xl bg-black/30 px-4 py-2 shadow-xl ring-1 ring-white/10">
        <Row<Lang> label={t('language')} value={s.lang} options={LANGS} show={(v) => LANG_NAMES[v]} onChange={set('lang')} />
        <Row<TableChoice>
          label={t('rowTable')}
          value={s.table}
          options={['random', 1, 2, 3, 4]}
          show={(v) =>
            v === 'random' ? (
              t('random')
            ) : (
              <span className="flex items-center gap-2">
                <span className="inline-block h-4 w-6 rounded ring-1 ring-white/40" style={{ background: TABLES[v] }} />#{v}
              </span>
            )
          }
          onChange={set('table')}
        />
        <Row<CardBackStyle>
          label={t('rowBack')}
          value={s.cardBack}
          options={['blue', 'red']}
          show={(v) => (
            <span className="flex items-center gap-2">
              <CardBack width={16} style={v} />
              {t(v === 'blue' ? 'backBlue' : 'backRed')}
            </span>
          )}
          onChange={set('cardBack')}
        />
        <Row<CollectMode> label={t('rowCollect')} value={s.collect} options={['auto', 'tap']} show={(v) => t(v === 'tap' ? 'collectTap' : 'collectAuto')} onChange={set('collect')} />
        <Row<boolean> label={t('sound')} value={s.sound} options={[true, false]} show={(v) => (v ? t('yes') : t('no'))} onChange={set('sound')} />
      </div>
    </ScreenShell>
  );
}
