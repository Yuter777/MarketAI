import { AnimatePresence, motion } from 'framer-motion';
import type { GameState } from '../../engine/types';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { CardBack } from '../components/Card';
import { Icon } from '../components/Icon';
import type { Pt } from '../layout';
import { finalPlaces, roundEntry } from './results';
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
 * A player's penalty written large on the felt (counts up when it grows). After a
 * round the penalty just added is written after it: "4 +2".
 */
export function PenaltyNumber({ g, seat, at, size }: { g: GameState; seat: number; at: Pt; size: number }) {
  const team = g.players[seat].team;
  const value = g.teams[team].penalty;
  const shown = useCountUp(value, 1100, 600);
  const e = roundEntry(g, seat);
  const hot = value >= g.settings.penaltyLimit - 4;
  return (
    <div
      className="pointer-events-none absolute z-[4] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap"
      style={{ left: at.x, top: at.y, height: size, lineHeight: `${size}px` }}
      data-penalty={seat}
      aria-label={`${value}/${g.settings.penaltyLimit}`}
    >
      <span className={['table-writing tabular-nums', hot ? 'table-writing-hot' : ''].join(' ')} style={{ fontSize: size }}>
        {shown}
      </span>
      <AnimatePresence>
        {e && (
          <motion.span
            key={`add-${g.roundResult?.round}-${g.redeals}`}
            className={['absolute top-0 ml-1.5 font-black tabular-nums', e.penalty > 0 ? 'table-add-bad' : 'table-add-good'].join(' ')}
            style={{ left: '100%', fontSize: Math.round(size * 0.8) }}
            initial={{ opacity: 0, scale: 0.4, x: -8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            transition={{ delay: 0.45, type: 'spring', stiffness: 300, damping: 18 }}
          >
            +{e.penalty}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Short word over a player ("Beat", "Took"…), from the store. */
export function StatusLabel({ seat, at }: { seat: number; at: Pt }) {
  const bubble = useGame((s) => s.bubbles[seat]);
  return (
    <div className="pointer-events-none absolute z-[60] flex justify-center" style={{ left: at.x - 80, top: at.y, width: 160, transform: 'translateY(-100%)' }}>
      <AnimatePresence>
        {bubble && (
          <motion.div
            key={bubble.id}
            className="status-label"
            initial={{ opacity: 0, y: 6, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            {bubble.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Under each player's penalty number: after a round the card points they took, at the
 * end of the game their place.
 */
export function ResultBadge({ g, seat, at, showPlace }: { g: GameState; seat: number; at: Pt; showPlace: boolean }) {
  const t = useT();
  const team = g.players[seat].team;
  if (showPlace && g.phase === 'gameOver') {
    const place = finalPlaces(g).get(team) ?? 0;
    const first = place === 1;
    return (
      <motion.div
        key={`place-${seat}`}
        className="pointer-events-none absolute z-[66] flex -translate-x-1/2 flex-col items-center"
        style={{ left: at.x, top: at.y }}
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
      >
        <div className={['score-pill flex items-center gap-1', first ? 'bg-amber-400 text-black' : 'bg-white text-[#2b3440]'].join(' ')}>
          {first && <Icon name="trophy" size={16} />}
          {t('place', { n: place })}
        </div>
      </motion.div>
    );
  }
  const e = roundEntry(g, seat);
  if (!e) return null;
  return (
    <motion.div
      key={`round-${g.roundResult?.round}-${seat}`}
      className="pointer-events-none absolute z-[66] -translate-x-1/2 whitespace-nowrap rounded-md bg-black/45 px-1.5 text-[12px] font-bold leading-5 text-white"
      style={{ left: at.x, top: at.y }}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.25 }}
    >
      {e.points} {t('pts')}
    </motion.div>
  );
}
