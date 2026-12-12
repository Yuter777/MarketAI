import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Emoji } from '../components/Emoji';
import { At, PlayingCard } from '../components/PlayingCard';
import { BEATS, TEXTS } from '../config';
import { clamp01, ease, pop, sec } from '../lib/anim';
import { cardId } from '../lib/cards';
import { COLORS, FONT_STACK, WHITE_PANEL } from '../theme';

const PANEL_W = 880;
const TEXT_SIZE = 76;

/** 5. BENEFITS: white bars slide in one after another, each with a check mark. */
export const Benefits: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = frame / 30;

  return (
    <AbsoluteFill>
      {/* two big cards floating at the edges, like the app icon's aces */}
      <At x={150 + Math.sin(drift) * 10} y={430 + Math.cos(drift * 0.8) * 12} rot={-18 + drift * 2} z={1} scale={pop(frame, 0, { damping: 14 })}>
        <PlayingCard card={cardId('A♥')} width={270} lift={0.4} />
      </At>
      <At x={935 + Math.cos(drift) * 10} y={1500 + Math.sin(drift * 0.9) * 12} rot={16 - drift * 2} z={1} scale={pop(frame, 4, { damping: 14 })}>
        <PlayingCard card={cardId('A♠')} width={270} lift={0.4} />
      </At>

      <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40, zIndex: 10 }}>
        {TEXTS.benefits.map((item, i) => {
          const at = sec(BEATS.benefits.firstIn) + i * sec(BEATS.benefits.gap);
          const p = pop(frame, at, { damping: 13, stiffness: 140, mass: 0.8 });
          const tick = pop(frame, at + 7, { damping: 8, stiffness: 220, mass: 0.6 });
          const shine = ease(frame, at + 12, at + 30);
          return (
            <div
              key={i}
              style={{
                position: 'relative',
                width: PANEL_W,
                minHeight: 156,
                boxSizing: 'border-box',
                padding: '26px 40px',
                borderRadius: 34,
                background: WHITE_PANEL,
                boxShadow: '0 16px 40px rgba(0,0,0,0.38), inset 0 2px 0 rgba(255,255,255,0.9)',
                display: 'flex',
                alignItems: 'center',
                gap: 30,
                overflow: 'hidden',
                transform: `translateX(${(1 - p) * 950}px) rotate(${(1 - p) * 10}deg)`,
                opacity: clamp01(p * 2),
              }}
            >
              <span style={{ fontSize: 96, lineHeight: 1, display: 'inline-block', transform: `scale(${tick})`, flex: 'none' }}>
                <Emoji ch={item.icon} style={{ verticalAlign: 'middle' }} />
              </span>
              <span style={{ fontFamily: FONT_STACK, fontWeight: 800, fontSize: TEXT_SIZE, color: COLORS.ink, lineHeight: 1.05 }}>{item.text}</span>
              {/* a light sweeping across once the bar has landed */}
              {shine > 0 && shine < 1 ? (
                <div
                  style={{
                    position: 'absolute',
                    top: -40,
                    bottom: -40,
                    width: 160,
                    left: -200 + shine * (PANEL_W + 400),
                    transform: 'skewX(-20deg)',
                    background: 'linear-gradient(90deg, rgba(140,210,255,0) 0%, rgba(140,210,255,0.45) 50%, rgba(140,210,255,0) 100%)',
                  }}
                />
              ) : null}
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
