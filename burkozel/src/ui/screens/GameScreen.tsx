import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { useMemo } from 'react';
import { currentActor } from '../../engine/game';
import type { TKey } from '../../i18n';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { Button } from '../components/Modal';
import { Hand } from '../components/Hand';
import { Icon } from '../components/Icon';
import { DeckPile, NamePlate, OpponentFan, OpponentSeat } from '../components/Seats';
import { SuitIcon } from '../components/SuitIcon';
import { TrickArea } from '../components/TrickArea';
import { HUMAN, displayHand, humanActions, isHumanTurn, playableCards } from '../handLogic';
import { seatName } from '../names';
import { useGameDriver } from '../useGameDriver';
import { seatPosition, useLayout, type SeatPos } from '../useLayout';
import { ExitDialog, GameOverDialog, PromptDialogs, RoundResultDialog } from './Dialogs';

export const TABLE_BG: Record<string, string> = {
  green: 'radial-gradient(ellipse at 50% 45%, #1f7a55 0%, #135c3f 45%, #0a3a28 100%)',
  blue: 'radial-gradient(ellipse at 50% 45%, #2a5f9e 0%, #1b416f 50%, #0e2443 100%)',
  burgundy: 'radial-gradient(ellipse at 50% 45%, #8e2a3a 0%, #651b28 50%, #3a0d16 100%)',
  graphite: 'radial-gradient(ellipse at 50% 45%, #4a5058 0%, #30343a 50%, #191b1f 100%)',
};

const TOP_BAR = 42;

