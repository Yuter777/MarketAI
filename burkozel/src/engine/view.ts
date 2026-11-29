import { DECK_SIZE, suitOf } from './deck';
import type { Card, GameState } from './types';

/**
 * What `me` legitimately knows: own hand, every face-up card, own face-down
 * discards and (unless "hide trump" is on) the trump card under the deck.
 * AI code must only reason from this — never from other hands.
 */
export function knownMask(state: GameState, me: number): boolean[] {
  const known = new Array<boolean>(DECK_SIZE).fill(false);
  for (const c of state.hands[me]) known[c] = true;
  for (const c of state.faceUp) known[c] = true;
  for (let c = 0; c < DECK_SIZE; c++) if (state.discardOwner[c] === me) known[c] = true;
  if (!state.settings.hideTrump) known[state.trumpCard] = true;
  // The final card is turned up when drawn, so from then on everybody knows it.
  if (state.trumpChanged && state.finalCard >= 0) known[state.finalCard] = true;
  return known;
}

/** Cards whose location `me` does not know (other hands, deck, others' face-down discards). */
export function unknownCards(state: GameState, me: number): Card[] {
  const known = knownMask(state, me);
  const out: Card[] = [];
  for (let c = 0; c < DECK_SIZE; c++) if (!known[c]) out.push(c);
  return out;
}

/**
 * Determinization for Monte-Carlo search: keep everything `me` knows, and deal
 * the unknown cards at random into the unknown slots (opponents' hands, deck,
 * hidden discards). The slot layout (how many cards where) is public, so the
 * result carries no hidden information.
 */
export function determinize(state: GameState, me: number, rng: () => number): GameState {
  const known = knownMask(state, me);
  const hands = state.hands.map((h) => h.slice());
  const deck = state.deck.slice();
  const taken = state.taken.map((t) => t.slice());
  const trick = state.trick
    ? { ...state.trick, plays: state.trick.plays.map((p) => ({ ...p, cards: p.cards.slice() })) }
    : null;

  type Slot = { arr: Card[]; i: number };
  const slots: Slot[] = [];
  const pool: Card[] = [];
  const collect = (arr: Card[]) => {
    for (let i = 0; i < arr.length; i++) {
      if (!known[arr[i]]) {
        slots.push({ arr, i });
        pool.push(arr[i]);
      }
    }
  };
  for (let s = 0; s < state.numSeats; s++) if (s !== me) collect(hands[s]);
  collect(deck);
  for (const t of taken) collect(t);
  if (trick) for (const p of trick.plays) collect(p.cards);

  // Sort first so the sample depends only on public information and the RNG, then shuffle.
  pool.sort((a, b) => a - b);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  // Hidden trump under the deck: that slot holds a trump of unknown rank. With the
  // trump-change rule the face-down final card lies below it, as the very last card.
  let trumpCard = state.trumpCard;
  const finalInDeck = state.finalCard >= 0 && state.finalHolder === -1 && deck.length > 0;
  const trumpSlot = state.trumpHolder === -1 ? deck.length - 1 - (finalInDeck ? 1 : 0) : -1;
  const bottomUnknown = trumpSlot >= 0 && !known[deck[trumpSlot]];
  let reserved = -1;
  if (bottomUnknown) {
    const trumps = pool.map((c, i) => (suitOf(c) === state.trump ? i : -1)).filter((i) => i >= 0);
    if (trumps.length > 0) reserved = trumps[Math.floor(rng() * trumps.length)];
  }

  let k = 0;
  const reservedCard = reserved >= 0 ? pool[reserved] : -1;
  for (const slot of slots) {
    const isBottom = bottomUnknown && slot.arr === deck && slot.i === trumpSlot;
    if (isBottom && reservedCard >= 0) {
      slot.arr[slot.i] = reservedCard;
      trumpCard = reservedCard;
      continue;
    }
    if (k === reserved) k++;
    slot.arr[slot.i] = pool[k++];
  }

  // Card identities moved, so other players' discard ownership is rebuilt from the
  // current trick only; `me`'s own discards are known cards and stay where they were.
  const discardOwner = state.discardOwner.slice();
  for (let c = 0; c < DECK_SIZE; c++) if (discardOwner[c] >= 0 && discardOwner[c] !== me) discardOwner[c] = -1;
  if (trick) for (const p of trick.plays) if (p.kind === 'discard') for (const c of p.cards) discardOwner[c] = p.player;

  // The simulated final card is whatever now lies at the bottom of the simulated deck.
  const finalCard = finalInDeck ? deck[deck.length - 1] : state.finalCard;
  return { ...state, hands, deck, taken, trick, trumpCard, finalCard, discardOwner };
}
