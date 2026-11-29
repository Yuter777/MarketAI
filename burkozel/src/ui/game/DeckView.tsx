import { motion } from 'framer-motion';
import type { GameState } from '../../engine/types';
import { CardBack, CardFace } from '../components/Card';
import type { Pt } from '../layout';

/** Deck next to the dealer, with the trump card lying crosswise underneath. */
export function DeckView({ g, at, w, count, showTrump }: { g: GameState; at: Pt; w: number; count: number; showTrump: boolean }) {
  const trumpUnder = showTrump && g.trumpHolder === -1 && count > 0;
  const layers = Math.min(3, Math.max(0, count - 1));
  return (
    <motion.div
      className="pointer-events-none absolute z-[5]"
      style={{ left: at.x - w / 2, top: at.y - w * 0.7, width: w, height: w * 1.4 }}
      layout
      transition={{ duration: 0.4 }}
    >
      {trumpUnder && (
        <div className="absolute" style={{ left: w * 0.35, top: w * 0.1, transform: 'rotate(90deg)' }}>
          {g.settings.hideTrump ? <CardBack width={w} /> : <CardFace card={g.trumpCard} width={w} />}
        </div>
      )}
      {Array.from({ length: layers }).map((_, i) => (
        <div key={i} className="absolute" style={{ left: -i * 1.2, top: -i * 1.2 }}>
          <CardBack width={w} />
        </div>
      ))}
      {count > 0 && (
        <div className="absolute -left-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-black/75 px-1 text-[11px] font-black text-white">
          {count}
        </div>
      )}
    </motion.div>
  );
}
