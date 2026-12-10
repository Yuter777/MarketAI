import { getStaticFiles } from '@remotion/studio';
import React from 'react';
import { Img, staticFile } from 'remotion';
import { EMOJI_STACK } from '../theme';

/** public/emoji/<code points>.png, e.g. 😏 → emoji/1f60f.png */
export const emojiFile = (ch: string) =>
  `emoji/${Array.from(ch)
    .map((c) => c.codePointAt(0)!)
    .filter((cp) => cp !== 0xfe0f)
    .map((cp) => cp.toString(16))
    .join('-')}.png`;

/**
 * An emoji as a picture (the same look on every computer); emoji without a picture
 * in public/emoji fall back to the computer's emoji font.
 */
export const Emoji: React.FC<{ ch: string; style?: React.CSSProperties }> = ({ ch, style }) => {
  const file = emojiFile(ch);
  const have = getStaticFiles().some((f) => f.name.replace(/\\/g, '/') === file);
  if (have) {
    return <Img src={staticFile(file)} style={{ width: '1em', height: '1em', verticalAlign: '-0.14em', display: 'inline-block', ...style }} />;
  }
  return <span style={{ fontFamily: EMOJI_STACK, fontWeight: 400, ...style }}>{ch}</span>;
};

const EMOJI_RUN = /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/u;

/** Text with any emoji in it drawn by <Emoji>. */
export const WithEmoji: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(EMOJI_RUN).map((part, i) => (i % 2 === 1 ? <Emoji key={i} ch={part} /> : part ? <React.Fragment key={i}>{part}</React.Fragment> : null))}
  </>
);
