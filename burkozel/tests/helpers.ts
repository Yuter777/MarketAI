import { makeCard } from '../src/engine/deck';
import { DEFAULT_RULES, createGame } from '../src/engine/game';
import type { Card, GameState, Rank, RuleSettings, Suit } from '../src/engine/types';

const SUIT_CODES: Record<string, Suit> = { S: 0, C: 1, D: 2, H: 3 };
const RANK_CODES: Record<string, Rank> = { '6': 0, '7': 1, '8': 2, '9': 3, J: 4, Q: 5, K: 6, '10': 7, A: 8 };

/** c('10H') → ten of hearts, c('AS') → ace of spades. */
export function c(code: string): Card {
  const suit = SUIT_CODES[code.slice(-1)];
  const rank = RANK_CODES[code.slice(0, -1)];
  if (suit === undefined || rank === undefined) throw new Error(`bad card ${code}`);
  return makeCard(suit, rank);
}

export function cs(codes: string): Card[] {
  return codes.split(/\s+/).filter(Boolean).map(c);
}

export function rules(over: Partial<RuleSettings> = {}): RuleSettings {
  return { ...DEFAULT_RULES, ...over };
}

/**
 * Build a game in a hand-crafted position: given hands, trump suit and the rest of the deck.
 * Every card not listed goes to the deck (trump card last), so the 120-point total holds.
 */
export function position(opts: {
  settings?: Partial<RuleSettings>;
  hands: string[];
  trumpCard: string;
  leader?: number;
  deckTop?: string;
  allAi?: boolean;
}): GameState {
  const settings = rules({ mode: (['2', '3', '4'][opts.hands.length - 2] as RuleSettings['mode']), ...opts.settings });
  const base = createGame({ settings, seed: 1, humans: opts.allAi ? settings.mode === '2x2' ? [false, false, false, false] : opts.hands.map(() => false) : undefined });
  const hands = opts.hands.map(cs);
  const trumpCard = c(opts.trumpCard);
  const used = new Set<Card>([...hands.flat(), trumpCard]);
  const top = opts.deckTop ? cs(opts.deckTop) : [];
  top.forEach((x) => used.add(x));
  const rest: Card[] = [];
  for (let x = 0; x < 36; x++) if (!used.has(x)) rest.push(x);
  const deck = [...top, ...rest, trumpCard];
  const leader = opts.leader ?? 0;
  return {
    ...base,
    hands,
    deck,
    trumpCard,
    trump: Math.floor(trumpCard / 9) as Suit,
    trumpHolder: -1,
    finalCard: -1,
    finalHolder: -1,
    trumpChanged: false,
    phase: 'lead',
    turn: leader,
    roundStarter: leader,
    comboLeader: leader,
    pending: [],
    trick: null,
  };
}
