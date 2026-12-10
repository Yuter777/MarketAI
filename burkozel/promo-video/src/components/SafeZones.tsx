import React from 'react';
import { AbsoluteFill } from 'remotion';

/** Studio helper (DEBUG.showSafeZones): where Instagram draws its own buttons over the video. */
export const SafeZones: React.FC = () => {
  const band: React.CSSProperties = { position: 'absolute', left: 0, right: 0, height: 250, background: 'rgba(255,0,0,0.28)', color: '#fff', font: '700 36px sans-serif', display: 'grid', placeItems: 'center' };
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 1000 }}>
      <div style={{ ...band, top: 0 }}>Instagram: matn qo'ymang</div>
      <div style={{ ...band, bottom: 0 }}>Instagram: matn qo'ymang</div>
      <div style={{ position: 'absolute', right: 0, top: 1000, width: 130, height: 670, background: 'rgba(255,140,0,0.3)' }} />
    </AbsoluteFill>
  );
};
