import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { At, PlayingCard } from '../components/PlayingCard';
import { RichText } from '../components/RichText';
import { Deck, DeckCount, Label, Opponent, Trump } from '../components/TableBits';
import { BEATS, CARDS, TEXTS } from '../config';
import { handSlot, oppSlot, TABLE } from '../layout';
import { clamp01, ease, fly, mixPose, pop, sec, shake, type Pose } from '../lib/anim';
import { cardId, cardPoints } from '../lib/cards';
import { COLORS, FONT_STACK, TEXT_SHADOW, WHITE_PANEL } from '../theme';

/** Where a card of a fanned hand is, when cards leave the hand one by one (the rest close up). */
function fanned(frame: number, card: number, order: number[], leaves: { card: number; at: number }[], slot: (i: number, n: number) => Pose): Pose {
  let pose = slot(order.indexOf(card), order.length);
  let left = order;
  for (const ev of leaves) {
    left = left.filter((c) => c !== ev.card);
    if (!left.includes(card)) break;
    pose = mixPose(pose, slot(left.indexOf(card), left.length), pop(frame, ev.at, { damping: 16, stiffness: 120 }));
  }
  return pose;
}

/** 3. PLAY: the opponent leads, you beat it, take the trick — and the points count up. */
export const Play: React.FC = () => {
  const frame = useCurrentFrame();
  const beats = BEATS.play.tricks;
  const tricks = CARDS.tricks.map((t, k) => ({
    ...t,
    lead: sec(beats[k].lead),
    beat: sec(beats[k].beat),
    take: sec(beats[k].take),
    points: cardPoints(t.opponent) + cardPoints(t.you),
    youIndex: CARDS.hand.indexOf(t.you as (typeof CARDS.hand)[number]),
    oppIndex: 3 - k, // the opponent plays from the right
  }));

  const handOrder = [0, 1, 2, 3];
  const myLeaves = tricks.map((t) => ({ card: t.youIndex, at: t.beat + 3 }));
  const oppLeaves = tricks.map((t) => ({ card: t.oppIndex, at: t.lead + 2 }));

  const trickA: Pose = { x: TABLE.trickA.x, y: TABLE.trickA.y, rot: -7, w: TABLE.trickW, faceUp: 1 };
  const trickB: Pose = { x: TABLE.trickB.x, y: TABLE.trickB.y, rot: 9, w: TABLE.trickW, faceUp: 1 };
  const pileOf = (k: number): Pose => ({ x: TABLE.pile.x, y: TABLE.pile.y + k * -6, rot: 84 + k * 7, w: TABLE.pile.w, faceUp: 0 });

  // points: each taken trick adds its cards' points
  const score = tricks.reduce((sum, t) => sum + t.points * ease(frame, t.take + 10, t.take + 28), 0);
  const shown = Math.round(score);
  const won = shown >= 31;
  const counting = tricks.some((t) => frame >= t.take + 10 && frame <= t.take + 30);
  const scoreBump = counting ? 1 + 0.08 * Math.abs(Math.sin(frame * 0.9)) : 1;
  const scoreIn = pop(frame, 6);

  let jolt = { x: 0, y: 0 };
  for (const t of tricks) {
    const s = shake(frame, t.beat + 11, 14, 16);
    jolt = { x: jolt.x + s.x, y: jolt.y + s.y };
  }

  const taken = tricks.filter((t) => frame >= t.take + 15).length;

  return (
    <AbsoluteFill style={{ transform: `translate(${jolt.x}px, ${jolt.y}px)` }}>
      <Opponent />
      <Trump />
      <Deck />
      <DeckCount n={28} />

      {TEXTS.play.caption ? (
        <At x={540} y={660} z={5}>
          <RichText
            text={TEXTS.play.caption}
            size={62}
            color="#fff"
            hiColor={COLORS.gold}
            appearAt={sec(BEATS.play.captionIn)}
            stagger={2}
            style={{ width: 800, textShadow: TEXT_SHADOW }}
          />
        </At>
      ) : null}

      {/* the opponent's cards */}
      {handOrder.map((i) => {
        const t = tricks.find((x) => x.oppIndex === i);
        const rest = fanned(frame, i, handOrder, oppLeaves, oppSlot);
        let p = rest;
        let card = null as number | null;
        if (t && frame >= t.lead) {
          card = cardId(t.opponent);
          p = fly(frame, t.lead, 16, rest, trickA);
          if (frame >= t.take) p = fly(frame, t.take, 15, trickA, pileOf(tricks.indexOf(t)));
          if (frame >= t.take + 15) return null;
        }
        return (
          <At key={`o${i}`} x={p.x} y={p.y} rot={p.rot} z={t && frame >= t.lead ? 50 : 30 + i}>
            <PlayingCard card={card} width={p.w} faceUp={p.faceUp} lift={p.lift} />
          </At>
        );
      })}

      {/* the taken tricks */}
      {Array.from({ length: taken * 2 }, (_, k) => {
        const p = pileOf(Math.floor(k / 2));
        return (
          <At key={`p${k}`} x={p.x + (k % 2) * 4} y={p.y - (k % 2) * 3} rot={p.rot + (k % 2) * 5} z={20}>
            <PlayingCard card={null} width={p.w} faceUp={0} />
          </At>
        );
      })}

      {/* your hand */}
      {handOrder.map((i) => {
        const t = tricks.find((x) => x.youIndex === i);
        let p = fanned(frame, i, handOrder, myLeaves, handSlot);
        let glow = 0;
        if (t) {
          const pick = ease(frame, t.beat - 9, t.beat - 3);
          glow = pick;
          const picked = { ...p, y: p.y - 56 * pick };
          p = picked;
          if (frame >= t.beat) {
            p = fly(frame, t.beat, 12, picked, trickB, { damping: 20, stiffness: 190 });
            glow = Math.max(0, 1 - (frame - t.beat) / 14);
          }
          if (frame >= t.take) p = fly(frame, t.take, 15, trickB, pileOf(tricks.indexOf(t)));
          if (frame >= t.take + 15) return null;
        }
        return (
          <At key={`m${i}`} x={p.x} y={p.y} rot={p.rot} z={t && frame >= t.beat ? 55 : 60 + i}>
            <PlayingCard card={cardId(CARDS.hand[i])} width={p.w} faceUp={p.faceUp} lift={p.lift} glow={COLORS.selected} glowStrength={glow} />
          </At>
        );
      })}

      {/* the hit: a flash ring and a stamp-like label */}
      {tricks.map((t, k) => {
        const hit = t.beat + 11;
        if (frame < hit || frame > t.take + 6) return null;
        const ring = ease(frame, hit, hit + 16);
        const stamp = pop(frame, hit, { damping: 9, stiffness: 220, mass: 0.6 });
        const out = 1 - ease(frame, t.take - 2, t.take + 6);
        const isTrump = t.you.slice(-1) === CARDS.trump.slice(-1);
        return (
          <React.Fragment key={`h${k}`}>
            <At x={TABLE.trickB.x - 40} y={TABLE.trickB.y - 10} z={70}>
              <div
                style={{
                  width: 520,
                  height: 520,
                  borderRadius: '50%',
                  border: `${interpolate(ring, [0, 1], [30, 2])}px solid ${isTrump ? COLORS.gold : '#ffffff'}`,
                  transform: `scale(${0.2 + ring})`,
                  opacity: 1 - ring,
                }}
              />
            </At>
            <At x={540} y={TABLE.trickA.y + 10} rot={-8} scale={stamp} z={90} opacity={out}>
              <Label text={t.label} size={70} />
            </At>
          </React.Fragment>
        );
      })}

      {/* points */}
      <At x={TABLE.score.x} y={TABLE.score.y} scale={scoreIn * scoreBump} z={95}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 18,
            padding: '14px 40px 18px',
            borderRadius: 30,
            background: WHITE_PANEL,
            boxShadow: `0 12px 30px rgba(0,0,0,0.35)${won ? ', 0 0 0 5px #7ed321, 0 0 40px 8px rgba(126,211,33,0.7)' : ''}`,
            fontFamily: FONT_STACK,
          }}
        >
          <span style={{ fontWeight: 900, fontSize: 96, lineHeight: 1, color: won ? '#3c9a12' : COLORS.ink, fontVariantNumeric: 'tabular-nums' }}>{shown}</span>
          <span style={{ fontWeight: 700, fontSize: 46, color: '#5d6673' }}>{TEXTS.play.scoreLabel}</span>
        </div>
      </At>

      {/* "+15" floating up from the score */}
      {tricks.map((t, k) => {
        const s = t.take + 10;
        if (frame < s || frame > s + 34) return null;
        const u = ease(frame, s, s + 34);
        return (
          <At key={`plus${k}`} x={TABLE.score.x + 230} y={TABLE.score.y - 70 - u * 90} z={96} opacity={1 - clamp01((u - 0.6) / 0.4)} scale={pop(frame, s, { damping: 10 })}>
            <div style={{ fontFamily: FONT_STACK, fontWeight: 900, fontSize: 84, color: '#b5f29a', textShadow: '0 4px 12px rgba(0,0,0,0.45)' }}>+{t.points}</div>
          </At>
        );
      })}
    </AbsoluteFill>
  );
};
