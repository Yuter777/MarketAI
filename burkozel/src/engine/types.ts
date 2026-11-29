/**
 * Burkozyol engine types.
 *
 * A card is a small integer 0..35: suit = floor(card / 9), rank = card % 9.
 * Ranks are stored in strength order (6 < 7 < 8 < 9 < J < Q < K < 10 < A),
 * so comparing rank indices compares strength directly.
 */

/** 0 = spades ♠, 1 = clubs ♣, 2 = diamonds ♦, 3 = hearts ♥ */
export type Suit = 0 | 1 | 2 | 3;

/** Strength index: 0='6' 1='7' 2='8' 3='9' 4=J(V) 5=Q(D) 6=K 7='10' 8=A(T) */
export type Rank = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type Card = number;

export type Mode = '2' | '3' | '4' | '2x2';

export type AiLevel = 'easy' | 'medium' | 'hard';

/** off — no combos; first — only before the first trick of a round; always — before every trick */
export type ComboMode = 'off' | 'first' | 'always';

export type ComboKind = 'bura' | 'moskva' | 'molodka' | 'fourEnds';

export interface RuleSettings {
  mode: Mode;
  /** Trump suit is shown, but the bottom trump card itself stays face down. */
  hideTrump: boolean;
  /** Human players may choose to play the round blind (втёмную). */
  blindPlay: boolean;
  combos: ComboMode;
  /** "4 konca" (four tens/aces) counts as a combo. */
  fourEnds: boolean;
  /** Special combo: leading Bura and taking the trick wins the round at once. */
  buraWinsRound: boolean;
  /** A player whose dealt 4 cards are worth 0 points may ask for a redeal. */
  redeal: boolean;
  /**
   * Trump changes at the end: one more card lies face down under the trump card.
   * It is drawn last; when it is turned up its suit becomes the new trump.
   */
  trumpChange: boolean;
  /** Penalty points at which a player/team leaves the game. */
  penaltyLimit: number;
}

export interface PlayerInfo {
  name: string;
  isHuman: boolean;
  team: number;
}

export interface TeamState {
  members: number[];
  penalty: number;
  out: boolean;
}

export type PlayKind = 'lead' | 'beat' | 'discard';

export interface TablePlay {
  player: number;
  kind: PlayKind;
  cards: Card[];
  /** For 'beat': cover[i] = index (in the beaten set) of the card that cards[i] beats. */
  cover?: number[];
}

export interface Trick {
  leader: number;
  count: number;
  combo: ComboKind | null;
  plays: TablePlay[];
  /** Index into plays of the currently strongest set (the one the next player must beat). */
  bestIndex: number;
  /** Set once every player has answered: who takes the trick. */
  winner: number;
}

export type Phase =
  | 'blind' // humans decide whether to play the round blind
  | 'redeal' // players with a 0-point hand may ask for a redeal
  | 'combo' // players holding a combination may declare it (out of turn)
  | 'lead' // the leader plays 1..4 cards of one suit
  | 'follow' // the next player beats or discards
  | 'trickEnd' // trick resolved, waiting for "collect"
  | 'roundEnd' // round scored, waiting for "nextRound"
  | 'gameOver';

export interface RoundResult {
  round: number;
  /** Card points per team (sum over active teams = 120). */
  points: number[];
  /** Penalty added per team this round. */
  penalties: number[];
  /** Penalty totals per team after this round. */
  totals: number[];
  winners: number[];
  egg: boolean;
  multiplier: number;
  /** Player who ended the round early with a Bura (special combo), or -1. */
  buraWinner: number;
  eliminated: number[];
  activeTeams: number[];
}

export type GameEvent =
  | { type: 'roundStart'; round: number; trump: Suit }
  | { type: 'redeal'; player: number }
  | { type: 'blind'; player: number }
  | { type: 'combo'; player: number; kind: ComboKind }
  | { type: 'trickWon'; player: number; points: number }
  | { type: 'trumpDrawn'; player: number }
  | { type: 'trumpChanged'; player: number; card: Card; suit: Suit }
  | { type: 'buraWin'; player: number }
  | { type: 'roundEnd' }
  | { type: 'gameOver'; team: number };

export type Move =
  | { type: 'blind'; player: number; blind: boolean }
  | { type: 'redeal'; player: number; redeal: boolean }
  | { type: 'combo'; player: number; declare: boolean }
  | { type: 'lead'; player: number; cards: Card[] }
  | { type: 'beat'; player: number; cards: Card[] }
  | { type: 'discard'; player: number; cards: Card[] }
  /** Blind player: lead one card, or beat if the chosen cards can, else discard them. */
  | { type: 'blindPlay'; player: number; cards: Card[] }
  | { type: 'collect' }
  | { type: 'nextRound' };

export interface GameState {
  settings: RuleSettings;
  /** RNG state (mulberry32), keeps the reducer pure and replayable. */
  rng: number;
  numSeats: number;
  players: PlayerInfo[];
  teams: TeamState[];
  round: number;
  roundStarter: number;
  active: boolean[];
  /** Draw pile, index 0 = top. The trump card is the last element while it is still in the deck. */
  deck: Card[];
  trumpCard: Card;
  trump: Suit;
  /** Seat holding the trump card; -1 while it lies under the deck, -2 once it has been played. */
  trumpHolder: number;
  /** The face-down card under the trump card (trumpChange rule), or -1. */
  finalCard: number;
  /** Seat that drew the final card; -1 while in the deck, -2 once played. */
  finalHolder: number;
  /** The final card has been turned up and its suit is now trump. */
  trumpChanged: boolean;
  hands: Card[][];
  taken: Card[][];
  tricksWon: number[];
  /** Cards played face up this round (leads and beats). */
  faceUp: Card[];
  /** Per card: seat that discarded it face down this round, else -1. */
  discardOwner: number[];
  trick: Trick | null;
  lastTrick: Trick | null;
  trickNo: number;
  phase: Phase;
  /** Seat expected to act (meaningful in blind/redeal/combo/lead/follow). */
  turn: number;
  /** Queue of seats still to answer in blind/redeal/combo phases. */
  pending: number[];
  declared: { player: number; kind: ComboKind }[];
  /** Leader the open combo window belongs to (who leads if nobody declares). */
  comboLeader: number;
  blind: boolean[];
  multiplier: number;
  nextMultiplier: number;
  redeals: number;
  roundResult: RoundResult | null;
  history: RoundResult[];
  winnerTeam: number;
  /** Events produced by the last applied move (for UI toasts / sounds). */
  events: GameEvent[];
}
