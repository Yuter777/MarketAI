import { useSecondsLeft } from './Countdown';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { seatsFrom } from '../../engine/game';
import type { GameState } from '../../engine/types';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { SeatAvatar } from '../components/Avatar';
import { CardBack, CardFace } from '../components/Card';
import { SuitIcon } from '../components/SuitIcon';
import { GoldButton } from '../components/Modal';
import type { Pt, TableLayout } from '../layout';
import { teamName } from '../names';
import { SPEED } from '../useGameDriver';
import { HUMAN } from './logic';
import { FinalStandings, RoundSummary } from './RoundSummary';

/** Cards fly from the deck to every player (80 ms apart), then the trump card turns over. */
export function DealOverlay({ g, L, onDone }: { g: GameState; L: TableLayout; onDone: () => void }) {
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
    if (seat === HUMAN) return { x: L.w / 2, y: L.handTop + L.handCard * 0.6 };
    const c = L.seats[seat].cards;
    return { x: Math.min(L.w - 24, Math.max(24, c.x)), y: c.y };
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

/** Big faded writing in the middle of the table that waits for a tap. */
export function TapToContinue({ L, silent = false }: { L: TableLayout; silent?: boolean }) {
  const t = useT();
  const tapScreen = useGame((s) => s.tapScreen);
  return (
    <button type="button" className="absolute inset-0 z-[80] cursor-pointer" onClick={tapScreen} aria-label={t('tapToStart')}>
      {!silent && <motion.span
        className="table-writing absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[26px]"
        style={{ top: L.trick.y + L.trick.h / 2 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        {t('tapToStart')}
      </motion.span>}
    </button>
  );
}

function NextRoundIn({ until }: { until: number }) {
  const t = useT();
  const s = useSecondsLeft(until);
  return <div className="text-center text-[16px] font-black text-white/75">{t('nextRoundIn', { n: s })}</div>;
}

/** "+4", "+6" rising from each player's penalty number at the end of a round. */
export function PenaltyFloats({ g, L }: { g: GameState; L: TableLayout }) {
  const r = g.roundResult;
  if (!r || (g.phase !== 'roundEnd' && g.phase !== 'gameOver')) return null;
  const floats: { seat: number; n: number }[] = [];
  for (const team of r.activeTeams) {
    if (r.penalties[team] <= 0) continue;
    for (const m of g.teams[team].members) floats.push({ seat: m, n: r.penalties[team] });
  }
  return (
    <div className="pointer-events-none absolute inset-0 z-[65]">
      {floats.map(({ seat, n }) => {
        const p = L.seats[seat]?.penalty ?? L.humanPenalty;
        return (
          <motion.div
            key={`${r.round}-${seat}`}
            className="table-writing absolute text-[34px]"
            style={{ left: p.x + L.avatar * 0.32, top: p.y - 34, color: 'rgba(255,255,255,0.85)' }}
            initial={{ opacity: 0, scale: 0.5, y: 30 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.5, 1.2, 1, 1], y: [30, 0, -10, -24] }}
            transition={{ duration: 1.2, times: [0, 0.3, 0.7, 1] }}
          >
            +{n}
          </motion.div>
        );
      })}
    </div>
  );
}

/** Round end: penalty floats, then everyone's points; then "tap the screen" (or the "you are out" choice). */
export function RoundEndLayer({ g, L }: { g: GameState; L: TableLayout }) {
  const t = useT();
  const [ready, setReady] = useState(false);
  const play = useGame((s) => s.play);
  const newGame = useGame((s) => s.newGame);
  const leave = useGame((s) => s.leaveToMenu);
  const online = useGame((s) => s.online);
  const leaveOnline = useGame((s) => s.leaveOnline);
  const round = g.roundResult?.round;
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    setReady(false);
    const tm = setTimeout(() => setReady(true), 2200 * SPEED);
    return () => clearTimeout(tm);
  }, [round]);
  useEffect(() => {
    if (g.phase !== 'gameOver') return;
    const tm = setTimeout(() => setEnded(true), GAME_OVER_DELAY_MS * SPEED);
    return () => clearTimeout(tm);
  }, [g.phase]);
  if (!g.roundResult || (g.phase !== 'roundEnd' && g.phase !== 'gameOver')) return null;
  // At the very end the summary shows until the game-over screen takes over.
  if (g.phase === 'gameOver') return ended ? null : <RoundSummary key={round} g={g} L={L} />;
  const humanOut = g.teams[g.players[HUMAN].team].out;
  if (online) {
    // online the server deals the next round by itself after a short pause
    const footer = !ready ? null : humanOut ? (
      <div className="flex flex-col items-center gap-2">
        <div className="text-center text-[16px] font-black text-rose-200">{t('youOut')}</div>
        <GoldButton onClick={leaveOnline}>{t('backToLobby')}</GoldButton>
      </div>
    ) : (
      <NextRoundIn until={online.deadlineAt} />
    );
    return <RoundSummary key={round} g={g} L={L} footer={footer} />;
  }
  if (!g.active[HUMAN]) return <RoundSummary key={round} g={g} L={L} />;
  const footer = !ready ? null : humanOut ? (
    <div className="flex flex-col items-center gap-2">
      <div className="text-center text-[16px] font-black text-rose-200">{t('youOut')}</div>
      <div className="flex flex-wrap justify-center gap-2">
        <GoldButton onClick={() => play({ type: 'nextRound' })}>{t('watch')}</GoldButton>
        <GoldButton onClick={newGame}>{t('playAgain')}</GoldButton>
        <button type="button" className="px-3 text-white/70 underline" onClick={leave}>
          {t('menu')}
        </button>
      </div>
    </div>
  ) : (
    <motion.div
      className="text-center text-[17px] font-black text-white/70"
      animate={{ opacity: [0.5, 1, 0.5] }}
      transition={{ duration: 2, repeat: Infinity }}
    >
      {t('tapToStart')}
    </motion.div>
  );
  return (
    <>
      {ready && !humanOut && <TapToContinue L={L} silent />}
      <RoundSummary key={round} g={g} L={L} footer={footer} />
    </>
  );
}

