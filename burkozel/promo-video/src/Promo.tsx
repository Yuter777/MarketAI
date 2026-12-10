import { fade } from '@remotion/transitions/fade';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Felt } from './components/Felt';
import { FontGate } from './components/FontGate';
import { SafeZones } from './components/SafeZones';
import { SoundEffects } from './components/SoundEffects';
import { DEBUG } from './config';
import { Benefits } from './scenes/Benefits';
import { Bura } from './scenes/Bura';
import { Cta } from './scenes/Cta';
import { Deal } from './scenes/Deal';
import { Hook } from './scenes/Hook';
import { Play } from './scenes/Play';
import { ORDER, sceneFrames, TRANSITION_FRAMES, type SceneId } from './timeline';

const SCENE: Record<SceneId, { name: string; C: React.FC }> = {
  hook: { name: '1. Hook', C: Hook },
  deal: { name: '2. Tarqatish', C: Deal },
  play: { name: "3. O'yin", C: Play },
  bura: { name: '4. BURA!', C: Bura },
  benefits: { name: '5. Afzalliklar', C: Benefits },
  cta: { name: '6. Yuklab oling', C: Cta },
};

/**
 * The whole promo: the game table stays put underneath, the scenes cross-fade over it.
 * Every scene starts at its time in config.SCENES; the previous one fades out during
 * the first TRANSITION_SECONDS of the next.
 */
export const Promo: React.FC = () => {
  const items: React.ReactNode[] = [];
  ORDER.forEach((id, i) => {
    const { name, C } = SCENE[id];
    items.push(
      <TransitionSeries.Sequence key={id} name={name} durationInFrames={sceneFrames(id, i)}>
        <C />
      </TransitionSeries.Sequence>,
    );
    if (i < ORDER.length - 1) {
      items.push(<TransitionSeries.Transition key={`${id}-fade`} presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })} />);
    }
  });
  return (
    <AbsoluteFill style={{ backgroundColor: '#2b4f7c', overflow: 'hidden' }}>
      <Felt />
      <FontGate>
        <TransitionSeries>{items}</TransitionSeries>
      </FontGate>
      <SoundEffects />
      {DEBUG.showSafeZones ? <SafeZones /> : null}
    </AbsoluteFill>
  );
};
