import { motion } from 'framer-motion';
import type { Card as CardT } from '../../engine/types';
import { CardBack, CardFace } from './Card';

interface Props {
  cards: CardT[];
  selected: CardT[];
  playable: Set<CardT>;
  highlight: boolean;
  interactive: boolean;
  blind: boolean;
  cardWidth: number;
  maxWidth: number;
  onToggle: (c: CardT) => void;
}

/** The human's hand: big cards, tap to select (selected cards lift up). */
export function Hand({ cards, selected, playable, highlight, interactive, blind, cardWidth, maxWidth, onToggle }: Props) {
  const n = cards.length;
  const gap = n > 1 ? Math.min(cardWidth * 0.82, (maxWidth - cardWidth) / (n - 1)) : 0;
  const total = n > 0 ? cardWidth + gap * (n - 1) : 0;
  const lift = cardWidth * 0.28;
  return (
    <div className="relative" style={{ width: Math.max(total, cardWidth), height: cardWidth * 1.4 + lift + 6 }}>
        {cards.map((c, i) => {
          const isSel = selected.includes(c);
          const canPick = playable.has(c);
          const dim = highlight && interactive && !canPick && !isSel;
          const mid = (n - 1) / 2;
          const rot = n > 1 ? (i - mid) * 3 : 0;
          return (
            <motion.button
              key={c}
              layoutId={`card-${c}`}
              type="button"
              data-card={c}
              aria-pressed={isSel}
              disabled={!interactive}
              onClick={() => onToggle(c)}
              layout
              initial={{ y: -cardWidth * 2.2, opacity: 0, rotate: 0 }}
              animate={{ y: 0, rotate: rot, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className={[
                'absolute rounded-[9%] outline-none',
                interactive ? 'cursor-pointer' : 'cursor-default',
                isSel ? 'card-selected' : '',
                highlight && interactive && canPick && !isSel ? 'card-playable' : '',
              ].join(' ')}
              style={{
                left: i * gap,
                top: isSel ? 0 : lift + Math.abs(i - mid) * 3,
                zIndex: i + 1,
                filter: dim ? 'brightness(0.62) saturate(0.7)' : undefined,
              }}
            >
              {blind ? <CardBack width={cardWidth} /> : <CardFace card={c} width={cardWidth} />}
            </motion.button>
          );
        })}
    </div>
  );
}
