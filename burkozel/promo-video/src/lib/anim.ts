import { Easing, interpolate, spring, type SpringConfig } from 'remotion';
import { VIDEO } from '../config';

export const FPS = VIDEO.fps;

/** Seconds → frames. */
export const sec = (s: number) => Math.round(s * FPS);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** A spring that starts at frame `at` (0 → 1, may overshoot). */
export function pop(frame: number, at: number, config: Partial<SpringConfig> = {}, durationInFrames?: number) {
  return spring({
    frame: frame - at,
    fps: FPS,
    config: { damping: 12, stiffness: 160, mass: 0.7, ...config },
    durationInFrames,
  });
}

/** 0 → 1 between two frames, eased. */
export function ease(frame: number, from: number, to: number, easing: (t: number) => number = Easing.out(Easing.cubic)) {
  return interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });
}

/** A short decaying shake starting at frame `at`. */
export function shake(frame: number, at: number, amp: number, dur = 18) {
  const t = frame - at;
  if (t < 0 || t > dur) return { x: 0, y: 0 };
  const k = 1 - t / dur;
  const d = amp * k * k;
  return { x: Math.sin(t * 2.9) * d, y: Math.cos(t * 3.7) * d * 0.8 };
}

/** A card's place on screen. */
export type Pose = { x: number; y: number; rot: number; w: number; faceUp: number; lift?: number };

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    rot: lerp(a.rot, b.rot, t),
    w: lerp(a.w, b.w, t),
    faceUp: lerp(a.faceUp, b.faceUp, clamp01(t)),
    lift: lerp(a.lift ?? 0, b.lift ?? 0, t),
  };
}

/** A card flying from `a` to `b`, starting at `at`, taking `dur` frames; lifted off the table on the way. */
export function fly(frame: number, at: number, dur: number, a: Pose, b: Pose, config: Partial<SpringConfig> = {}): Pose {
  if (frame <= at) return a;
  const t = spring({ frame: frame - at, fps: FPS, config: { damping: 18, stiffness: 140, mass: 0.8, ...config }, durationInFrames: dur });
  const p = mixPose(a, b, t);
  const air = Math.sin(Math.PI * clamp01(t));
  return { ...p, lift: Math.max(p.lift ?? 0, air), w: p.w * (1 + 0.08 * air) };
}
