import { motion } from 'framer-motion';
import type { GameState } from '../../engine/types';
import { CardBack, CardFace } from '../components/Card';
import { SuitIcon } from '../components/SuitIcon';
import type { TableLayout } from '../layout';

/**
 * Deck at the left edge of the table, half off screen, with the trump card lying
 * crosswise under it (face up). With the trump-change rule a face-down card
 * peeks out under the trump card: it is drawn last, turned up, and its suit
 * becomes trump — after that it stays shown here as the new trump.
 */
export function DeckView({ g, L, dealing }: { g: GameState; L: TableLayout; dealing: boolean }) {
  const { x, y, w } = L.deck;
  const h = w * 1.4;
  const count = g.deck.length;
  const trumpUnder = g.trumpHolder === -1 && count > 0 && !dealing;
  const finalUnder = g.finalCard >= 0 && g.finalHolder === -1 && !dealing;
  const layers = Math.min(4, Math.max(0, count - 1 - (finalUnder ? 1 : 0)));
  return (
    <div className="pointer-events-none absolute z-[6]" style={{ left: 0, top: 0 }}>
      {finalUnder && (
        // the hidden last card, peeking out below the trump card
        <div className="absolute" style={{ left: x + w * 0.62 - w / 2, top: y - h / 2 + w * 0.42 }}>
          <motion.div style={{ rotate: 90 }}>
            <CardBack width={w} />
          </motion.div>
        </div>
      )}
      {trumpUnder && (
        <motion.div className="absolute" style={{ left: x + w * 0.55 - w / 2, top: y - h / 2, rotate: 90 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {g.settings.hideTrump ? <CardBack width={w} /> : <CardFace card={g.trumpCard} width={w} />}
        </motion.div>
      )}
      {count > 1 &&
        Array.from({ length: layers }).map((_, i) => (
          <div key={i} className="absolute" style={{ left: x - w / 2 + i * 1.5, top: y - h / 2 - i * 1.5 }}>
            <CardBack width={w} />
          </div>
        ))}
      {count > 0 ? (
        <div className="absolute rounded-full bg-black/55 px-2 text-[13px] font-black leading-6 text-white" style={{ left: 6, top: y + h / 2 + (finalUnder ? 16 : 6) }}>
          {count}
        </div>
      ) : g.trumpChanged ? (
        // the turned-up last card stays visible as the new trump
        <motion.div className="absolute flex flex-col items-start gap-1" style={{ left: 4, top: y - w * 0.5 }} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <div style={{ transform: 'rotate(90deg)', transformOrigin: '50% 50%', marginLeft: w * 0.1 }}>
            <CardFace card={g.finalCard} width={Math.round(w * 0.85)} />
          </div>
          <div className="mt-2 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-lg">
            <SuitIcon suit={g.trump} size={22} />
          </div>
        </motion.div>
      ) : (
        <div className="absolute grid place-items-center rounded-full bg-white/90 shadow-lg" style={{ left: 8, top: y - 22, width: 44, height: 44 }}>
          <SuitIcon suit={g.trump} size={28} />
        </div>
      )}
    </div>
  );
}
