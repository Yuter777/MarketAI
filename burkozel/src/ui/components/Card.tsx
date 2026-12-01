import { memo } from 'react';
import type { Card as CardT } from '../../engine/types';
import { useSettings, type CardBackStyle } from '../../store/settings';
import { backSrc, cardSrc } from '../cardArt';

export { backSrc, cardSrc, preloadCards } from '../cardArt';

const imgStyle = (width: number): React.CSSProperties => ({
  width,
  height: Math.round(width * 1.4),
  maxWidth: 'none', // Tailwind's preflight would squeeze cards inside zero-width wrappers
  display: 'block',
  borderRadius: width * 0.06,
  boxShadow: '0 1px 2px rgba(0,0,0,0.35), 0 3px 8px rgba(0,0,0,0.18)',
  pointerEvents: 'none',
});

export const CardFace = memo(function CardFace({ card, width }: { card: CardT; width: number }) {
  return <img src={cardSrc(card)} alt="" draggable={false} style={imgStyle(width)} className="select-none" />;
});

export const CardBack = memo(function CardBack({ width, style }: { width: number; style?: CardBackStyle }) {
  const chosen = useSettings((s) => s.cardBack);
  return <img src={backSrc(style ?? chosen)} alt="" draggable={false} style={imgStyle(width)} className="select-none" />;
});
