import { useState, type ReactNode } from 'react';
import type { AiLevel, ComboMode, Mode } from '../../engine/types';
import { useT, type Lang, type TKey } from '../../i18n';
import { useSettings, type AppSettings, type CardBackStyle, type CollectMode, type SortMode, type TableColor } from '../../store/settings';
import { CardBack } from '../components/Card';
import { TABLE_BG } from './GameScreen';
import { ScreenFrame } from './ScreenFrame';

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 py-2.5">
      <div className="min-w-[10rem] flex-1">
        <div className="font-semibold">{label}</div>
        {hint && <div className="text-xs text-white/60">{hint}</div>}
      </div>
      <div className="flex flex-wrap justify-end gap-1">{children}</div>
    </div>
  );
}

function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl bg-black/30 p-1">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={['min-h-[34px] rounded-lg px-3 text-sm font-semibold', value === o.v ? 'bg-amber-400 text-black' : 'text-white/85 hover:bg-white/10'].join(' ')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      onClick={() => onChange(!value)}
      className={['relative h-8 w-14 rounded-full transition-colors', value ? 'bg-amber-400' : 'bg-white/20'].join(' ')}
    >
      <span className={['absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all', value ? 'left-7' : 'left-1'].join(' ')} />
    </button>
  );
}

export function SettingsScreen() {
  const t = useT();
  const s = useSettings();
  const [tab, setTab] = useState<'view' | 'rules'>('view');
  const set = <K extends keyof AppSettings>(k: K) => (v: AppSettings[K]) => s.set(k, v);

  return (
    <ScreenFrame title={t('settings')}>
      <div className="mb-3 flex gap-1 rounded-xl bg-black/30 p-1">
        {(['view', 'rules'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={['min-h-[38px] flex-1 rounded-lg text-sm font-bold', tab === k ? 'bg-white text-black' : 'text-white/80'].join(' ')}
          >
            {k === 'view' ? t('appearance') : t('gameRules')}
          </button>
        ))}
      </div>

      {tab === 'view' ? (
        <div>
          <Row label={t('language')}>
            <Seg<Lang> value={s.lang} onChange={set('lang')} options={[{ v: 'uz', label: "O'zbek" }, { v: 'ru', label: 'Русский' }, { v: 'en', label: 'English' }]} />
          </Row>
          <Row label={t('players')}>
            <Seg<Mode>
              value={s.mode}
              onChange={set('mode')}
              options={[
                { v: '2', label: '2' },
                { v: '3', label: '3' },
                { v: '4', label: '4' },
                { v: '2x2', label: t('teams') },
              ]}
            />
          </Row>
          <Row label={t('aiLevel')}>
            <Seg<AiLevel> value={s.aiLevel} onChange={set('aiLevel')} options={(['easy', 'medium', 'hard'] as const).map((v) => ({ v, label: t(v) }))} />
          </Row>
          <Row label={t('tableColor')}>
            {(['green', 'blue', 'burgundy', 'graphite'] as TableColor[]).map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                onClick={() => s.set('tableColor', c)}
                className={['h-9 w-12 rounded-lg ring-2', s.tableColor === c ? 'ring-amber-400' : 'ring-white/20'].join(' ')}
                style={{ background: TABLE_BG[c] }}
              />
            ))}
          </Row>
          <Row label={t('cardBack')}>
            {(['star', 'lattice', 'diamond', 'dots'] as CardBackStyle[]).map((b) => (
              <button
                key={b}
                type="button"
                aria-label={b}
                onClick={() => s.set('cardBack', b)}
                className={['rounded-lg p-0.5 ring-2', s.cardBack === b ? 'ring-amber-400' : 'ring-transparent'].join(' ')}
              >
                <CardBack width={34} style={b} />
              </button>
            ))}
          </Row>
          <Row label={t('sortHand')}>
            <Seg<SortMode> value={s.sort} onChange={set('sort')} options={[{ v: 'left', label: t('sortLeft') }, { v: 'right', label: t('sortRight') }, { v: 'none', label: t('sortNone') }]} />
          </Row>
          <Row label={t('collectMode')}>
            <Seg<CollectMode> value={s.collect} onChange={set('collect')} options={[{ v: 'tap', label: t('collectTap') }, { v: 'auto', label: t('collectAuto') }]} />
          </Row>
          <Row label={t('highlight')}>
            <Toggle value={s.highlight} onChange={set('highlight')} label={t('highlight')} />
          </Row>
          <Row label={t('showPoints')}>
            <Toggle value={s.showPoints} onChange={set('showPoints')} label={t('showPoints')} />
          </Row>
          <Row label={t('sound')}>
            <Toggle value={s.sound} onChange={set('sound')} label={t('sound')} />
          </Row>
        </div>
      ) : (
        <div>
          <div className="mb-2 rounded-lg bg-amber-400/15 px-3 py-2 text-sm text-amber-100">{t('rulesApplyNext')}</div>
          <Row label={t('combos')}>
            <Seg<ComboMode>
              value={s.combos}
              onChange={set('combos')}
              options={[{ v: 'off', label: t('combosOff') }, { v: 'first', label: t('combosFirst') }, { v: 'always', label: t('combosAlways') }]}
            />
          </Row>
          {(
            [
              ['fourEnds', 'fourEnds', 'fourEndsHint'],
              ['buraWinsRound', 'buraWins', 'buraWinsHint'],
              ['hideTrump', 'hideTrump', 'hideTrumpHint'],
              ['blindPlay', 'blindPlay', 'blindPlayHint'],
              ['redeal', 'redeal', 'redealHint'],
            ] as [keyof AppSettings, TKey, TKey][]
          ).map(([k, label, hint]) => (
            <Row key={k} label={t(label)} hint={t(hint)}>
              <Toggle value={s[k] as boolean} onChange={(v) => s.set(k, v as never)} label={t(label)} />
            </Row>
          ))}
          <div className="pt-2 text-sm text-white/60">{t('penaltyLimit', { n: 12 })}</div>
        </div>
      )}
    </ScreenFrame>
  );
}
