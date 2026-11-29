import { AnimatePresence, motion } from 'framer-motion';
import type { GameState, TablePlay } from '../../engine/types';
import { SEAT_DIR, seatPosition } from '../useLayout';
import { CardBack, CardFace } from './Card';

interface Props {
  state: GameState;
  cardWidth: number;
  width: number;
  height: number;
  /** Vertical offset of a group from the centre, in card heights. */
  spread: number;
}

/** Order a beating set like the cards it covers, so each beater sits on its target. */
function orderedCards(play: TablePlay): number[] {
  if (play.kind !== 'beat' || !play.cover) return play.cards;
  return play.cards
    .map((c, i) => ({ c, t: play.cover![i] }))
    .sort((a, b) => a.t - b.t)
    .map((x) => x.c);
}

export function TrickArea({ state, cardWidth, width, height, spread }: Props) {
  const trick = state.trick;
  const n = state.numSeats;
  const cardH = cardWidth * 1.4;
  const step = cardWidth * 0.56;
  const winner = trick && trick.winner >= 0 ? trick.winner : -1;
  const exitDir = winner >= 0 ? SEAT_DIR[seatPosition(winner, n)] : { x: 0, y: 0 };
  const two = state.active.filter(Boolean).length === 2;

  return (
    <div className="pointer-events-none absolute inset-0">
      <AnimatePresence custom={exitDir}>
        {trick?.plays.map((play, j) => {
          const cards = orderedCards(play);
          const k = cards.length;
          const groupW = cardWidth + step * (k - 1);
          const pos = seatPosition(play.player, n);
          const dir = SEAT_DIR[pos];
          const maxGroupW = cardWidth + step * 3;
          let gx = width / 2 + dir.x * Math.min(maxGroupW * 0.8, width * 0.3);
          const gy = height / 2 + dir.y * cardH * spread;
          if (two) gx = width / 2 + (play.player === trick.leader ? -cardWidth * 0.16 : cardWidth * 0.16);
          const isBest = j === trick.bestIndex && trick.plays.length > 1;
          const from = SEAT_DIR[pos];
          return cards.map((c, i) => {
            const x = gx - groupW / 2 + i * step;
            const y = gy - cardH / 2;
            const faceDown = play.kind === 'discard';
            return (
              <motion.div
                key={c}
                layoutId={`card-${c}`}
                className={['absolute rounded-[9%]', isBest ? 'card-best' : '', winner >= 0 && j === trick.bestIndex ? 'card-winner' : ''].join(' ')}
                style={{ left: x, top: y, zIndex: 10 + j * 5 + i }}
                custom={exitDir}
                // The human's cards fly in from the hand via the shared layoutId; others come from their seat.
                initial={play.player === 0 ? false : { x: from.x * width * 0.45, y: from.y * height * 0.6, opacity: 0, scale: 0.7, rotate: from.x * 25 }}
                animate={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: play.kind === 'beat' ? 4 : (i - (k - 1) / 2) * 2 }}
                variants={{
                  gone: (d: { x: number; y: number }) => ({
                    x: d.x * width * 0.55,
                    y: d.y * height * 0.7,
                    opacity: 0,
                    scale: 0.5,
                    transition: { duration: 0.45, ease: 'easeIn' },
                  }),
                }}
                exit="gone"
                transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              >
                {faceDown ? <CardBack width={cardWidth} /> : <CardFace card={c} width={cardWidth} />}
              </motion.div>
            );
          });
        })}
      </AnimatePresence>
    </div>
  );
}
