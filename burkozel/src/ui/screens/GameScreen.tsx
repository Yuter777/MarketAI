import { AnimatePresence, motion } from 'framer-motion';
import { useRef } from 'react';
import { currentActor } from '../../engine/game';
import type { GameState } from '../../engine/types';
import { useT } from '../../i18n';
import { useOnline } from '../../online/store';
import { comboKindForHuman, useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { Coin } from '../components/Coin';
import { Icon } from '../components/Icon';
import { ComputerIcon } from '../components/PlayMode';
import { ModeIcon } from '../components/Segments';
import { BottomPanel, usePanelActions } from '../game/BottomPanel';
import { DeckView } from '../game/DeckView';
import { ExitDialog } from '../game/Dialogs';
import { Hand } from '../game/Hand';
import { HUMAN, isHumanTurn, trickComposition, trickIsOurs } from '../game/logic';
import { ComboBanner, DealOverlay, EndLayer, OutLayer, useGameOverShown } from '../game/Overlays';
import { Seat } from '../game/Seat';
import { PenaltyNumber, ResultBadge, StatusLabel, TrickPile } from '../game/SeatBits';
import { TrickView } from '../game/TrickView';
import { type Pt, type TableGeom, useTableLayout } from '../layout';
import { FELTS, NOISE_BG } from '../theme';
import { useGameDriver } from '../useGameDriver';

const HIDDEN = '▒';

/** Icons of this table's rules (top middle): trump change, Bura wins, redeal, and the penalty limit. */
function RuleIcons({ g }: { g: GameState }) {
  const r = g.settings;
  return (
    <div className="flex items-center gap-2 text-white/60">
      {r.trumpChange && <ModeIcon mode="trumpChange" size={20} />}
      {r.buraWinsRound && <ModeIcon mode="buraWinsRound" size={20} />}
      {r.redeal && <ModeIcon mode="redeal" size={20} />}
      <span className="rounded border border-white/50 px-1 text-[12px] font-black leading-4">{r.penaltyLimit}</span>
      {r.mode === '2x2' && <span className="rounded border border-white/50 px-1 text-[12px] font-black leading-4">2×2</span>}
    </div>
  );
}

/** Points lying on the table now (green when the trick is going to the human's side). */
function TablePoints({ g, L }: { g: GameState; L: TableGeom }) {
  const comp = trickComposition(g);
  if (comp.length === 0) return null;
  const ours = trickIsOurs(g);
  return (
    <div className="pointer-events-none absolute inset-x-0 z-[40] flex justify-center" style={{ top: L.trick.y + L.trick.h - 50 }}>
      <span className={['rounded-full bg-black/35 px-2.5 text-[14px] font-black leading-6 tabular-nums', ours ? 'text-[#a6f07f]' : 'text-[#ffb3b3]'].join(' ')}>
        {comp.map((v, i) => (
          <span key={i}>
            {i > 0 && <span className="text-white/60"> + </span>}
            {v === null ? <span className="text-white/70">{HIDDEN}</span> : v}
          </span>
        ))}
      </span>
    </div>
  );
}

export function GameScreen() {
  useGameDriver();
  const t = useT();
  const g = useGame((s) => s.game);
  const intro = useGame((s) => s.intro);
  const toast = useGame((s) => s.toast);
  const tapTable = useGame((s) => s.tapTable);
  const finishDeal = useGame((s) => s.finishDeal);
  const setExitDialog = useGame((s) => s.setExitDialog);
  const online = useGame((s) => !!s.online);
  const tableId = useGame((s) => s.tableId);
  const stake = useOnline((s) => s.myRoom?.stake ?? 0);
  const sound = useSettings((s) => s.sound);
  const setSetting = useSettings((s) => s.set);
  const collect = useSettings((s) => s.collect);
  const L = useTableLayout(g?.numSeats ?? 4);
  const lastPile = useRef<Pt | null>(null);
  const endShown = useGameOverShown(g);
  const actions = usePanelActions(g);
  if (!g) {
    if (!online) return null;
    return (
      <div className="felt fixed inset-0 grid place-items-center text-white">
        <p className="text-[17px] font-bold text-white/85">{t('loadingGame')}</p>
      </div>
    );
  }

  const actor = currentActor(g);
  const turnSeat = g.phase === 'combo' || g.phase === 'redeal' ? g.turn : actor;
  const dealing = intro !== 'done';
  if (g.trick && g.trick.winner >= 0) lastPile.current = L.seats[g.trick.winner]?.pile ?? L.humanPile;
  const combo = comboKindForHuman(g);
  // a tap on the table presses the panel's main button (play the picked cards, next round…)
  const tapMain = actions.tapAnywhere && actions.main ? actions.main.onClick : null;
  const canTapTable = !!tapMain || isHumanTurn(g) || !!combo || (g.phase === 'trickEnd' && collect === 'tap');
  const redealMine = g.phase === 'redeal' && g.turn === HUMAN && !dealing;

  return (
    <div className="felt fixed inset-0 overflow-hidden" style={{ backgroundColor: FELTS[tableId] }}>
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: NOISE_BG }} />
      {/* the white bar runs the full width of the screen; its content sits in the table column */}
      <div className="panel-white absolute inset-x-0 bottom-0 z-[49]" style={{ top: L.panelTop }} />

      <div data-table-column className="absolute inset-y-0 select-none" style={{ left: L.left, width: L.w }}>
        {/* anywhere on the felt: the same as the panel's main button */}
        <div aria-hidden className="absolute inset-0 z-[1]" style={{ cursor: tapMain ? 'pointer' : 'default' }} onClick={() => tapMain?.()} />
        {/* top bar: menu and sound on the left, the rules in the middle, the bet (online) on the right */}
        <div className="absolute inset-x-0 z-40 flex items-center justify-between px-2" style={{ top: L.barY - 20, height: 40 }}>
          <div className="flex items-center gap-1.5">
            <button type="button" className="grid h-10 w-10 place-items-center rounded-xl bg-black/20 text-white/90" aria-label={t('menu')} onClick={() => setExitDialog(true)}>
              <Icon name="menu" size={20} />
            </button>
            <button type="button" className="grid h-10 w-10 place-items-center rounded-xl bg-black/20 text-white/90" aria-label={t('sound')} onClick={() => setSetting('sound', !sound)}>
              <Icon name={sound ? 'soundOn' : 'soundOff'} size={20} />
            </button>
          </div>
          <RuleIcons g={g} />
          {online ? (
            <div className="flex items-center gap-1 text-[22px] font-medium tabular-nums text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.4)]">
              {stake > 0 ? stake.toLocaleString('ru-RU') : t('freeStake')}
              {stake > 0 && <Coin size={20} />}
            </div>
          ) : (
            <div className="flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[11px] font-black uppercase tracking-wide text-white/85">
              <ComputerIcon size={12} /> {t('badgeOffline')}
            </div>
          )}
        </div>

        {g.players.map((_, seat) =>
          seat === HUMAN ? null : (
            <Seat key={seat} g={g} L={L} seat={seat} active={!dealing && turnSeat === seat && g.phase !== 'gameOver'} hideCards={dealing} showPlace={endShown} />
          ),
        )}

        <DeckView g={g} L={L} dealing={dealing} />
        {/* the human's taken tricks, at the right edge */}
        <TrickPile count={g.tricksWon[HUMAN]} x={L.humanPile.x} y={L.humanPile.y} w={L.humanPileW} />

        {/* the middle of the table also plays the picked cards */}
        <button
          type="button"
          aria-label="table"
          className="absolute z-[45] rounded-3xl"
          style={{ left: L.trick.x, top: L.trick.y, width: L.trick.w, height: L.trick.h, cursor: canTapTable ? 'pointer' : 'default' }}
          onClick={() => (tapMain ? tapMain() : tapTable())}
        />
        <TrickView g={g} L={L} winnerPile={lastPile.current} />
        <TablePoints g={g} L={L} />

        <Hand g={g} L={L} hidden={dealing} />
        <BottomPanel g={g} L={L} />
        <PenaltyNumber g={g} seat={HUMAN} at={L.seats[HUMAN].penalty} size={L.numSize} />
        <StatusLabel seat={HUMAN} at={L.seats[HUMAN].status} />
        <ResultBadge g={g} seat={HUMAN} at={L.seats[HUMAN].badge} showPlace={endShown} />

        {redealMine && (
          <div className="pointer-events-none absolute inset-x-0 z-[60] flex justify-center px-4" style={{ top: L.panelTop - 56 }}>
            <div className="max-w-[340px] rounded-xl bg-black/70 px-3 py-2 text-center text-[14px] font-bold text-white">{t('redealQuestion')}</div>
          </div>
        )}

        <ComboBanner L={L} />
        <div className="pointer-events-none absolute inset-x-0 z-[95] flex justify-center" style={{ top: L.trick.y + 6 }}>
          <AnimatePresence>
            {toast && (
              <motion.div
                key={toast.id}
                className="max-w-[90%] rounded-full bg-black/70 px-3 py-1 text-center text-[13px] font-bold text-white"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {toast.text}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {intro === 'dealing' && <DealOverlay key={`${g.round}-${g.redeals}`} g={g} L={L} onDone={finishDeal} />}
        <OutLayer g={g} L={L} />
        <EndLayer g={g} L={L} show={endShown} />
      </div>

      <ExitDialog />
    </div>
  );
}