export function GameScreen() {
  useGameDriver();
  const t = useT();
  const L = useLayout();
  const game = useGame((s) => s.game);
  const selected = useGame((s) => s.selected);
  const toasts = useGame((s) => s.toasts);
  const { toggleSelect, play, setExitDialog } = useGame.getState();
  const settings = useSettings();

  const hand = useMemo(() => (game ? displayHand(game, settings.sort) : []), [game, settings.sort]);
  if (!game) return null;

  const actor = currentActor(game);
  const humanTurn = isHumanTurn(game);
  const actions = humanActions(game, selected);
  const playable = playableCards(game, selected);
  const spectating = !game.active[HUMAN];
  // During the combo window, show the scheduled leader as "thinking" (never reveal who holds a combo).
  const thinkingSeat =
    game.phase === 'combo' ? game.comboLeader : game.phase === 'redeal' ? game.roundStarter : actor !== null && actor !== HUMAN ? actor : -1;

  // status line + card + lift for a selected card + fan arc + bottom padding
  const handArea = Math.round(L.handCard * 1.68 + 34);
  const trickTop = TOP_BAR + Math.max(L.oppCard * 1.4, 40) + 6;
  const trickHeight = Math.max(80, L.h - trickTop - handArea + 4);
  // Vertical spread of the trick groups (see TrickArea): the table cards must fit in trickHeight.
  const activeCount = game.active.filter(Boolean).length;
  const spread = activeCount === 2 ? 0.34 : 0.4;
  const tableCard = Math.max(34, Math.min(L.tableCard, Math.floor(trickHeight / (1.4 * (1 + 2 * spread)))));

  const opponents = game.players.map((_, i) => i).filter((i) => i !== HUMAN);
  const lang = settings.lang;

  const statusText = (() => {
    if (spectating) return t('youEliminated');
    if (game.phase === 'trickEnd') return settings.collect === 'tap' ? t('tapToCollect') : '';
    if (humanTurn) {
      if (game.blind[HUMAN]) return game.phase === 'lead' ? t('blindLead') : t('blindFollow', { n: actions.need });
      return game.phase === 'lead' ? t('yourTurnLead', { n: actions.need }) : t('yourTurnFollow', { n: actions.need });
    }
    if (thinkingSeat > 0) return t('thinking', { name: seatName(thinkingSeat, lang) });
    return '';
  })();

  const doLead = () => play({ type: 'lead', player: HUMAN, cards: selected });
  const doBeat = () => play({ type: 'beat', player: HUMAN, cards: selected });
  const doDiscard = () => play({ type: 'discard', player: HUMAN, cards: selected });
  const doBlind = () => play({ type: 'blindPlay', player: HUMAN, cards: selected });

  const seatStyle = (pos: SeatPos): React.CSSProperties => {
    switch (pos) {
      case 'top':
        return { top: TOP_BAR + 4, left: '50%', transform: 'translateX(-50%)' };
      case 'topLeft':
        return { top: TOP_BAR + 4, left: '27%', transform: 'translateX(-50%)' };
      case 'topRight':
        return { top: TOP_BAR + 4, left: '73%', transform: 'translateX(-50%)' };
      case 'left':
        return { top: trickTop + trickHeight * 0.38, left: 'max(10px, env(safe-area-inset-left))', transform: 'translateY(-50%)' };
      case 'right':
        return { top: trickTop + trickHeight * 0.38, right: 'max(10px, env(safe-area-inset-right))', transform: 'translateY(-50%)' };
      default:
        return {};
    }
  };

  return (
    <div className="fixed inset-0 select-none overflow-hidden text-white" style={{ background: TABLE_BG[settings.tableColor] }}>
      <div className="felt-texture pointer-events-none absolute inset-0" />

      {/* Top bar */}
      <div className="safe-x absolute inset-x-0 top-0 z-30 flex items-center gap-2 px-2" style={{ height: TOP_BAR }}>
        <button type="button" className="grid h-9 w-9 place-items-center rounded-full bg-black/30 hover:bg-black/45" onClick={() => setExitDialog(true)} aria-label={t('menu')}>
          <Icon name="menu" />
        </button>
        <div className="rounded-full bg-black/30 px-3 py-1 text-sm font-semibold">{t('round', { n: game.round })}</div>
        <div className="flex items-center gap-1 rounded-full bg-black/30 px-3 py-1 text-sm">
          <span className="text-white/80">{t('trump')}</span>
          <span className="grid h-6 w-6 place-items-center rounded-full bg-white">
            <SuitIcon suit={game.trump} size={16} />
          </span>
        </div>
        {game.multiplier > 1 && <div className="rounded-full bg-amber-400 px-2 py-0.5 text-sm font-bold text-black">×{game.multiplier}</div>}
        <div className="flex-1" />
        <button
          type="button"
          className="grid h-9 w-9 place-items-center rounded-full bg-black/30 hover:bg-black/45"
          onClick={() => settings.set('sound', !settings.sound)}
          aria-label={t('sound')}
        >
          <Icon name={settings.sound ? 'soundOn' : 'soundOff'} />
        </button>
      </div>

      <LayoutGroup>
        {/* Opponents */}
        {opponents.map((seat) => {
          const pos = seatPosition(seat, game.numSeats);
          const side = pos === 'left' || pos === 'right';
          return (
            <div key={seat} className="absolute z-20" style={seatStyle(pos)}>
              {side ? (
                <OpponentSeat state={game} seat={seat} cardWidth={L.oppCard} thinking={thinkingSeat === seat} />
              ) : (
                <div className="flex items-center gap-2">
                  <OpponentFan count={game.hands[seat].length} width={L.oppCard} />
                  <NamePlate state={game} seat={seat} thinking={thinkingSeat === seat} />
                </div>
              )}
            </div>
          );
        })}

        {/* Deck + trump */}
        <div className="safe-left absolute z-10" style={{ top: TOP_BAR + 6, left: 12 }}>
          {game.numSeats === 4 || game.numSeats === 3 ? (
            <div style={{ marginTop: game.numSeats === 4 ? 0 : L.oppCard * 1.4 + 6 }}>
              <DeckPile state={game} cardWidth={Math.round(tableCard * 0.78)} />
            </div>
          ) : (
            <DeckPile state={game} cardWidth={Math.round(tableCard * 0.78)} />
          )}
        </div>

        {/* Trick */}
        <div className="absolute inset-x-0 z-10" style={{ top: trickTop, height: trickHeight }}>
          <TrickArea state={game} cardWidth={tableCard} width={L.w} height={trickHeight} spread={spread} />
        </div>

        {/* Bottom: human */}
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 px-2 pb-2" style={{ height: handArea }}>
          <div className="safe-left flex w-[150px] shrink-0 flex-col items-start gap-1 pb-2">
            <NamePlate state={game} seat={HUMAN} thinking={false} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-center">
            <div className="mb-0.5 h-5 truncate text-center text-[13px] font-medium text-amber-100 drop-shadow">{statusText}</div>
            <Hand
              cards={hand}
              selected={selected}
              playable={playable}
              highlight={settings.highlight}
              interactive={humanTurn}
              blind={game.blind[HUMAN]}
              cardWidth={L.handCard}
              maxWidth={Math.max(L.handCard * 2, L.w - 340)}
              onToggle={toggleSelect}
            />
          </div>
          <div className="safe-right flex w-[150px] shrink-0 flex-col items-stretch justify-end gap-1.5 pb-2">
            {actions.comboOffer ? (
              <>
                <div className="rounded-lg bg-black/40 px-2 py-1 text-center text-xs text-amber-200">
                  {t('comboOffer', { combo: t(`combo_${actions.comboOffer}` as TKey) })}
                </div>
                <Button onClick={() => play({ type: 'combo', player: HUMAN, declare: true })}>{t('actionCombo')}</Button>
                <Button variant="secondary" onClick={() => play({ type: 'combo', player: HUMAN, declare: false })}>
                  {t('actionPass')}
                </Button>
              </>
            ) : game.blind[HUMAN] && humanTurn ? (
              <Button onClick={doBlind} disabled={!actions.canBlindPlay}>
                {t('actionPlay')}
              </Button>
            ) : game.phase === 'lead' && humanTurn ? (
              <Button onClick={doLead} disabled={!actions.canLead}>
                {t('actionLead')}
              </Button>
            ) : game.phase === 'follow' && humanTurn ? (
              <>
                <Button onClick={doBeat} disabled={!actions.canBeat}>
                  {t('actionBeat')}
                </Button>
                <Button variant="secondary" onClick={doDiscard} disabled={!actions.canDiscard}>
                  {t('actionDiscard')}
                </Button>
              </>
            ) : null}
          </div>
        </div>
      </LayoutGroup>

      {/* Tap to collect */}
      {game.phase === 'trickEnd' && settings.collect === 'tap' && !spectating && (
        <button type="button" className="absolute inset-0 z-40 cursor-pointer" aria-label={t('tapToCollect')} onClick={() => play({ type: 'collect' })} />
      )}

      {/* Toasts */}
      <div className="pointer-events-none absolute left-1/2 top-1 z-50 grid -translate-x-1/2 place-items-center [&>*]:[grid-area:1/1]">
        <AnimatePresence>
          {toasts.map((x) => (
            <motion.div
              key={x.id}
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              className={[
                'whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-semibold shadow-lg',
                x.tone === 'combo' ? 'bg-amber-400 text-black' : x.tone === 'good' ? 'bg-emerald-500/90' : x.tone === 'bad' ? 'bg-rose-500/90' : 'bg-black/65',
              ].join(' ')}
            >
              {x.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <PromptDialogs />
      <RoundResultDialog />
      <GameOverDialog />
      <ExitDialog />
    </div>
  );
}
