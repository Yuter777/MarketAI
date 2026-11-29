import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { useRef } from 'react';
import { currentActor } from '../../engine/game';
import { useT } from '../../i18n';
import { comboKindForHuman, useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { Icon } from '../components/Icon';
import { SquareButton } from '../components/Modal';
import { SuitIcon } from '../components/SuitIcon';
import { DealOverlay, ComboBanner, GameOverLayer, PenaltyFloats, RoundEndLayer, TapToContinue } from '../game/Overlays';
import { BlindDialog, ExitDialog, HintDialog, RedealDialog } from '../game/Dialogs';
import { DeckView } from '../game/DeckView';
import { Hand } from '../game/Hand';
import { InfoPanel } from '../game/InfoPanel';
import { HUMAN, dealerSeat, isHumanTurn } from '../game/logic';
import { PenaltyNumber, SeatView, TrickPile } from '../game/SeatView';
import { TrickView } from '../game/TrickView';
import { type Pt, useTableLayout } from '../layout';
import { NOISE_BG, TABLES } from '../theme';
import { useGameDriver } from '../useGameDriver';

export function GameScreen() {
  useGameDriver();
  const t = useT();
  const g = useGame((s) => s.game);
  const intro = useGame((s) => s.intro);
  const tableId = useGame((s) => s.tableId);
  const toast = useGame((s) => s.toast);
  const tapTable = useGame((s) => s.tapTable);
  const finishDeal = useGame((s) => s.finishDeal);
  const setExitDialog = useGame((s) => s.setExitDialog);
  const sound = useSettings((s) => s.sound);
  const setSetting = useSettings((s) => s.set);
  const collect = useSettings((s) => s.collect);
  const L = useTableLayout(g?.numSeats ?? 4);
  const lastPile = useRef<Pt | null>(null);
  if (!g) return null;

  const actor = currentActor(g);
  const thinkingSeat =
    g.phase === 'combo' ? g.comboLeader : g.phase === 'redeal' ? g.roundStarter : actor !== null && actor !== HUMAN ? actor : -1;
  const dealing = intro !== 'done';
  const dealer = dealerSeat(g);
  const deckAt = L.seats[dealer]?.deck ?? L.seats[0].deck;
  if (g.trick && g.trick.winner >= 0) lastPile.current = L.seats[g.trick.winner]?.pile ?? L.humanPile;
  const combo = comboKindForHuman(g);
  const canTapTable = isHumanTurn(g) || !!combo || (g.phase === 'trickEnd' && collect === 'tap');
  const humanTeam = g.players[HUMAN].team;

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: TABLES[tableId] }}>
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: NOISE_BG }} />
      <div className="absolute inset-y-0 select-none" style={{ left: L.left, width: L.w }}>
        <LayoutGroup>
          {/* top buttons */}
          <div className="absolute z-40 flex w-full justify-between px-2.5" style={{ top: L.top + 6 }}>
            <SquareButton label={t('sound')} onClick={() => setSetting('sound', !sound)}>
              <Icon name={sound ? 'soundOn' : 'soundOff'} size={22} />
            </SquareButton>
            <SquareButton label={t('menu')} onClick={() => setExitDialog(true)}>
              <Icon name="gear" size={22} />
            </SquareButton>
          </div>

          {g.players.map((_, seat) =>
            seat === HUMAN ? null : <SeatView key={seat} g={g} L={L} seat={seat} thinking={thinkingSeat === seat && !dealing} hideCards={dealing} />,
          )}

          <DeckView g={g} at={deckAt} w={Math.round(L.oppCard * 1.15)} count={g.deck.length} showTrump={!dealing} />

          {/* the middle of the table is the "play" button */}
          <button
            type="button"
            aria-label="table"
            className="absolute z-[45] rounded-3xl"
            style={{ left: L.trick.x, top: L.trick.y, width: L.trick.w, height: L.trick.h, cursor: canTapTable ? 'pointer' : 'default' }}
            onClick={tapTable}
          />
          <TrickView g={g} L={L} winnerPile={lastPile.current} />

          <PenaltyNumber value={g.teams[humanTeam].penalty} x={L.humanPenalty.x} y={L.humanPenalty.y} size={Math.round(L.avatar * 0.6)} />
          {!g.active[HUMAN] && <div className="table-writing absolute left-1/2 -translate-x-1/2 text-[15px]" style={{ top: L.humanPenalty.y + 14 }}>{t('out')}</div>}
          <InfoPanel g={g} L={L} thinkingSeat={dealing ? -1 : thinkingSeat} />
          <Hand g={g} L={L} hidden={dealing} comboSelected={!!combo} />

          {/* bottom row: trump suit and the human's taken tricks */}
          <div
            className="absolute z-30 grid place-items-center rounded-full border-2 border-[#d9c24a] bg-white shadow-lg"
            style={{ left: L.trumpIcon.x - 21, top: L.trumpIcon.y - 21, width: 42, height: 42 }}
            title={t('rowHideTrump')}
          >
            <SuitIcon suit={g.trump} size={26} />
          </div>
          <TrickPile count={g.tricksWon[HUMAN]} x={L.humanPile.x} y={L.humanPile.y} w={Math.round(L.oppCard * 0.9)} />
        </LayoutGroup>

        <ComboBanner L={L} />
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              className="pointer-events-none absolute left-1/2 z-[95] -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-3 py-1 text-[13px] font-bold"
              style={{ top: L.trick.y + L.trick.h - 28 }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {toast.text}
            </motion.div>
          )}
        </AnimatePresence>

        <PenaltyFloats g={g} L={L} />
        {intro === 'dealing' && <DealOverlay key={`${g.round}-${g.redeals}`} g={g} L={L} deckAt={deckAt} onDone={finishDeal} />}
        {intro === 'tap' && g.phase !== 'blind' && <TapToContinue L={L} />}
        {intro === 'done' && <RoundEndLayer g={g} L={L} />}
        <GameOverLayer g={g} L={L} />
      </div>

      <BlindDialog g={g} />
      <RedealDialog g={g} />
      <HintDialog />
      <ExitDialog />
    </div>
  );
}
