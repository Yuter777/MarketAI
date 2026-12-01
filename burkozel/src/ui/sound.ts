/**
 * Soft, quiet sound effects synthesized with WebAudio — no audio files, nothing
 * to license. Everything runs through a gentle low-pass + compressor so it
 * stays pleasant and low, closer to phone UI sounds than to arcade bleeps.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function audio(): { a: AudioContext; out: AudioNode } | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -24;
      comp.ratio.value = 3;
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 5200;
      master = ctx.createGain();
      master.gain.value = 0.75;
      master.connect(tone).connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return { a: ctx, out: master! };
  } catch {
    return null;
  }
}

/** A sine "bell" partial with a soft attack and a long, smooth decay. */
function bell(freq: number, start: number, dur: number, gain: number, type: OscillatorType = 'sine'): void {
  const au = audio();
  if (!au) return;
  const { a, out } = au;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Marimba-like note: fundamental plus a quickly fading 4th harmonic. */
function mallet(freq: number, start: number, gain: number): void {
  bell(freq, start, 0.55, gain);
  bell(freq * 4, start, 0.08, gain * 0.25);
}

/** Soft "tock" with a falling pitch — a card laid on cloth. */
function tock(start: number, gain: number, from = 420, to = 150): void {
  const au = audio();
  if (!au) return;
  const { a, out } = au;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + 0.07);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.15);
}

/** Muted swish: low-passed noise, for cards sliding. */
function swish(start: number, dur: number, gain: number, cutoff = 1500): void {
  const au = audio();
  if (!au) return;
  const { a, out } = au;
  const t = a.currentTime + start;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.sin((Math.PI * i) / len); // smooth in and out
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(out);
  src.start(t);
}

export type SoundName = 'card' | 'deal' | 'trick' | 'combo' | 'round' | 'win' | 'lose' | 'error' | 'click';

export function playSound(name: SoundName, enabled: boolean): void {
  if (!enabled) return;
  switch (name) {
    case 'click':
      tock(0, 0.05, 900, 600);
      break;
    case 'card':
      swish(0, 0.09, 0.09, 1300);
      tock(0.05, 0.11);
      break;
    case 'deal':
      for (let i = 0; i < 5; i++) swish(i * 0.075, 0.07, 0.06, 1700);
      break;
    case 'trick':
      swish(0, 0.16, 0.06, 900);
      bell(1318.5, 0.08, 0.5, 0.045);
      bell(1975.5, 0.11, 0.45, 0.03);
      break;
    case 'combo':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => mallet(f, i * 0.09, 0.06));
      break;
    case 'round':
      [392, 493.88, 587.33].forEach((f) => bell(f, 0, 0.9, 0.03));
      break;
    case 'win':
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => mallet(f, i * 0.11, 0.065));
      break;
    case 'lose':
      [392, 329.63, 261.63].forEach((f, i) => mallet(f, i * 0.16, 0.05));
      break;
    case 'error':
      tock(0, 0.12, 200, 110);
      break;
  }
}
