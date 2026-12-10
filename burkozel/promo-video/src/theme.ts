// The game's own look (burkozel/src/index.css, src/ui/theme.ts), scaled to a 1080 px wide video.

/** Video pixels per app pixel: the app is laid out for a phone about 393 px wide. */
export const S = 1080 / 393;

export const COLORS = {
  felt: '#52739a', // the table cloth (table #1)
  feltDark: '#46658a',
  menuBlue: '#5a789a',
  ink: '#2b3440', // dark text on white
  accent: '#d9283b', // red words on the white action button
  gold: '#f5e04a',
  goldDeep: '#c9a800',
  green: '#7ed321', // the turn timer's green
  selected: 'rgba(140, 210, 255, 0.95)', // a picked card's blue edge
  white: '#ffffff',
} as const;

/** Table #1 as a gradient (the app icon's background). */
export const TABLE_GRADIENT = 'radial-gradient(ellipse at 50% 45%, #4d7fb8 0%, #3c6aa0 45%, #2b4f7c 100%)';

export const FONT = 'Rubik Variable';
export const FONT_STACK = `'${FONT}', sans-serif`;
/** The computer's own emoji font, for emoji that have no picture in public/emoji. */
export const EMOJI_STACK = `'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`;

/** White panel, as the app's bottom bar and action button. */
export const WHITE_PANEL = 'linear-gradient(180deg, #ffffff 0%, #f4f4f4 55%, #e9e9e9 100%)';

/** Big white words on the cloth. */
export const TEXT_SHADOW = '0 6px 0 rgba(0,0,0,0.18), 0 10px 34px rgba(0,0,0,0.45)';
