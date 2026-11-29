import { memo } from 'react';
import type { Card as CardT } from '../../engine/types';
import { useSettings, type CardBackStyle } from '../../store/settings';

/**
 * Card art: the public-domain / CC0 deck the user supplied ("Public Domain and
 * CC0 Playing Cards"), resized to WebP in public/cards. File name = engine card
 * index (suit * 9 + rank), backs are back-blue / back-red.
 */
const BASE = `${import.meta.env.BASE_URL}cards/`;

export function cardSrc(card: CardT): string {
  return `${BASE}${card}.webp`;
}

export function backSrc(style: CardBackStyle): string {
  return `${BASE}back-${style}.webp`;
}

/** Warm the image cache so cards never pop in mid-animation. */
export function preloadCards(): void {
  const all = [...Array.from({ length: 36 }, (_, i) => cardSrc(i)), backSrc('blue'), backSrc('red')];
  for (const src of all) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  }
}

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
