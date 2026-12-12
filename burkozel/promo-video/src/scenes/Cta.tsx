import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { At } from '../components/PlayingCard';
import { BEATS, TEXTS } from '../config';
import { clamp01, ease, lerp, pop, sec } from '../lib/anim';
import { fitSize } from '../lib/fit';
import { COLORS, FONT_STACK, TABLE_GRADIENT, TEXT_SHADOW } from '../theme';

const ICON = 380;
const PULSE = 26; // frames per button pulse
const BTN_FONT = 68;
const BTN_TEXT_W = 600; // keeps the button clear of Instagram's buttons on the right

/** One line if it fits, otherwise two lines of about the same length. */
function buttonLines(text: string): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length < 2 || fitSize(text, BTN_TEXT_W, 800, BTN_FONT) >= BTN_FONT) return [text];
  let best = [text];
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = [a, b];
    }
  }
  return best;
}

/** 6. CTA: the app icon and name, a pulsing "download" button and the Instagram name. */
export const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const b = BEATS.cta;
  const iconAt = sec(b.iconIn);
  const nameAt = sec(b.nameIn);
  const btnAt = sec(b.buttonIn);
  const userAt = sec(b.usernameIn);

  const icon = pop(frame, iconAt, { damping: 10, stiffness: 150, mass: 0.8 });
  const float = Math.sin(frame / 14) * 10;
  const name = pop(frame, nameAt, { damping: 13, stiffness: 150 });
  const btn = pop(frame, btnAt, { damping: 11, stiffness: 170 });
  const beat = frame > btnAt + 12 ? (frame - btnAt - 12) % PULSE : -1;
  const pulse = beat >= 0 ? 1 + 0.05 * Math.sin((beat / PULSE) * Math.PI) : 1;
  const ring = beat >= 0 ? beat / PULSE : 0;
  const user = ease(frame, userAt, userAt + 12);

  const btnText = TEXTS.cta.button;
  const btnLines = buttonLines(btnText);
  const btnSize = Math.min(...btnLines.map((l) => fitSize(l, BTN_TEXT_W, 800, BTN_FONT)));
  const handle = `@${TEXTS.cta.username.replace(/^@/, '')}`;

  return (
    <AbsoluteFill style={{ background: TABLE_GRADIENT }}>
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile('textures/noise.png')})`, backgroundSize: '352px' }} />

      {/* slow rays and a soft light behind the icon */}
      <At x={540} y={700} rot={frame * 0.35} opacity={0.5 * clamp01(icon)}>
        <div
          style={{
            width: 1600,
            height: 1600,
            borderRadius: '50%',
            background: 'repeating-conic-gradient(rgba(255,255,255,0.16) 0deg 8deg, rgba(255,255,255,0) 8deg 20deg)',
            WebkitMaskImage: 'radial-gradient(circle, #000 15%, rgba(0,0,0,0) 65%)',
            maskImage: 'radial-gradient(circle, #000 15%, rgba(0,0,0,0) 65%)',
          }}
        />
      </At>
      <At x={540} y={700} scale={clamp01(icon) * (1 + 0.06 * Math.sin(frame / 10))}>
        <div style={{ width: 760, height: 760, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0) 65%)' }} />
      </At>

      {/* the app icon */}
      <At x={540} y={700 + float} scale={icon} rot={lerp(-16, 0, clamp01(icon))}>
        <Img
          src={staticFile('icon.png')}
          style={{ width: ICON, height: ICON, display: 'block', borderRadius: ICON * 0.22, boxShadow: '0 30px 60px rgba(0,0,0,0.45), 0 0 0 4px rgba(255,255,255,0.35)' }}
        />
      </At>

      {/* name and tagline */}
      <At x={540} y={lerp(1060, 995, name)} opacity={clamp01(name * 1.5)}>
        <div style={{ fontFamily: FONT_STACK, fontWeight: 900, fontSize: 170, lineHeight: 1, color: '#fff', textShadow: TEXT_SHADOW, letterSpacing: 1 }}>{TEXTS.cta.appName}</div>
      </At>
      {TEXTS.cta.tagline ? (
        <At x={540} y={lerp(1140, 1102, name)} opacity={clamp01(name * 1.5) * 0.9}>
          <div style={{ fontFamily: FONT_STACK, fontWeight: 700, fontSize: 58, color: '#fff', textShadow: '0 3px 12px rgba(0,0,0,0.35)', whiteSpace: 'nowrap' }}>{TEXTS.cta.tagline}</div>
        </At>
      ) : null}

      {/* the download button: white with red words, like the game's action button; it pulses */}
      <At x={540} y={1300} scale={btn * pulse}>
        <div style={{ position: 'relative', width: 'max-content' }}>
          {beat >= 0 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 40,
                border: '6px solid rgba(255,255,255,0.9)',
                transform: `scale(${1 + ring * 0.22}, ${1 + ring * 0.6})`,
                opacity: 1 - ring,
              }}
            />
          ) : null}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 30,
              padding: '30px 56px',
              minHeight: 150,
              boxSizing: 'border-box',
              borderRadius: 40,
              background: 'linear-gradient(180deg, #ffffff 0%, #f1f1f1 100%)',
              boxShadow: '0 3px 0 rgba(255,255,255,0.9) inset, 0 16px 40px rgba(0,0,0,0.4), 0 0 0 2px rgba(0,0,0,0.06)',
              fontFamily: FONT_STACK,
              fontWeight: 800,
              fontSize: btnSize,
              color: COLORS.accent,
            }}
          >
            <svg width={btnSize * 1.25} height={btnSize * 1.25} viewBox="0 0 24 24" style={{ flex: 'none' }}>
              <circle cx="12" cy="12" r="12" fill={COLORS.accent} />
              <path d="M9.5 7.2v9.6L17 12z" fill="#fff" />
            </svg>
            <span style={{ lineHeight: 1.08, textAlign: 'center', whiteSpace: 'nowrap' }}>
              {btnLines.map((l, i) => (
                <div key={i}>{l}</div>
              ))}
            </span>
          </div>
        </div>
      </At>

      {/* Instagram name */}
      <At x={540} y={lerp(1590, 1560, user)} opacity={user}>
        <div style={{ fontFamily: FONT_STACK, fontWeight: 800, fontSize: 60, color: '#fff', textShadow: '0 3px 12px rgba(0,0,0,0.4)', whiteSpace: 'nowrap' }}>{handle}</div>
      </At>
    </AbsoluteFill>
  );
};
