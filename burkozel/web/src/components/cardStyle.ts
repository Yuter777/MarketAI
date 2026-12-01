import type { CSSProperties } from 'vue';

/** Size, rounded corners and a soft shadow for a card picture of the given width. */
export function cardImgStyle(width: number): CSSProperties {
  return {
    width: `${width}px`,
    height: `${Math.round(width * 1.4)}px`,
    maxWidth: 'none', // Tailwind's preflight would squeeze cards inside zero-width wrappers
    display: 'block',
    borderRadius: `${width * 0.06}px`,
    boxShadow: '0 1px 2px rgba(0,0,0,0.35), 0 3px 8px rgba(0,0,0,0.18)',
    pointerEvents: 'none',
  };
}
