import { fitText } from '@remotion/layout-utils';
import { FONT } from '../theme';
import { plain } from '../components/RichText';

/** The font size at which `text` fills `width` on one line, at most `max`. */
export function fitSize(text: string, width: number, weight: number, max: number): number {
  const { fontSize } = fitText({ text: plain(text), withinWidth: width, fontFamily: FONT, fontWeight: weight, validateFontIsLoaded: false });
  return Math.min(max, Math.floor(fontSize));
}
