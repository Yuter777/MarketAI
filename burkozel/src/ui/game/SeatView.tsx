import { AnimatePresence, motion } from 'framer-motion';
import type { GameState } from '../../engine/types';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { SeatAvatar } from '../components/Avatar';
import { CardBack } from '../components/Card';
import type { SeatGeom, TableLayout } from '../layout';
import { seatName } from '../names';
import { useCountUp } from './useCountUp';

/** A face-down pile of taken tricks. */
export function TrickPile({ count, x, y, w }: { count: number; x: number; y: number; w: number }) {
  if (count <= 0) return null;
  const layers = Math.min(4, count);
  return (
    <div className="pointer-events-none absolute" style={{ left: x - w / 2, top: y - w * 0.7, width: w, height: w * 1.4 }}>
      {Array.from({ length: layers }).map((_, i) => (
        <div key={i} className="absolute" style={{ left: i * 1.5, top: -i * 1.5, transform: `rotate(${(i % 2 ? 1 : -1) * (6 + i * 3)}deg)` }}>
          <CardBack width={w} />
        </div>
      ))}
    </div>
  );
}

/**
 * Opponent cards, held like a hand: an open fan above the avatar for seats at the
 * top, and a fan coming in from the screen edge for the side seats.
 */
function OpponentCards({ geom, count, w, screenW }: { geom: SeatGeom; count: number; w: number; screenW: number }) {
  const h = w * 1.4;
  if (geom.pos === 'left' || geom.pos === 'right') {
    // The hand is held just off the edge: cards fan out around a point at the edge.
    const dir = geom.pos === 'left' ? 1 : -1;
    const pivotX = geom.pos === 'left' ? -h * 0.18 : screenW + h * 0.18;
    const spread = count > 1 ? Math.min(14, 46 / (count - 1)) : 0;
    return (
      <>
        {Array.from({ length: count }).map((_, i) => {
          const angle = dir * 90 + (i - (count - 1) / 2) * spread * dir;
          return (
            <motion.div
              key={i}
              className="pointer-events-none absolute"
              style={{ left: pivotX - w / 2, top: geom.cards.y - h, transformOrigin: '50% 100%' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, rotate: angle }}
            >
              <CardBack width={w} />
            </motion.div>
          );
        })}
      </>
    );
  }
  const step = w * 0.5;
  const total = w + step * (count - 1);
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          className="pointer-events-none absolute"
          style={{ left: geom.cards.x - total / 2 + i * step, top: geom.cards.y - w * 0.7, transformOrigin: '50% 100%' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, rotate: (i - (count - 1) / 2) * 8 }}
        >
          <CardBack width={w} />
        </motion.div>
      ))}
    </>
  );
}

/** Big, faded penalty number on the table; counts up when it changes. */
export function PenaltyNumber({ value, x, y, size }: { value: number; x: number; y: number; size: number }) {
  const shown = useCountUp(value);
  return (
    <div className="table-writing pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 tabular-nums" style={{ left: x, top: y, fontSize: size }}>
      {shown}
    </div>
  );
}

export function SeatView({ g, L, seat, thinking, hideCards }: { g: GameState; L: TableLayout; seat: number; thinking: boolean; hideCards: boolean }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const bubble = useGame((s) => s.bubbles[seat]);
  const geom = L.seats[seat];
  if (!geom) return null;
  const team = g.players[seat].team;
  const out = g.teams[team].out;
  const partner = g.settings.mode === '2x2' && team === g.players[0].team;
  const A = L.avatar;
  return (
    <>
      {!hideCards && <OpponentCards geom={geom} count={g.hands[seat].length} w={L.oppCard} screenW={L.w} />}
      <TrickPile count={g.tricksWon[seat]} x={geom.pile.x} y={geom.pile.y} w={L.oppCard * 0.8} />
      <div className="pointer-events-none absolute" style={{ left: geom.avatar.x - A / 2, top: geom.avatar.y - A / 2, width: A, height: A }}>
        <div className={thinking ? 'seat-thinking' : ''} style={{ width: A, height: A }}>
          <SeatAvatar seat={seat} size={A} ring={partner ? 'partner' : 'gold'} dim={out} />
        </div>
        <div className="absolute left-1/2 top-full mt-0.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-2 text-[12px] font-bold leading-5 text-white/90">
          {seatName(seat, lang)}
        </div>
        {out && (
          <div className="absolute inset-0 grid place-items-center">
            <span className="rotate-[-12deg] rounded bg-rose-600/90 px-1.5 text-[12px] font-black uppercase text-white">{t('out')}</span>
          </div>
        )}
      </div>
      <PenaltyNumber value={g.teams[team].penalty} x={geom.penalty.x} y={geom.penalty.y} size={Math.round(A * 0.6)} />
      <AnimatePresence>
        {bubble && (
          <motion.div
            key={bubble.id}
            className="pointer-events-none absolute z-[60] rounded-xl bg-black/75 px-2.5 py-1.5 text-[13px] font-bold leading-tight text-white shadow-lg"
            style={
              geom.bubble.side === 'right'
                ? { left: geom.bubble.x, top: geom.bubble.y, maxWidth: geom.bubble.maxW }
                : { right: L.w - geom.bubble.x, top: geom.bubble.y, maxWidth: geom.bubble.maxW }
            }
            initial={{ opacity: 0, scale: 0.8, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            {bubble.text}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