/** The last round's summary stays this long before the game-over screen. */
const GAME_OVER_DELAY_MS = 4200;

const CONFETTI_COLORS = ['#f5e04a', '#7ed957', '#ff6b6b', '#5ec8ff', '#ffffff', '#ff9f43'];

function Confetti({ w, h }: { w: number; h: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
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

export function GameOverLayer({ g, L }: { g: GameState; L: TableLayout }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const newGame = useGame((s) => s.newGame);
  const setScreen = useGame((s) => s.setScreen);
  const online = useGame((s) => !!s.online);
  const leaveOnline = useGame((s) => s.leaveOnline);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (g.phase !== 'gameOver') return;
    const tm = setTimeout(() => setShow(true), GAME_OVER_DELAY_MS * SPEED);
    return () => clearTimeout(tm);
  }, [g.phase]);
  if (g.phase !== 'gameOver' || !show) return null;
  const won = g.winnerTeam === g.players[HUMAN].team;
  const winnerSeat = g.winnerTeam >= 0 ? g.teams[g.winnerTeam].members[0] : HUMAN;
  return (
    <motion.div className="absolute inset-0 z-[150] grid place-items-center bg-[#0b1a2b]/85" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {won && <Confetti w={L.w} h={L.h} />}
      <div className="relative flex max-h-full flex-col items-center gap-2.5 overflow-y-auto px-4 py-4 text-center">
        <motion.div initial={{ scale: 0.4 }} animate={{ scale: [0.4, 1.25, 1.1] }} transition={{ duration: 0.9 }}>
          <SeatAvatar seat={winnerSeat} size={Math.round(L.avatar * 1.5)} />
        </motion.div>
        <div className="text-[32px] font-black text-[#f5e04a] drop-shadow">{won ? t('youWon') : t('youLost')}</div>
        {g.winnerTeam >= 0 && <div className="text-lg font-bold text-white/85">{t('winnerIs', { name: teamName(g, g.winnerTeam, lang) })}</div>}
        <FinalStandings g={g} width={Math.min(L.w - 32, 400)} />
        <div className="mt-1 flex gap-3">
          {online ? (
            <GoldButton onClick={leaveOnline}>{t('backToLobby')}</GoldButton>
          ) : (
            <>
              <GoldButton onClick={newGame}>{t('playAgain')}</GoldButton>
              <GoldButton onClick={() => setScreen('home')}>{t('menu')}</GoldButton>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/** Combination / trump-change banner: big yellow word over the table, always centred and fitting the width. */
export function ComboBanner({ L }: { L: TableLayout }) {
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
