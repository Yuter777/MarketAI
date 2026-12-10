import React from 'react';
import { AbsoluteFill, staticFile } from 'remotion';
import { COLORS, S } from '../theme';

/**
 * The game table: flat blue cloth with a fine diagonal weave and the game's grain texture
 * (src/ui/theme.ts: CLOTH_BG + NOISE_BG), plus a soft light in the middle.
 */
export const Felt: React.FC<{ color?: string }> = ({ color = COLORS.felt }) => {
  const a = 1 * S;
  const b = 4 * S;
  return (
    <AbsoluteFill style={{ backgroundColor: color }}>
      <AbsoluteFill
        style={{
          backgroundImage: [
            `repeating-linear-gradient(45deg, rgba(255,255,255,0.025) 0 ${a}px, transparent ${a}px ${b}px)`,
            `repeating-linear-gradient(-45deg, rgba(0,0,0,0.035) 0 ${a}px, transparent ${a}px ${b}px)`,
          ].join(','),
        }}
      />
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile('textures/noise.png')})`, backgroundSize: `${128 * S}px` }} />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 46%, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 70%), radial-gradient(ellipse 120% 90% at 50% 50%, rgba(0,0,0,0) 55%, rgba(10,25,45,0.35) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
