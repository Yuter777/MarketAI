import '@fontsource-variable/rubik';
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { BENEFIT_SAMPLE } from '../lib/samples';
import { FONT } from '../theme';

/**
 * Holds the video until the game's font (Rubik) is loaded, so text
 * is measured and drawn with the right letters from the very first frame.
 */
export const FontGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [handle] = useState(() => delayRender('Shriftlar yuklanmoqda'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sample = BENEFIT_SAMPLE;
    Promise.all([
      document.fonts.load(`900 100px "${FONT}"`, sample),
      document.fonts.load(`800 100px "${FONT}"`, sample),
      document.fonts.load(`700 100px "${FONT}"`, sample),
    ])
      .catch((e) => console.warn('font load', e))
      .finally(() => setReady(true));
  }, []);
  // after the scenes have mounted (their images register their own waits first)
  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);
  return ready ? <>{children}</> : null;
};
