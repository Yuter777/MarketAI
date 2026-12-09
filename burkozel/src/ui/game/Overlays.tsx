import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { seatsFrom } from '../../engine/game';
import type { GameState } from '../../engine/types';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { CardBack, CardFace } from '../components/Card';
import { SuitIcon } from '../components/SuitIcon';
import type { Pt, TableGeom } from '../layout';
import { teamName } from '../names';
import { SPEED } from '../useGameDriver';
import { HUMAN } from './logic';

/** Cards fly from the deck to every player (80 ms apart), then the trump card turns over. */
export function DealOverlay({ g, L, onDone }: { g: GameState; L: TableGeom; onDone: () => void }) {
  const deckAt: Pt = { x: L.deck.x, y: L.deck.y };
  const order = useMemo(() => seatsFrom(g, g.roundStarter), [g]);
  const w = L.deck.w;
  const flights = useMemo(() => {
    const out: { seat: number; i: number }[] = [];
    for (let r = 0; r < 4; r++) for (const s of order) out.push({ seat: s, i: out.length });
    return out;
  }, [order]);
  const step = 0.08 * SPEED;
  const fly = 0.25 * SPEED;
  const flipAt = flights.length * step + fly;
  const done = useRef(false);
  useEffect(() => {
    const t = setTimeout(() => {
      if (!done.current) {
        done.current = true;
        onDone();
      }
    }, (flipAt + 0.55 * SPEED) * 1000);
    return () => clearTimeout(t);
  }, [flipAt, onDone]);
  const target = (seat: number): Pt => {
    if (seat === HUMAN) return { x: L.w / 2, y: L.handTop + L.handCard * 0.5 };
    return L.seats[seat]?.fan ?? { x: L.w / 2, y: 0 };
  };
  return (
    <div className="pointer-events-none absolute inset-0 z-[70]">
      {flights.map(({ seat, i }) => {
        const to = target(seat);
        // A plain CSS animation: the GPU flies these cards even while the page is busy.
        const style = {
          left: deckAt.x - w / 2,
          top: deckAt.y - w * 0.7,
          '--dx': `${to.x - deckAt.x}px`,
          '--dy': `${to.y - deckAt.y}px`,
          animation: `deal-fly ${fly}s ease-out ${i * step}s both`,
        } as React.CSSProperties;
        return (
          <div key={i} className="absolute" style={style}>
            <CardBack width={w} />
          </div>
        );
      })}
      {/* trump card turning over */}
      <motion.div
        className="absolute"
        style={{ left: deckAt.x - w / 2, top: deckAt.y - w * 0.7, perspective: 600 }}
        initial={{ opacity: 0, x: 0 }}
        animate={{ opacity: 1, x: w * 0.5 }}
        transition={{ delay: flipAt - 0.05, x: { delay: flipAt, duration: 0.4 * SPEED } }}
      >
        <motion.div
          style={{ transformStyle: 'preserve-3d', position: 'relative', width: w, height: w * 1.4 }}
          initial={{ rotateY: 0, rotate: 0 }}
          animate={{ rotateY: 180, rotate: 90 }}
          transition={{ delay: flipAt, duration: 0.4 * SPEED }}
        >
          <div style={{ backfaceVisibility: 'hidden', position: 'absolute', inset: 0 }}>
            <CardBack width={w} />
          </div>
          <div style={{ backfaceVisibility: 'hidden', position: 'absolute', inset: 0, transform: 'rotateY(180deg)' }}>
            <CardFace card={g.trumpCard} width={w} />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

/** The last round's scores stay on the table this long before the end of the game is shown. */
export const GAME_OVER_DELAY_MS = 2600;

/** True a moment after the game ended (first the last round's scores, then the places). */
export function useGameOverShown(g: GameState | null): boolean {
  const [show, setShow] = useState(false);
  const over = g?.phase === 'gameOver';
  const byRound = !!g?.roundResult;
  useEffect(() => {
    if (!over) {
      setShow(false);
      return;
    }
    const tm = setTimeout(() => setShow(true), (byRound ? GAME_OVER_DELAY_MS : 900) * SPEED);
    return () => clearTimeout(tm);
  }, [over, byRound]);
  return show;
}

const CONFETTI_COLORS = ['#f5e04a', '#7ed957', '#ff6b6b', '#5ec8ff', '#ffffff', '#ff9f43'];

function Confetti({ w, h }: { w: number; h: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        x: Math.random() * w,
        delay: Math.random() * 1.5,
        dur: 2.2 + Math.random() * 1.8,
        rot: Math.random() * 720 - 360,
        size: 6 + Math.random() * 6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      })),
    [w],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-sm"
          style={{ left: b.x, top: -20, width: b.size, height: b.size * 0.5, background: b.color }}
          initial={{ y: 0, rotate: 0 }}
          animate={{ y: h + 40, rotate: b.rot }}
          transition={{ delay: b.delay, duration: b.dur, repeat: Infinity, ease: 'linear' }}
        />
      ))}
    </div>
  );
}

