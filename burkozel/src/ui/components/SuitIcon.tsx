import type { Suit } from '../../engine/types';
import { SUIT_COLOR, SUIT_PATHS } from '../suits';

export { SUIT_COLOR, SUIT_PATHS };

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
