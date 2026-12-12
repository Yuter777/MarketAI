import React from 'react';
import { useCurrentFrame } from 'remotion';
import { clamp01, pop } from '../lib/anim';
import { FONT_STACK } from '../theme';
import { WithEmoji } from './Emoji';

type Word = { text: string; hi: boolean; emoji: boolean };

const EMOJI = /\p{Extended_Pictographic}/u;

/** "Eng [sevimli] o'yin — endi" → words; [..] marks highlighted words; a lone dash sticks to the word before it. */
export function parseRich(s: string): Word[] {
  const words: Word[] = [];
  let hi = false;
  for (const raw of s.split(/\s+/).filter(Boolean)) {
    let w = raw;
    if (w.startsWith('[')) {
      hi = true;
      w = w.slice(1);
    }
    const thisHi = hi;
    if (w.includes(']')) {
      w = w.replace(']', '');
      hi = false;
    }
    if (/^[—–-]$/.test(w) && words.length) {
      words[words.length - 1].text += ` ${w}`;
      continue;
    }
    words.push({ text: w, hi: thisHi, emoji: EMOJI.test(w) });
  }
  return words;
}

/** Plain text of a rich string (for measuring). */
export const plain = (s: string) => s.replace(/[[\]]/g, '');

type Props = {
  text: string;
  size: number;
  color: string;
  hiColor: string;
  weight?: number;
  /** frame at which the words start popping in (one after another); omit to show at once */
  appearAt?: number;
  stagger?: number;
  lineHeight?: number;
  style?: React.CSSProperties;
};

/** Big bold words that pop in one by one (spring + scale); emoji wiggle. */
export const RichText: React.FC<Props> = ({ text, size, color, hiColor, weight = 900, appearAt, stagger = 3, lineHeight = 1.08, style }) => {
  const frame = useCurrentFrame();
  const words = parseRich(text);
  return (
    <div style={{ fontFamily: FONT_STACK, fontWeight: weight, fontSize: size, lineHeight, color, textAlign: 'center', ...style }}>
      {words.map((w, i) => {
        const p = appearAt === undefined ? 1 : pop(frame, appearAt + i * stagger, { damping: 11, stiffness: 190, mass: 0.6 });
        const wiggle = w.emoji ? Math.sin((frame - (appearAt ?? 0)) / 4.5) * 12 : 0;
        return (
          <React.Fragment key={i}>
            <span
              style={{
                display: 'inline-block',
                color: w.hi ? hiColor : undefined,
                transform: `translateY(${(1 - p) * size * 0.45}px) scale(${0.3 + 0.7 * p}) rotate(${wiggle}deg)`,
                opacity: clamp01(p * 1.6),
                whiteSpace: 'nowrap',
              }}
            >
              <WithEmoji text={w.text} />
            </span>
            {i < words.length - 1 ? ' ' : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};
