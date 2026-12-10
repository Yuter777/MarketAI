import React from 'react';
import { Composition } from 'remotion';
import { VIDEO } from './config';
import { Promo } from './Promo';
import { TOTAL_FRAMES } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="BuraPromo" component={Promo} durationInFrames={TOTAL_FRAMES} fps={VIDEO.fps} width={VIDEO.width} height={VIDEO.height} />
);
