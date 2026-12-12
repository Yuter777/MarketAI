import type { TableChoice, TableId } from '../store/settingsData';

/** Table felts. #1 is the default dark teal; "random" picks one per game. */
export const TABLES: Record<TableId, string> = {
  // #1 blue cloth (default), #2 teal, #3 green, #4 wine
  1: 'radial-gradient(ellipse at 50% 45%, #4d7fb8 0%, #3c6aa0 45%, #2b4f7c 100%)',
  2: 'radial-gradient(ellipse at 50% 45%, #17696d 0%, #0f4c4f 48%, #0b3a3d 100%)',
  3: 'radial-gradient(ellipse at 50% 45%, #2f8a5f 0%, #1d6845 50%, #0f4029 100%)',
  4: 'radial-gradient(ellipse at 50% 45%, #8a3444 0%, #64202f 50%, #3a0f19 100%)',
};

/** The game table's cloth colour (flat, under a fine weave): #1 blue, #2 teal, #3 green, #4 wine. */
export const FELTS: Record<TableId, string> = {
  1: '#52739a',
  2: '#2f6e72',
  3: '#3d7a57',
  4: '#7a3a48',
};

export function resolveTable(choice: TableChoice, seed: number): TableId {
  if (choice !== 'random') return choice;
  return ((Math.abs(seed) % 4) + 1) as TableId;
}

/** Cloth: a faint diagonal weave. */
export const CLOTH_BG = [
  'repeating-linear-gradient(45deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 4px)',
  'repeating-linear-gradient(-45deg, rgba(0,0,0,0.035) 0 1px, transparent 1px 4px)',
].join(',');

/**
 * Fine cloth grain: a small pre-made PNG tile. (It used to be an inline SVG
 * feTurbulence filter, which the browser re-renders on every repaint — slow on phones.)
 */
export const NOISE_BG = `url("${import.meta.env.BASE_URL}textures/noise.png")`;
