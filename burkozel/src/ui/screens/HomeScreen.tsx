import { motion } from 'framer-motion';
import { useState } from 'react';
import { makeCard } from '../../engine/deck';
import type { AiLevel, ComboMode, Mode } from '../../engine/types';
import { LANGS, useT, type TKey } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings, type AppSettings, type CardBackStyle, type CollectMode, type IndexStyle, type SortMode, type TableChoice } from '../../store/settings';
import { useStats } from '../../store/stats';
import { CardBack, CardFace, INDEX_LABELS } from '../components/Card';
import { GoldButton, Modal, SquareButton } from '../components/Modal';
import { NOISE_BG, TABLES } from '../theme';

interface RowDef<K extends keyof AppSettings> {
  key: K;
  label: TKey;
  options: AppSettings[K][];
  show: (v: AppSettings[K]) => React.ReactNode;
  disabled?: (s: AppSettings) => boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRow = RowDef<any>;

function Selector({ row }: { row: AnyRow }) {
  const s = useSettings();
  const t = useT();
  const value = s[row.key as keyof AppSettings];
  const disabled = row.disabled?.(s) ?? false;
  const idx = Math.max(0, row.options.indexOf(value));
  const step = (d: number) => {
    if (disabled) return;
    const n = row.options.length;
    s.set(row.key as keyof AppSettings, row.options[(idx + d + n) % n] as never);
  };
  return (
    <div className={['flex items-center justify-between gap-2 py-[5px]', disabled ? 'opacity-35' : ''].join(' ')}>
      <div className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-[#f5e04a]">{t(row.label)}</div>
      <div className="flex items-center gap-1.5">
        <button type="button" className="btn-arrow" aria-label="◀" onClick={() => step(-1)} disabled={disabled}>
          ◀
        </button>
        <div className="value-field">{row.show(value)}</div>
        <button type="button" className="btn-arrow" aria-label="▶" onClick={() => step(1)} disabled={disabled}>
          ▶
        </button>
      </div>
    </div>
  );
}

function useRows(): { view: AnyRow[]; rules: AnyRow[] } {
  const t = useT();
  const yesNo = (v: boolean) => (v ? t('yes') : t('no'));
  const combosOff = (s: AppSettings) => s.combos === 'off';
  const view: AnyRow[] = [
    {
      key: 'table',
      label: 'rowTable',
      options: ['random', 1, 2, 3, 4] as TableChoice[],
      show: (v: TableChoice) =>
        v === 'random' ? (
          t('random')
        ) : (
          <span className="flex items-center gap-2">
            <span className="inline-block h-4 w-6 rounded ring-1 ring-white/40" style={{ background: TABLES[v] }} />#{v}
          </span>
        ),
    },
    { key: 'indexStyle', label: 'rowCards', options: ['cyr', 'lat', 'intl'] as IndexStyle[], show: (v: IndexStyle) => INDEX_LABELS[v].slice(4, 7).concat(INDEX_LABELS[v][8]).join(' ') },
    {
      key: 'cardBack',
      label: 'rowBack',
      options: ['blue', 'red', 'green', 'violet'] as CardBackStyle[],
      show: (v: CardBackStyle) => (
        <span className="flex items-center gap-2">
          <CardBack width={16} style={v} />
          {t(({ blue: 'backBlue', red: 'backRed', green: 'backGreen', violet: 'backViolet' } as const)[v])}
        </span>
      ),
    },
    { key: 'sort', label: 'rowSort', options: ['left', 'right', 'none'] as SortMode[], show: (v: SortMode) => t(v === 'left' ? 'sortLeft' : v === 'right' ? 'sortRight' : 'no') },
    { key: 'highlight', label: 'rowHighlight', options: [true, false], show: yesNo },
    { key: 'collect', label: 'rowCollect', options: ['tap', 'auto'] as CollectMode[], show: (v: CollectMode) => t(v === 'tap' ? 'collectTap' : 'collectAuto') },
    { key: 'mode', label: 'rowPlayers', options: ['2', '3', '4', '2x2'] as Mode[], show: (v: Mode) => (v === '2x2' ? '2 × 2' : v) },
    { key: 'aiLevel', label: 'rowLevel', options: ['easy', 'medium', 'hard'] as AiLevel[], show: (v: AiLevel) => t(v) },
  ];
  const rules: AnyRow[] = [
    { key: 'hideTrump', label: 'rowHideTrump', options: [false, true], show: yesNo },
    { key: 'blindPlay', label: 'rowBlind', options: [false, true], show: yesNo },
    {
      key: 'combos',
      label: 'rowCombos',
      options: ['off', 'first', 'always'] as ComboMode[],
      show: (v: ComboMode) => t(v === 'off' ? 'combosOff' : v === 'first' ? 'combosFirst' : 'combosAlways'),
    },
    { key: 'fourEnds', label: 'rowFourEnds', options: [false, true], show: yesNo, disabled: combosOff },
    { key: 'buraWinsRound', label: 'rowSpecial', options: [false, true], show: (v: boolean) => (v ? t('specialRound') : t('no')), disabled: combosOff },
    { key: 'redeal', label: 'rowRedeal', options: [false, true], show: yesNo },
  ];
  return { view, rules };
}

/** Decorative cards lying on the table behind the panel. */
function TableDecor() {
  const w = Math.min(84, window.innerWidth * 0.17);
  const kings = [makeCard(0, 6), makeCard(3, 6), makeCard(1, 6), makeCard(2, 6)];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute" style={{ left: w * 0.25, top: w * 0.35 }}>
        {kings.map((c, i) => (
          <div key={c} className="absolute drop-shadow-lg" style={{ left: 0, top: 0, transformOrigin: '50% 115%', transform: `rotate(${-24 + i * 14}deg)` }}>
            <CardFace card={c} width={w} />
          </div>
        ))}
        <div className="absolute drop-shadow-lg" style={{ left: -w * 0.1, top: w * 1.75, transform: 'rotate(-8deg)' }}>
          <CardBack width={w} />
        </div>
      </div>
      <div className="absolute" style={{ right: w * 0.2, bottom: w * 0.3 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="absolute drop-shadow-md" style={{ right: i * 2, bottom: i * 2, transform: `rotate(${-8 + i * 5}deg)` }}>
            <CardBack width={w} />
          </div>
        ))}
      </div>
    </div>
  );
}

