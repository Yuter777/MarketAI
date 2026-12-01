import { cardPoints, suitOf, sumPoints } from '../../engine/deck';
import { bestPlay, followOptions } from '../../engine/game';
import { sortHand } from '../../engine/rules';
import type { Card, GameState, TablePlay } from '../../engine/types';

export const HUMAN = 0;

export function isHumanTurn(g: GameState): boolean {
  return (g.phase === 'lead' || g.phase === 'follow') && g.turn === HUMAN && g.active[HUMAN];
}

/** The human's hand, always sorted from the left: grouped by suit, trumps last, low to high. */
export function handOrder(g: GameState): Card[] {
  const hand = g.hands[HUMAN];
  return sortHand(hand, g.trump, 'asc');
}

/** When answering: every card that is part of some set able to beat the table. */
export function beatableCards(g: GameState): Set<Card> {
  const out = new Set<Card>();
  if (!isHumanTurn(g) || g.phase !== 'follow') return out;
  for (const set of followOptions(g, HUMAN).beats) set.forEach((c) => out.add(c));
  return out;
}

/** Cards worth highlighting: during a reply, only cards that are part of some beating set. */
export function playableCards(g: GameState, selected: readonly Card[]): Set<Card> | null {
  if (!isHumanTurn(g)) return null;
  if (g.phase === 'lead') {
    // Once a card is picked, only cards of the same suit can join it.
    if (selected.length === 0) return null;
    const s = suitOf(selected[0]);
    return new Set(g.hands[HUMAN].filter((c) => suitOf(c) === s));
  }
  if (g.phase !== 'follow') return null;
  const out = new Set<Card>();
  const { beats } = followOptions(g, HUMAN);
  for (const set of beats) if (selected.every((c) => set.includes(c))) set.forEach((c) => out.add(c));
  // Nothing beats: every card is fine to throw — don't grey the whole hand out.
  if (out.size === 0) return null;
  return out;
}

/** One entry per play on the table: its visible points, or null for each face-down card. */
export function trickComposition(g: GameState): (number | null)[] {
  const t = g.trick;
  if (!t) return [];
  const out: (number | null)[] = [];
  for (const p of t.plays) {
    if (p.kind === 'discard' && p.player !== HUMAN) p.cards.forEach(() => out.push(null));
    else if (p.kind === 'discard') p.cards.forEach((c) => out.push(cardPoints(c)));
    else out.push(sumPoints(p.cards));
  }
  return out;
}

/** Is the trick currently going to the human's team? */
export function trickIsOurs(g: GameState): boolean {
  if (!g.trick) return false;
  return g.players[bestPlay(g.trick).player].team === g.players[HUMAN].team;
}

/** Human's taken tricks and the points the human can actually know (others' face-down discards are hidden). */
export function humanTally(g: GameState): { tricks: number; known: number; hidden: boolean } {
  let known = 0;
  let hidden = false;
  for (const c of g.taken[HUMAN]) {
    // ids ≥ 36 are placeholders for cards an online player may not see
    const owner = c < 36 ? g.discardOwner[c] : -1;
    if (c >= 36 || (owner >= 0 && owner !== HUMAN)) hidden = true;
    else known += cardPoints(c);
  }
  return { tricks: g.tricksWon[HUMAN], known, hidden };
}

/** The winning set is framed green when it was beaten with trumps, yellow otherwise. */
export function bestFrame(g: GameState): 'green' | 'yellow' {
  const t = g.trick;
  if (!t) return 'yellow';
  const best: TablePlay = bestPlay(t);
  if (best.kind !== 'beat' || !best.cover) return 'yellow';
  const prev = t.plays.slice(0, t.bestIndex).reverse().find((p) => p.kind !== 'discard')!;
  const usedTrump = best.cards.some((c, i) => suitOf(c) === g.trump && suitOf(prev.cards[best.cover![i]]) !== g.trump);
  return usedTrump ? 'green' : 'yellow';
}

/** Dealer = the active seat before the round's first leader. */
export function dealerSeat(g: GameState): number {
  for (let i = 1; i <= g.numSeats; i++) {
    const s = (g.roundStarter - i + g.numSeats) % g.numSeats;
    if (g.active[s]) return s;
  }
  return g.roundStarter;
}

/**
 * Column for every card on the table: lead card j sits in column j; a beating card
 * lands in the column of the card it covers; thrown cards are spread over the columns.
 */
export function trickColumns(g: GameState): { card: Card; col: number; depth: number; play: number }[] {
  const t = g.trick;
  if (!t) return [];
  const out: { card: Card; col: number; depth: number; play: number }[] = [];
  const colOf = new Map<Card, number>();
  let lastFace: TablePlay | null = null;
  t.plays.forEach((p, pi) => {
    p.cards.forEach((c, i) => {
      let col = i;
      if (p.kind === 'lead') col = i;
      else if (p.kind === 'beat' && p.cover && lastFace) col = colOf.get(lastFace.cards[p.cover[i]]) ?? i;
      colOf.set(c, col);
      out.push({ card: c, col, depth: pi, play: pi });
    });
    if (p.kind !== 'discard') lastFace = p;
  });
  return out;
}
