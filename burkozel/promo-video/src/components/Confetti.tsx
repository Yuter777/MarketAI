import React, { useMemo } from 'react';
import { random, useCurrentFrame } from 'remotion';
import { FPS } from '../lib/anim';
import { COLORS } from '../theme';

const PALETTE = [COLORS.accent, COLORS.gold, '#ffffff', COLORS.green, '#5ec8ff', '#ff6f91'];

/** A confetti burst from (x, y) at frame `at`: pieces fly up and out, then flutter down. */
export const Confetti: React.FC<{ at: number; x: number; y: number; count?: number; seed?: string }> = ({ at, x, y, count = 140, seed = 'bura' }) => {
  const frame = useCurrentFrame();
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (k: string) => random(`${seed}-${i}-${k}`);
        const angle = -Math.PI / 2 + (r('a') - 0.5) * Math.PI * 1.7;
        const speed = 900 + r('s') * 1700;
        return {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: 16 + r('w') * 18,
          round: r('r') < 0.25,
          color: PALETTE[Math.floor(r('c') * PALETTE.length)],
          spin: (r('p') - 0.5) * 1400,
          flutter: 2 + r('f') * 5,
          life: 1.8 + r('l') * 1.4,
          delay: r('d') * 0.08,
        };
      }),
    [count, seed],
  );
  const t0 = (frame - at) / FPS;
  if (t0 < 0) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {pieces.map((p, i) => {
        const t = t0 - p.delay;
        if (t < 0 || t > p.life) return null;
        const drag = Math.exp(-1.6 * t);
        const px = x + (p.vx * (1 - drag)) / 1.6 + Math.sin(t * p.flutter) * 22;
        const py = y + (p.vy * (1 - drag)) / 1.6 + 0.5 * 1500 * t * t;
        const fade = t > p.life * 0.7 ? 1 - (t - p.life * 0.7) / (p.life * 0.3) : 1;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: px,
              top: py,
              width: p.w,
              height: p.round ? p.w : p.w * 0.55,
              borderRadius: p.round ? '50%' : 3,
              background: p.color,
              opacity: fade,
              transform: `translate(-50%, -50%) rotate(${p.spin * t}deg) scaleY(${Math.cos(t * p.flutter * 2)})`,
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            }}
          />
        );
      })}
    </div>
  );
};