/** A white card in the middle of the table with a title, a line and buttons. */
function CenterCard({ L, children }: { L: TableGeom; children: React.ReactNode }) {
  return (
    <motion.div
      className="absolute inset-x-0 z-[150] flex justify-center px-4"
      style={{ top: L.trick.y + L.trick.h * 0.18 }}
      initial={{ opacity: 0, scale: 0.85, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
    >
      <div className="w-full max-w-[340px] rounded-2xl bg-white/95 px-4 py-4 text-center text-[#2b3440] shadow-2xl">{children}</div>
    </motion.div>
  );
}

/** End of the game: who won (each player's place shows beside them), then play again / menu / lobby. */
export function EndLayer({ g, L, show }: { g: GameState; L: TableGeom; show: boolean }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const newGame = useGame((s) => s.newGame);
  const setScreen = useGame((s) => s.setScreen);
  const online = useGame((s) => !!s.online);
  const leaveOnline = useGame((s) => s.leaveOnline);
  if (g.phase !== 'gameOver' || !show) return null;
  const won = g.winnerTeam === g.players[HUMAN].team;
  const forfeited = g.teams[g.players[HUMAN].team].forfeit;
  return (
    <>
      {won && <Confetti w={L.w} h={L.h} />}
      <CenterCard L={L}>
        <div className="font-display text-[34px] leading-tight text-[#d9283b]">{won ? t('youWon') : t('youLost')}</div>
        <div className="mt-1 text-[15px] font-bold text-[#5d6673]">
          {forfeited ? t('forfeitTitle') : g.winnerTeam >= 0 ? t('winnerIs', { name: teamName(g, g.winnerTeam, lang) }) : null}
        </div>
        <div className="mt-3 flex justify-center gap-2">
          {online ? (
            <button type="button" className="btn-action" onClick={leaveOnline}>
              {t('backToLobby')}
            </button>
          ) : (
            <>
              <button type="button" data-testid="play-again" className="btn-action" onClick={newGame}>
                {t('playAgain')}
              </button>
              <button type="button" className="btn-action btn-action-sm self-center" onClick={() => setScreen('home')}>
                {t('menu')}
              </button>
            </>
          )}
        </div>
      </CenterCard>
    </>
  );
}

/** The human is out (penalty limit, or lost on time online) while the others play on. */
export function OutLayer({ g, L }: { g: GameState; L: TableGeom }) {
  const t = useT();
  const play = useGame((s) => s.play);
  const newGame = useGame((s) => s.newGame);
  const leave = useGame((s) => s.leaveToMenu);
  const online = useGame((s) => !!s.online);
  const leaveOnline = useGame((s) => s.leaveOnline);
  const team = g.teams[g.players[HUMAN].team];
  const lost = !!(team.out || team.forfeit);
  const [hidden, setHidden] = useState(false);
  // a new game: ask again next time
  useEffect(() => {
    if (!lost) setHidden(false);
  }, [lost]);
  if (g.phase === 'gameOver' || !lost || hidden) return null;
  // against the computer the choice waits for the end of the round; online it shows at once
  if (!online && g.phase !== 'roundEnd') return null;
  return (
    <CenterCard L={L}>
      <div className="font-display text-[28px] leading-tight text-[#d9283b]">{team.forfeit ? t('forfeitTitle') : t('youOut')}</div>
      {team.forfeit && <div className="mt-1 text-[15px] font-bold text-[#5d6673]">{t('youLost')}</div>}
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {online ? (
          <>
            <button type="button" className="btn-action" onClick={leaveOnline}>
              {t('backToLobby')}
            </button>
            <button type="button" className="btn-action btn-action-sm self-center" onClick={() => setHidden(true)}>
              {t('watch')}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn-action btn-action-sm"
              onClick={() => {
                setHidden(true);
                play({ type: 'nextRound' });
              }}
            >
              {t('watch')}
            </button>
            <button type="button" className="btn-action btn-action-sm" onClick={newGame}>
              {t('playAgain')}
            </button>
            <button type="button" className="btn-action btn-action-sm" onClick={leave}>
              {t('menu')}
            </button>
          </>
        )}
      </div>
    </CenterCard>
  );
}

/** Combination / trump-change banner: big yellow word over the table, always centred and fitting the width. */
export function ComboBanner({ L }: { L: TableGeom }) {
  const banner = useGame((s) => s.banner);
  const len = banner ? banner.text.length + (banner.suit !== undefined ? 2.5 : 0) : 1;
  const size = Math.round(Math.max(24, Math.min(44, (L.w - 24) / (len * 0.66))));
  return (
    <div className="pointer-events-none absolute inset-x-0 z-[90] flex justify-center" style={{ top: L.trick.y + L.trick.h * 0.12 }}>
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            className="flex items-center gap-2 whitespace-nowrap font-black text-[#f5e04a]"
            style={{ fontSize: size, textShadow: '0 3px 0 #6b5a00, 0 6px 18px rgba(0,0,0,0.6)', WebkitTextStroke: '1.5px #4a3d00' }}
            initial={{ scale: 0.2, opacity: 0 }}
            animate={{ scale: [0.2, 1.15, 1], opacity: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.45 }}
          >
            {banner.text}
            {banner.suit !== undefined && (
              <span className="grid place-items-center rounded-full bg-white shadow-lg" style={{ width: size * 1.3, height: size * 1.3 }}>
                <SuitIcon suit={banner.suit} size={Math.round(size * 0.85)} />
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
