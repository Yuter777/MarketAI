import React, { useMemo } from 'react';
import { AbsoluteFill, random, spring, useCurrentFrame } from 'remotion';
import { At, PlayingCard } from '../components/PlayingCard';
import { RichText } from '../components/RichText';
import { BEATS, CARDS, TEXTS } from '../config';
import { clamp01, FPS, lerp, pop, sec, shake } from '../lib/anim';
import { cardId } from '../lib/cards';
import { COLORS, WHITE_PANEL } from '../theme';

/** 1. HOOK: a handful of cards is thrown onto the table from every side; the question pops up. */
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();

  const cards = useMemo(() => {
    // spread the cards over a loose 3 × 5 grid, in a mixed order
    const slots = Array.from({ length: 15 }, (_, i) => ({ x: [190, 540, 890][i % 3], y: [330, 650, 960, 1270, 1590][Math.floor(i / 3)] }));
    const order = slots.map((_, i) => i).sort((a, b) => random(`o${a}`) - random(`o${b}`));
    return CARDS.hook.map((name, i) => {
      const r = (k: string) => random(`hook-${i}-${k}`);
      const slot = slots[order[i % slots.length]];
      const tx = slot.x + (r('x') - 0.5) * 140;
      const ty = slot.y + (r('y') - 0.5) * 120;
      const dirX = tx - 540;
      const dirY = ty - 960;
      const len = Math.hypot(dirX, dirY) || 1;
      const far = 1150 + r('f') * 250;
      const id = cardId(name);
      return {
        id,
        from: { x: 540 + (dirX / len) * far, y: 960 + (dirY / len) * far },
        to: { x: tx, y: ty },
        rot0: (r('r0') - 0.5) * 520,
        rot1: (r('r1') - 0.5) * 56,
        w: 250 + r('w') * 40,
        flips: id !== null && r('flip') < 0.5,
        delay: Math.round(i * 1.6),
      };
    });
  }, []);

  const textAt = sec(BEATS.hook.textIn);
  const panel = pop(frame, textAt, { damping: 11, stiffness: 170, mass: 0.7 });
  const jolt = shake(frame, 7, 12, 26);
  const zoom = 1 + 0.05 * (frame / (3 * FPS));

  return (
    <AbsoluteFill style={{ transform: `translate(${jolt.x}px, ${jolt.y}px) scale(${zoom})` }}>
      {cards.map((c, i) => {
        const t = spring({ frame: frame + 8 - c.delay, fps: FPS, config: { damping: 15, stiffness: 150, mass: 0.6 } });
        const land = clamp01(t);
        return (
          <At key={i} x={lerp(c.from.x, c.to.x, t)} y={lerp(c.from.y, c.to.y, t)} rot={lerp(c.rot0, c.rot1, t)} scale={lerp(1.45, 1, land)} z={i}>
            <PlayingCard card={c.id} width={c.w} faceUp={c.id === null ? 0 : c.flips ? clamp01(t * 1.25) : 1} lift={1 - land} />
          </At>
        );
      })}

      <At x={540} y={960} rot={lerp(-6, -2, clamp01(panel))} scale={panel} z={100}>
        <div
          style={{
            width: 900,
            padding: '56px 52px 60px',
            borderRadius: 48,
            background: WHITE_PANEL,
            boxShadow: '0 24px 60px rgba(0,0,0,0.45), 0 0 0 3px rgba(255,255,255,0.6) inset',
          }}
        >
          <RichText text={TEXTS.hook} size={112} color={COLORS.ink} hiColor={COLORS.accent} appearAt={textAt + 4} stagger={3} />
        </div>
      </At>
    </AbsoluteFill>
  );
};
