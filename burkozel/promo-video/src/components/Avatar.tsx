import React from 'react';
import { Img, staticFile } from 'remotion';
import { FONT_STACK } from '../theme';

/** A player's square picture with the name along the bottom, as on the game table. */
export const Avatar: React.FC<{ n: number; size: number; name?: string; ring?: string }> = ({ n, size, name, ring }) => (
  <div
    style={{
      position: 'relative',
      width: size,
      height: size,
      borderRadius: '12%',
      background: '#fff',
      overflow: 'hidden',
      boxShadow: `${ring ? `0 0 0 ${size * 0.045}px ${ring}, ` : ''}0 ${size * 0.04}px ${size * 0.12}px rgba(0,0,0,0.35)`,
    }}
  >
    <Img src={staticFile(`avatars/av-${String(n).padStart(2, '0')}.svg`)} style={{ width: size, height: size, display: 'block' }} />
    {name ? (
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: `${size * 0.03}px 0 ${size * 0.04}px`,
          textAlign: 'center',
          fontFamily: FONT_STACK,
          fontWeight: 700,
          fontSize: size * 0.17,
          color: '#fff',
          textShadow: '0 1px 3px rgba(0,0,0,0.9)',
          background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.45) 100%)',
        }}
      >
        {name}
      </div>
    ) : null}
  </div>
);
