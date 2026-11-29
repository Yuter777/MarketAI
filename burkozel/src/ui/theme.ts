import type { TableChoice, TableId } from '../store/settings';

/** Table felts. #1 is the default dark teal; "random" picks one per game. */
export const TABLES: Record<TableId, string> = {
  // #1 blue cloth (default), #2 teal, #3 green, #4 wine
  1: 'radial-gradient(ellipse at 50% 45%, #4d7fb8 0%, #3c6aa0 45%, #2b4f7c 100%)',
  2: 'radial-gradient(ellipse at 50% 45%, #17696d 0%, #0f4c4f 48%, #0b3a3d 100%)',
  3: 'radial-gradient(ellipse at 50% 45%, #2f8a5f 0%, #1d6845 50%, #0f4029 100%)',
  4: 'radial-gradient(ellipse at 50% 45%, #8a3444 0%, #64202f 50%, #3a0f19 100%)',
};

export function resolveTable(choice: TableChoice, seed: number): TableId {
  if (choice !== 'random') return choice;
  return ((Math.abs(seed) % 4) + 1) as TableId;
}

/** Fine cloth noise as an inline SVG (feTurbulence) — no image files. */
/** Cloth: fine noise plus a faint diagonal weave. */
export const CLOTH_BG = [
  'repeating-linear-gradient(45deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 4px)',
  'repeating-linear-gradient(-45deg, rgba(0,0,0,0.035) 0 1px, transparent 1px 4px)',
].join(',');

export const NOISE_BG =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0'/></filter><rect width='160' height='160' filter='url(%23n)' opacity='0.12'/></svg>\")";
