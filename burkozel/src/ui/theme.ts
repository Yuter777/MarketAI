import type { TableChoice, TableId } from '../store/settings';

/** Table felts. #1 is the default dark teal; "random" picks one per game. */
export const TABLES: Record<TableId, string> = {
  1: 'radial-gradient(ellipse at 50% 42%, #17696d 0%, #0f4c4f 48%, #0b3a3d 100%)',
  2: 'radial-gradient(ellipse at 50% 42%, #23805a 0%, #145c40 50%, #0a3826 100%)',
  3: 'radial-gradient(ellipse at 50% 42%, #2a5794 0%, #1a3864 50%, #0e2141 100%)',
  4: 'radial-gradient(ellipse at 50% 42%, #84303f 0%, #5b1d2a 50%, #330d16 100%)',
};

export function resolveTable(choice: TableChoice, seed: number): TableId {
  if (choice !== 'random') return choice;
  return ((Math.abs(seed) % 4) + 1) as TableId;
}

/** Fine cloth noise as an inline SVG (feTurbulence) — no image files. */
export const NOISE_BG =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0'/></filter><rect width='160' height='160' filter='url(%23n)' opacity='0.09'/></svg>\")";
