import React from 'react';
import { Img, staticFile } from 'remotion';
import type { CardId } from '../lib/cards';
import { S } from '../theme';

type Props = {
  /** card number, or null for a face-down card */
  card: CardId;
  width: number;
  /** 1 = face up, 0 = face down; in between the card is turning over */
  faceUp?: number;
  /** 0..1: raised off the table (bigger, softer shadow) */
  lift?: number;
  /** coloured glow around the card */
  glow?: string;
  glowStrength?: number;
  style?: React.CSSProperties;
};

/**
 * A playing card from the game's own deck (public/cards, CC0), with the game's
 * rounded corners and shadow. Turning over is a real 3D flip around the vertical axis.
 */
export const PlayingCard: React.FC<Props> = ({ card, width, faceUp = 1, lift = 0, glow, glowStrength = 0, style }) => {
  const height = Math.round(width * 1.4);
  const angle = (1 - Math.min(1, Math.max(0, faceUp))) * 180; // 0 = face, 180 = back
  const showFace = card !== null && angle <= 90;
  const turn = showFace ? angle : angle - 180;
  const src = showFace ? staticFile(`cards/${card}.webp`) : staticFile('cards/back-blue.webp');
  const k = width / (60 * S); // shadow scale: the app's cards are ~60 px wide
  const drop = 2 + lift * 10;
  const shadows = [
    `0 ${(1 + lift * 4) * k}px ${(2 + lift * 6) * k}px rgba(0,0,0,${0.35 - lift * 0.1})`,
    `0 ${drop * k}px ${(8 + lift * 18) * k}px rgba(0,0,0,${0.18 + lift * 0.12})`,
  ];
  if (glow && glowStrength > 0) {
    shadows.push(`0 0 0 ${Math.max(2, 4 * k * glowStrength)}px ${glow}`);
    shadows.push(`0 0 ${30 * k * glowStrength}px ${12 * k * glowStrength}px ${glow}`);
  }
  return (
    <div
      style={{
        width,
        height,
        transform: `perspective(${width * 6}px) rotateY(${turn}deg)`,
        ...style,
      }}
    >
      <Img
        src={src}
        style={{
          width,
          height,
          display: 'block',
          borderRadius: width * 0.06,
          boxShadow: shadows.join(', '),
        }}
      />
    </div>
  );
};

/** Places a child centred on (x, y), turned by `rot` degrees. */
export const At: React.FC<{ x: number; y: number; rot?: number; scale?: number; z?: number; opacity?: number; children: React.ReactNode }> = ({
  x,
  y,
  rot = 0,
  scale = 1,
  z,
  opacity,
  children,
}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${scale})`,
      zIndex: z,
      opacity,
    }}
  >
    {children}
  </div>
);
