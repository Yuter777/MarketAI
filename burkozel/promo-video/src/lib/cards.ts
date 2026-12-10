// Card names <-> the game's card numbers (file names in public/cards: suit * 9 + rank).
const RANKS = ['6', '7', '8', '9', 'J', 'Q', 'K', '10', 'A'];
const SUITS = ['♠', '♣', '♦', '♥'];
const POINTS: Record<string, number> = { A: 11, '10': 10, K: 4, Q: 3, J: 2 };

/** A card in the video: a card number 0..35, or null for a face-down card. */
export type CardId = number | null;

/** 'A♥' → 35, 'back' → null. */
export function cardId(name: string): CardId {
  if (name === 'back') return null;
  const suit = SUITS.indexOf(name.slice(-1));
  const rank = RANKS.indexOf(name.slice(0, -1));
  if (suit < 0 || rank < 0) throw new Error(`Noto'g'ri karta nomi: "${name}" (masalan: A♥, 10♠, K♦)`);
  return suit * 9 + rank;
}

/** Points the card is worth in Bura. */
export function cardPoints(name: string): number {
  return POINTS[name.slice(0, -1)] ?? 0;
}
