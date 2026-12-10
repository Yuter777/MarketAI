import React from 'react';
import { TABLE } from '../layout';
import { cardId } from '../lib/cards';
import { CARDS, TEXTS } from '../config';
import { FONT_STACK, S } from '../theme';
import { At, PlayingCard } from './PlayingCard';
import { Avatar } from './Avatar';

/** The face-down deck at the left edge: a few stacked backs. */
export const Deck: React.FC<{ dx?: number }> = ({ dx = 0 }) => (
  <>
    {[0, 1, 2, 3, 4].map((i) => (
      <At key={i} x={TABLE.deck.x + dx - i * 1.5} y={TABLE.deck.y - i * 2.2} z={20 + i}>
        <PlayingCard card={null} width={TABLE.deck.w} faceUp={0} />
      </At>
    ))}
  </>
);

/** Cards left in the deck, written on the cloth like the game does. */
export const DeckCount: React.FC<{ n: number; opacity?: number }> = ({ n, opacity = 1 }) => (
  <At x={TABLE.count.x} y={TABLE.count.y} z={30} opacity={opacity}>
    <div style={{ fontFamily: FONT_STACK, fontWeight: 900, fontSize: 30 * S, color: 'rgba(255,255,255,0.55)', textShadow: '0 2px 8px rgba(0,0,0,0.3)' }}>{n}</div>
  </At>
);

/** The trump card lying under the deck, turned 90°. */
export const Trump: React.FC = () => (
  <At x={TABLE.trump.x} y={TABLE.trump.y} rot={90} z={10}>
    <PlayingCard card={cardId(CARDS.trump)} width={TABLE.deck.w} />
  </At>
);

export const Opponent: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <At x={TABLE.opp.x} y={TABLE.opp.y} z={5} scale={scale}>
    <Avatar n={1} size={TABLE.opp.size} name={TEXTS.play.opponentName} />
  </At>
);

/** A small white label with red words ("Kozir", "Urdi!"), as the game's status words. */
export const Label: React.FC<{ text: string; size?: number }> = ({ text, size = 52 }) => (
  <div
    style={{
      fontFamily: FONT_STACK,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 1,
      color: '#d9283b',
      background: 'linear-gradient(180deg, #ffffff 0%, #f1f1f1 100%)',
      padding: `${size * 0.28}px ${size * 0.45}px`,
      borderRadius: size * 0.3,
      boxShadow: '0 6px 18px rgba(0,0,0,0.35), 0 0 0 2px rgba(0,0,0,0.06)',
      whiteSpace: 'nowrap',
    }}
  >
    {text}
  </div>
);
