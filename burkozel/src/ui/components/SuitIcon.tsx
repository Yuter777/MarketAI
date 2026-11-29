import type { Suit } from '../../engine/types';

/** Original suit shapes drawn in a 100×100 box (no font glyphs — they render as emoji on some phones). */
export const SUIT_PATHS: Record<Suit, string> = {
  // spade
  0: 'M50 4 C60 20 94 38 94 60 C94 75 83 84 71 84 C63 84 57 80 54 74 C55 83 59 90 67 96 L33 96 C41 90 45 83 46 74 C43 80 37 84 29 84 C17 84 6 75 6 60 C6 38 40 20 50 4 Z',
  // club
  1: 'M50 6 A20 20 0 0 1 66.5 37.5 A20 20 0 1 1 57 70 C58 81 62 89 69 96 L31 96 C38 89 42 81 43 70 A20 20 0 1 1 33.5 37.5 A20 20 0 0 1 50 6 Z',
  // diamond
  2: 'M50 3 C60 20 74 36 90 50 C74 64 60 80 50 97 C40 80 26 64 10 50 C26 36 40 20 50 3 Z',
  // heart
  3: 'M50 92 C30 74 5 58 5 33 C5 17 17 6 31 6 C40 6 46 11 50 19 C54 11 60 6 69 6 C83 6 95 17 95 33 C95 58 70 74 50 92 Z',
};

export const SUIT_COLOR: Record<Suit, string> = {
  0: '#1d1f24',
  1: '#1d1f24',
  2: '#c8102e',
  3: '#c8102e',
};

interface Props {
  suit: Suit;
  size?: number;
  className?: string;
  color?: string;
}

export function SuitIcon({ suit, size = 16, className, color }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path d={SUIT_PATHS[suit]} fill={color ?? SUIT_COLOR[suit]} />
    </svg>
  );
}
