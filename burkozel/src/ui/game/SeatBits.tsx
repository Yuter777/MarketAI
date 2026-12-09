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

/** Penalty total in the corner of an avatar (counts up when it grows). */
export function PenaltyBadge({ value, limit, size }: { value: number; limit: number; size: number }) {
  const shown = useCountUp(value, 1100, 600);
  const hot = value >= limit - 4;
  return (
    <div
      className={['pointer-events-none absolute grid place-items-center rounded-full font-black tabular-nums text-white shadow', value === 0 ? 'bg-black/55' : hot ? 'bg-rose-700' : 'bg-rose-500'].join(' ')}
      style={{ right: -size * 0.16, top: -size * 0.16, minWidth: size * 0.36, height: size * 0.36, fontSize: Math.round(size * 0.22), padding: '0 4px' }}
      aria-label={`${value}/${limit}`}
    >
      {shown}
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
 * Next to each player, after a round: the penalty added ("+2", or "0" in green) and the
 * card points taken; at the end of the game: their place.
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
      className="pointer-events-none absolute z-[66] flex -translate-x-1/2 flex-col items-center gap-1"
      style={{ left: at.x, top: at.y }}
      initial={{ opacity: 0, y: 12, scale: 0.6 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 0.45, type: 'spring', stiffness: 300, damping: 18 }}
    >
      <div className={['score-pill', e.penalty > 0 ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'].join(' ')}>
        {e.penalty > 0 ? `+${e.penalty}` : '0'}
      </div>
      <div className="rounded-md bg-black/55 px-1.5 text-[12px] font-bold leading-5 text-white">
        {e.points} {t('pts')}
      </div>
    </motion.div>
  );
}