function AboutDialog() {
  const t = useT();
  const open = useGame((s) => s.aboutOpen);
  const setAbout = useGame((s) => s.setAbout);
  const st = useStats();
  return (
    <Modal open={open}>
      <div className="mb-1 text-xl font-black text-[#f5e04a]">{t('appName')}</div>
      <div className="mb-2 text-xs text-white/60">
        {t('version')} 1.0.0
      </div>
      <p className="mb-3 text-[15px] leading-snug text-white/90">{t('aboutText')}</p>
      <div className="mb-1 font-extrabold text-[#f5e04a]">{t('stats')}</div>
      <div className="mb-3 grid grid-cols-2 gap-2 text-sm">
        {(
          [
            ['gamesPlayed', st.gamesPlayed],
            ['gamesWon', st.gamesWon],
            ['roundsWon', `${st.roundsWon}/${st.roundsPlayed}`],
            ['bestStreak', st.bestStreak],
          ] as [TKey, string | number][]
        ).map(([k, v]) => (
          <div key={k} className="rounded-lg bg-black/25 px-3 py-2">
            <div className="text-lg font-black">{v}</div>
            <div className="text-white/65">{t(k)}</div>
          </div>
        ))}
      </div>
      <div className="flex justify-between gap-2">
        <button type="button" className="text-sm text-white/60 underline" onClick={st.reset}>
          {t('resetStats')}
        </button>
        <GoldButton onClick={() => setAbout(false)}>{t('close')}</GoldButton>
      </div>
    </Modal>
  );
}

/** The home screen is the settings panel itself, lying on the table. */
export function HomeScreen() {
  const t = useT();
  const { view, rules } = useRows();
  const [tab, setTab] = useState<'view' | 'rules'>('view');
  const s = useSettings();
  const { newGame, resume, hasSave, setScreen, setAbout } = useGame.getState();
  const [canResume] = useState(hasSave);
  const table = s.table === 'random' ? 1 : s.table;

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: TABLES[table] }}>
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: NOISE_BG }} />
      <TableDecor />
      <div className="pt-safe pb-safe relative flex h-full items-center justify-center overflow-y-auto px-[4%]">
        <motion.div
          className="panel w-full max-w-[520px] px-4 pb-4 pt-2"
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        >
          <div className="mb-2 flex">
            {(['view', 'rules'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={['relative min-h-[46px] flex-1 text-[17px] font-black', tab === k ? 'text-white' : 'text-white/45'].join(' ')}
              >
                {tab === k && <span className="absolute inset-x-6 top-0 h-[3px] rounded-full bg-[#4aa3ff]" />}
                {k === 'view' ? t('tabView') : t('tabRules')}
              </button>
            ))}
          </div>
          <div className="min-h-[352px]">
            {(tab === 'view' ? view : rules).map((row) => (
              <Selector key={String(row.key)} row={row} />
            ))}
          </div>
          <div className="mt-3 flex items-end justify-between gap-3">
            <div className="flex flex-col gap-2">
              <button type="button" className="btn-lang" onClick={() => s.set('lang', LANGS[(LANGS.indexOf(s.lang) + 1) % LANGS.length])}>
                {t('langShort')}
              </button>
              <div className="flex gap-2">
                <SquareButton label={t('about')} onClick={() => setAbout(true)}>
                  i
                </SquareButton>
                <SquareButton label={t('tabRules')} onClick={() => setScreen('rules')}>
                  ?
                </SquareButton>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              {canResume && (
                <button type="button" className="text-sm font-bold text-white/70 underline" onClick={newGame}>
                  {t('newGame')}
                </button>
              )}
              <GoldButton big onClick={canResume ? resume : newGame}>
                {canResume ? t('continue') : t('play')}
              </GoldButton>
            </div>
          </div>
        </motion.div>
      </div>
      <AboutDialog />
    </div>
  );
}
