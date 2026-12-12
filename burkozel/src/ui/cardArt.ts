import type { Card } from '../engine/types';
import type { CardBackStyle } from '../store/settingsData';

/**
 * Card art: the public-domain / CC0 deck the user supplied ("Public Domain and
 * CC0 Playing Cards"), resized to WebP in public/cards. File name = engine card
 * index (suit * 9 + rank), backs are back-blue / back-red.
 */
const BASE = `${import.meta.env.BASE_URL}cards/`;

export function cardSrc(card: Card): string {
  return `${BASE}${card}.webp`;
}

export function backSrc(style: CardBackStyle): string {
  return `${BASE}back-${style}.webp`;
}

const RANK_NAMES = ['6', '7', '8', '9', 'J', 'Q', 'K', '10', 'A'];
const SUIT_SIGNS = ['♠', '♣', '♦', '♥'];

/** Short name of a card for screen readers (VoiceOver / TalkBack): "10♥", "A♠". */
export function cardName(card: Card): string {
  return `${RANK_NAMES[card % 9]}${SUIT_SIGNS[Math.floor(card / 9)]}`;
}

/** Warm the image cache so cards never pop in mid-animation. */
export function preloadCards(): void {
  const all = [...Array.from({ length: 36 }, (_, i) => cardSrc(i)), backSrc('blue'), backSrc('red')];
  for (const src of all) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  }
}
