/**
 * Tiny synthesized sound effects (WebAudio) — no audio files, nothing to license.
 */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(start: number, dur: number, freq: number, gain = 0.25): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 0.9;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export type SoundName = 'card' | 'deal' | 'trick' | 'combo' | 'round' | 'win' | 'lose' | 'error' | 'click';

export function playSound(name: SoundName, enabled: boolean): void {
  if (!enabled) return;
  switch (name) {
    case 'card':
      noise(0, 0.07, 2400, 0.35);
      break;
    case 'deal':
      for (let i = 0; i < 4; i++) noise(i * 0.06, 0.05, 2800, 0.25);
      break;
    case 'click':
      tone(880, 0, 0.05, 'triangle', 0.05);
      break;
    case 'trick':
      noise(0, 0.12, 1200, 0.3);
      tone(660, 0.05, 0.12, 'triangle', 0.06);
      break;
    case 'combo':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle', 0.09));
      break;
    case 'round':
      [392, 494, 587].forEach((f) => tone(f, 0, 0.5, 'sine', 0.06));
      break;
    case 'win':
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle', 0.09));
      break;
    case 'lose':
      [392, 349, 311, 262].forEach((f, i) => tone(f, i * 0.16, 0.35, 'sine', 0.08));
      break;
    case 'error':
      tone(140, 0, 0.18, 'sawtooth', 0.05);
      break;
  }
}
