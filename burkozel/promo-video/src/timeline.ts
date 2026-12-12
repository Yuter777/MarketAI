import { SCENES, TRANSITION_SECONDS } from './config';
import { sec } from './lib/anim';

export type SceneId = keyof typeof SCENES;
export const ORDER: SceneId[] = ['hook', 'deal', 'play', 'bura', 'benefits', 'cta'];

/** Checks config.SCENES: each scene must start where the previous one ended. */
function check() {
  ORDER.forEach((id, i) => {
    const s = SCENES[id];
    if (s.end <= s.start) throw new Error(`config.ts: "${id}" sahnasining oxiri (end) boshidan (start) keyin bo'lishi kerak`);
    if (i > 0 && s.start !== SCENES[ORDER[i - 1]].end) {
      throw new Error(`config.ts: "${id}" sahnasi ${SCENES[ORDER[i - 1]].end} soniyada boshlanishi kerak (oldingisi shu yerda tugaydi)`);
    }
  });
}
check();

export const TRANSITION_FRAMES = sec(TRANSITION_SECONDS);
export const TOTAL_FRAMES = sec(SCENES[ORDER[ORDER.length - 1]].end);

/** Frames each scene is on screen; all but the last also stay during the fade into the next one. */
export const sceneFrames = (id: SceneId, i: number) => {
  const len = sec(SCENES[id].end) - sec(SCENES[id].start);
  return i < ORDER.length - 1 ? len + TRANSITION_FRAMES : len;
};
