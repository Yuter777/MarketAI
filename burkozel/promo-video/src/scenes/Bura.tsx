import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { Confetti } from '../components/Confetti';
import { At, PlayingCard } from '../components/PlayingCard';
import { RichText } from '../components/RichText';
import { BEATS, CARDS, TEXTS } from '../config';
import { clamp01, ease, fly, pop, sec, shake, type Pose } from '../lib/anim';
import { cardId } from '../lib/cards';
import { fitSize } from '../lib/fit';
import { COLORS, FONT_STACK, WHITE_PANEL } from '../theme';

const CENTER = { x: 540, y: 800 };

/** 4. BURA: four trumps turn over one by one — and "BURA!" explodes with a glow and confetti. */
export const Bura: React.FC = () => {
  const frame = useCurrentFrame();
  const b = BEATS.bura;
  const dealAt = sec(b.dealFrom);
  const flipAt = sec(b.flipFrom);
  const boom = sec(b.boomAt);
  const subAt = sec(b.subtitleIn);

  // build-up: the fan opens and trembles before the boom
  const charge = ease(frame, boom - 14, boom);
  const tremble = frame < boom ? charge * 5 : 0;
  const hit = shake(frame, boom, 30, 24);
  const jx = hit.x + Math.sin(frame * 2.3) * tremble;
  const jy = hit.y + Math.cos(frame * 2.9) * tremble;

  const title = pop(frame, boom, { damping: 8, stiffness: 170, mass: 0.8 });
  const breathe = frame > boom + 20 ? 1 + 0.03 * Math.sin((frame - boom) / 5) : 1;
  const titleSize = fitSize(TEXTS.bura.title, 760, 900, 250);
  const glow = clamp01(pop(frame, boom, { damping: 20, stiffness: 90 }));
  const flash = frame < boom ? 0 : interpolate(frame, [boom, boom + 10], [0.75, 0], { extrapolateRight: 'clamp' });
  const sub = pop(frame, subAt, { damping: 12, stiffness: 160 });

  return (
    <AbsoluteFill style={{ transform: `translate(${jx}px, ${jy}px) scale(${1 + charge * 0.03})` }}>
      {/* light behind the word: turning rays and a warm glow */}
      {frame >= boom ? (
        <>
          <At x={CENTER.x} y={CENTER.y} z={1} rot={(frame - boom) * 0.7} scale={0.5 + glow * 0.7} opacity={0.55 * glow}>
            <div
              style={{
                width: 1700,
                height: 1700,
                borderRadius: '50%',
                background: 'repeating-conic-gradient(rgba(255,240,160,0.55) 0deg 9deg, rgba(255,240,160,0) 9deg 22deg)',
                WebkitMaskImage: 'radial-gradient(circle, #000 18%, rgba(0,0,0,0) 68%)',
                maskImage: 'radial-gradient(circle, #000 18%, rgba(0,0,0,0) 68%)',
              }}
            />
          </At>
          <At x={CENTER.x} y={CENTER.y} z={2} scale={glow * (1 + 0.05 * Math.sin((frame - boom) / 6))}>
            <div style={{ width: 1100, height: 1100, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,226,90,0.85) 0%, rgba(255,170,40,0.35) 35%, rgba(255,140,0,0) 68%)' }} />
          </At>
          {[0, 7].map((d) => {
            const r = ease(frame, boom + d, boom + d + 26);
            if (r <= 0 || r >= 1) return null;
            return (
              <At key={d} x={CENTER.x} y={CENTER.y} z={3}>
                <div
                  style={{
                    width: 2300,
                    height: 2300,
                    borderRadius: '50%',
                    border: `${interpolate(r, [0, 1], [26, 3]) / (0.05 + r * 0.95)}px solid rgba(255,246,200,0.95)`,
                    transform: `scale(${0.05 + r * 0.95})`,
                    opacity: 1 - r,
                  }}
                />
              </At>
            );
          })}
        </>
      ) : null}

      {/* the four trumps */}
      {CARDS.bura.map((name, i) => {
        const c = i - 1.5;
        const spread = 186 + charge * 14;
        const rest: Pose = { x: 540 + c * spread, y: 1330 + c * c * 12 - charge * 26, rot: c * 6, w: 238, faceUp: 0 };
        let p = fly(frame, dealAt + i * 3, 12, { x: -220, y: 1150, rot: -40, w: 238, faceUp: 0 }, rest);
        const fAt = flipAt + i * 5;
        const face = ease(frame, fAt, fAt + 9);
        p = { ...p, faceUp: face };
        const reveal = frame >= fAt + 5 ? Math.max(0.35, 1 - (frame - fAt - 5) / 18) : 0;
        const after = frame >= boom ? 0.75 + 0.25 * Math.sin((frame - boom) / 4 + i) : reveal;
        const bounce = frame >= boom ? -36 * Math.exp(-(frame - boom) / 6) * Math.abs(Math.cos((frame - boom) / 2.2)) : 0;
        return (
          <At key={i} x={p.x} y={p.y + bounce} rot={p.rot} z={20 + i} scale={1 + Math.sin(Math.PI * face) * 0.08}>
            <PlayingCard card={cardId(name)} width={p.w} faceUp={p.faceUp} lift={p.lift} glow={COLORS.gold} glowStrength={after} />
          </At>
        );
      })}

      {/* BURA! */}
      {frame >= boom ? (
        <At x={CENTER.x} y={CENTER.y} z={50} scale={title * breathe} rot={(1 - Math.min(1, title)) * -14} opacity={clamp01(title * 3)}>
          <div style={{ position: 'relative', fontFamily: FONT_STACK, fontWeight: 900, fontSize: titleSize, lineHeight: 1, whiteSpace: 'nowrap', letterSpacing: 2 }}>
            <span
              style={{
                position: 'absolute',
                inset: 0,
                color: '#8a1424',
                WebkitTextStroke: `${titleSize * 0.09}px #8a1424`,
                textShadow: `0 ${titleSize * 0.05}px 0 #5e0b17, 0 ${titleSize * 0.08}px ${titleSize * 0.15}px rgba(0,0,0,0.5)`,
              }}
            >
              {TEXTS.bura.title}
            </span>
            <span
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #fffbe0 0%, #fff07a 30%, #f5c518 62%, #e09100 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                filter: 'drop-shadow(0 0 28px rgba(255,225,90,0.85))',
              }}
            >
              {TEXTS.bura.title}
            </span>
          </div>
        </At>
      ) : null}

      <Confetti at={boom} x={CENTER.x} y={CENTER.y} count={150} />
      <Confetti at={boom + 8} x={CENTER.x} y={CENTER.y + 40} count={70} seed="bura-2" />

      {frame >= subAt ? (
        <At x={540} y={1052} z={60} scale={sub}>
          <div style={{ padding: '22px 40px 26px', borderRadius: 32, background: WHITE_PANEL, boxShadow: '0 14px 36px rgba(0,0,0,0.4)', whiteSpace: 'nowrap' }}>
            <RichText text={TEXTS.bura.subtitle} size={fitSize(TEXTS.bura.subtitle, 820, 900, 66)} color={COLORS.ink} hiColor={COLORS.accent} />
          </div>
        </At>
      ) : null}

      <AbsoluteFill style={{ background: '#fffbe6', opacity: flash, zIndex: 80 }} />
    </AbsoluteFill>
  );
};
