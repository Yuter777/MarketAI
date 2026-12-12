import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { At, PlayingCard } from '../components/PlayingCard';
import { RichText } from '../components/RichText';
import { Deck, DeckCount, Label, Opponent } from '../components/TableBits';
import { BEATS, CARDS, TEXTS } from '../config';
import { deckPose, handSlot, oppSlot, TABLE } from '../layout';
import { clamp01, ease, fly, lerp, pop, sec, type Pose } from '../lib/anim';
import { cardId } from '../lib/cards';
import { COLORS, WHITE_PANEL } from '../theme';

/** 2. DEAL: four cards each from the deck, the trump is turned over, your cards turn face up. */
export const Deal: React.FC = () => {
  const frame = useCurrentFrame();
  const b = BEATS.deal;
  const dealAt = (k: number) => sec(b.dealFrom) + k * sec(b.dealGap);
  const trumpAt = sec(b.trumpAt);
  const revealAt = sec(b.revealAt);
  const textAt = sec(b.textIn);

  const deckIn = pop(frame, 0, { damping: 16, stiffness: 120 });
  const dealt = [0, 1, 2, 3, 4, 5, 6, 7].filter((k) => frame >= dealAt(k)).length;

  // the trump: out of the deck, turned over and sideways, then tucked under the deck
  const tOut = fly(frame, trumpAt, 12, deckPose(), { x: TABLE.trumpOut.x, y: TABLE.trumpOut.y, rot: 90, w: TABLE.deck.w, faceUp: 1 });
  const tIn: Pose = fly(frame, trumpAt + 20, 12, { x: TABLE.trumpOut.x, y: TABLE.trumpOut.y, rot: 90, w: TABLE.deck.w, faceUp: 1 }, { x: TABLE.trump.x, y: TABLE.trump.y, rot: 90, w: TABLE.deck.w, faceUp: 1 });
  const trump = frame < trumpAt + 20 ? tOut : tIn;
  const trumpGlow = frame < trumpAt + 6 ? 0 : Math.max(0, 1 - (frame - trumpAt - 6) / 30);
  const label = pop(frame, trumpAt + 10);

  const panel = pop(frame, textAt, { damping: 12, stiffness: 160 });

  return (
    <AbsoluteFill>
      <Opponent scale={pop(frame, 2)} />

      {frame >= trumpAt ? (
        <At x={trump.x} y={trump.y} rot={trump.rot} z={10}>
          <PlayingCard card={cardId(CARDS.trump)} width={trump.w} faceUp={trump.faceUp} lift={trump.lift} glow={COLORS.gold} glowStrength={trumpGlow} />
        </At>
      ) : null}
      <Deck dx={lerp(-260, 0, deckIn)} />
      <DeckCount n={36 - dealt} opacity={clamp01(deckIn)} />

      {/* opponent gets the even cards, you the odd ones */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        if (frame < dealAt(k)) return null;
        const mine = k % 2 === 1;
        const slot = Math.floor(k / 2);
        const target = mine ? handSlot(slot, 4, 0) : oppSlot(slot, 4);
        const p = fly(frame, dealAt(k), 14, { ...deckPose(), rot: -20 }, target);
        const flipAt = revealAt + slot * 4;
        const faceUp = mine ? ease(frame, flipAt, flipAt + 10) : 0;
        const bump = mine ? Math.sin(Math.PI * faceUp) * 0.06 : 0;
        return (
          <At key={k} x={p.x} y={p.y} rot={p.rot} z={mine ? 60 + slot : 40 + slot} scale={1 + bump}>
            <PlayingCard card={mine ? cardId(CARDS.hand[slot]) : null} width={p.w} faceUp={faceUp} lift={p.lift} />
          </At>
        );
      })}

      {frame >= trumpAt + 10 ? (
        <At x={TABLE.trumpOut.x} y={TABLE.trumpOut.y - 150} z={80} scale={label} opacity={clamp01(label * 2)}>
          <Label text={TEXTS.dealTrumpLabel} />
        </At>
      ) : null}

      <At x={540} y={1075} scale={panel} rot={lerp(4, 0, clamp01(panel))} z={100}>
        <div style={{ width: 920, padding: '44px 46px 48px', borderRadius: 44, background: WHITE_PANEL, boxShadow: '0 24px 60px rgba(0,0,0,0.42)' }}>
          <RichText text={TEXTS.deal} size={86} color={COLORS.ink} hiColor={COLORS.accent} appearAt={textAt + 4} stagger={3} />
        </div>
      </At>
    </AbsoluteFill>
  );
};
