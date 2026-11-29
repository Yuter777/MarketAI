import { AnimatePresence, motion } from 'framer-motion';
import type { GameState } from '../../engine/types';
import { CardBack, CardFace } from '../components/Card';
import { type Pt, type TableLayout, trickGrid } from '../layout';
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
  const grid = trickGrid(L, count, maxDepth);
  const tc = grid.card;
  const ch = tc * 1.4;
  const { dx, dy } = grid;
  const colW = tc + dx * maxDepth;
  const rowH = ch + dy * maxDepth;
  const gapX = 10;
  const gapY = 12;
  const rowsUsed = grid.rows;
  const frame = bestFrame(g);
  const best = trick?.bestIndex ?? -1;
  const pos = (col: number, depth: number) => {
    const row = Math.floor(col / grid.perRow);
    const inRow = col % grid.perRow;
    const colsInRow = Math.min(grid.perRow, count - row * grid.perRow);
    const rowW = colsInRow * colW + (colsInRow - 1) * gapX;
    const blockH = rowsUsed * rowH + (rowsUsed - 1) * gapY;
    const x = L.trick.x + (L.trick.w - rowW) / 2 + inRow * (colW + gapX) + depth * dx;
    const y = L.trick.y + (L.trick.h - blockH) / 2 + row * (rowH + gapY) + depth * dy;
    return { x, y };
  };

  return (
    <AnimatePresence custom={winnerPile}>
      {trick &&
        cols.map(({ card, col, depth, play }) => {
          const p = trick.plays[play];
          const { x, y } = pos(col, depth);
          const from = L.seats[p.player]?.avatar ?? { x: L.w / 2, y: 0 };
          const faceDown = p.kind === 'discard';
          const human = p.player === HUMAN;
          const isBest = play === best;
          return (
            <motion.div
              key={card}
              layoutId={`card-${card}`}
              className={['absolute', isBest ? (frame === 'green' ? 'win-green' : 'win-yellow') : ''].join(' ')}
              style={{ left: x, top: y, zIndex: 10 + play * 6 + col, borderRadius: tc * 0.06, perspective: 600 }}
              custom={winnerPile}
              initial={human ? false : { x: from.x - x - tc / 2, y: from.y - y - ch / 2, opacity: 0, scale: 0.6, rotate: -20 }}
              // durak-style: the lead lies a little askew, each answer on top turned the other way
              animate={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: faceDown ? tilt(card) : depth === 0 ? -3 : 7 }}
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
