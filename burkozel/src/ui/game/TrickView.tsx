import { AnimatePresence, motion } from 'framer-motion';
import type { GameState } from '../../engine/types';
import { CardBack, CardFace } from '../components/Card';
import { type Pt, type TableLayout, tableCardWidth } from '../layout';
import { HUMAN, bestFrame, trickColumns } from './logic';

/** Small deterministic "random" tilt for thrown cards (±4°). */
function tilt(card: number): number {
  return (((card * 37) % 9) - 4) * 1;
}

/**
 * Cards on the table: the lead in 1–4 columns, each beating set slides onto its
 * column 18 px lower and 12 px to the right (scaled), thrown cards lie face down
 * on top at a slight angle. The set currently winning gets a yellow (or green,
 * when beaten with trumps) frame. Collected cards fly to the winner's pile.
 */
export function TrickView({ g, L, winnerPile }: { g: GameState; L: TableLayout; winnerPile: Pt | null }) {
  const trick = g.trick;
  const cols = trickColumns(g);
  const count = trick?.count ?? 1;
  // Size and centre for the deepest possible stack, so nothing moves as players answer.
  const maxDepth = Math.max(1, g.active.filter(Boolean).length - 1);
  const tc = tableCardWidth(L, count, maxDepth);
  const ch = tc * 1.4;
  const dx = tc * 0.16;
  const dy = tc * 0.24;
  const colGap = tc + 8;
  const blockW = colGap * (count - 1) + tc + dx * maxDepth;
  const blockH = ch + dy * maxDepth;
  const x0 = L.trick.x + (L.trick.w - blockW) / 2;
  const y0 = L.trick.y + (L.trick.h - blockH) / 2;
  const frame = bestFrame(g);
  const best = trick?.bestIndex ?? -1;

  return (
    <AnimatePresence custom={winnerPile}>
      {trick &&
        cols.map(({ card, col, depth, play }) => {
          const p = trick.plays[play];
          const x = x0 + col * colGap + depth * dx;
          const y = y0 + depth * dy;
          const from = L.seats[p.player]?.avatar ?? { x: L.w / 2, y: 0 };
          const faceDown = p.kind === 'discard';
          const human = p.player === HUMAN;
          const isBest = play === best;
          return (
            <motion.div
              key={card}
              layoutId={`card-${card}`}
              className={['absolute', isBest ? (frame === 'green' ? 'win-green' : 'win-yellow') : ''].join(' ')}
              style={{ left: x, top: y, zIndex: 10 + play * 6 + col, borderRadius: tc * 0.08, perspective: 600 }}
              custom={winnerPile}
              initial={human ? false : { x: from.x - x - tc / 2, y: from.y - y - ch / 2, opacity: 0, scale: 0.6, rotate: -20 }}
              animate={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: faceDown ? tilt(card) : 0 }}
              transition={{ duration: p.kind === 'beat' ? 0.25 : 0.3, ease: 'easeOut' }}
              variants={{
                gone: (to: Pt | null) => ({
                  x: to ? to.x - x - tc / 2 : 0,
                  y: to ? to.y - y - ch / 2 : 0,
                  scale: 0.35,
                  opacity: 0.2,
                  transition: { duration: 0.4, ease: 'easeIn' },
                }),
              }}
              exit="gone"
            >
              {faceDown && human ? (
                // The human's own throw flips over to its back.
                <motion.div style={{ transformStyle: 'preserve-3d', position: 'relative' }} initial={{ rotateY: 0 }} animate={{ rotateY: 180 }} transition={{ duration: 0.3 }}>
                  <div style={{ backfaceVisibility: 'hidden' }}>
                    <CardFace card={card} width={tc} />
                  </div>
                  <div style={{ backfaceVisibility: 'hidden', position: 'absolute', inset: 0, transform: 'rotateY(180deg)' }}>
                    <CardBack width={tc} />
                  </div>
                </motion.div>
              ) : faceDown ? (
                <CardBack width={tc} />
              ) : (
                <CardFace card={card} width={tc} />
              )}
            </motion.div>
          );
        })}
    </AnimatePresence>
  );
}
