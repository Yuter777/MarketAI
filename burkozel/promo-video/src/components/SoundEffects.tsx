import { getStaticFiles } from '@remotion/studio';
import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import { SCENES, SFX } from '../config';
import { sec } from '../lib/anim';

/**
 * Optional card sounds: every cue in config.SFX whose file is in public/sfx/ is played;
 * missing files are simply skipped, so the video renders with or without them.
 */
export const SoundEffects: React.FC = () => {
  if (!SFX.enabled) return null;
  const have = new Set(getStaticFiles().map((f) => f.name.replace(/\\/g, '/')));
  return (
    <>
      {SFX.cues
        .filter((c) => have.has(c.file))
        .map((c, i) => (
          <Sequence key={i} from={sec(SCENES[c.scene].start + c.at)} layout="none" name={`Ovoz: ${c.file}`}>
            <Audio src={staticFile(c.file)} volume={c.volume ?? SFX.volume} />
          </Sequence>
        ))}
    </>
  );
};
