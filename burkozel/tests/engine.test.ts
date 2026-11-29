import { describe, expect, it } from 'vitest';
import { COMBO_PRIORITY, detectCombo, strongestDeclaration } from '../src/engine/combos';
import { DECK_SIZE, createDeck, makeRng, shuffle, sumPoints } from '../src/engine/deck';
import {
  IllegalMoveError,
  applyMove,
  createGame,
  currentActor,
  isLegal,
  legalMoves,
  refill,
  teamPoints,
  totalPointsInPlay,
} from '../src/engine/game';
import { beats, canBeat, findCover } from '../src/engine/rules';
import { penaltyFor, scoreRound } from '../src/engine/scoring';
import type { GameState } from '../src/engine/types';
import { c, cs, position, rules } from './helpers';

const SPADES = 0;
const HEARTS = 3;

describe('card strength', () => {
  it('10 beats K and Q, A beats 10, ranks are 6<7<8<9<J<Q<K<10<A', () => {
    expect(beats(c('10H'), c('KH'), SPADES)).toBe(true);
    expect(beats(c('10H'), c('QH'), SPADES)).toBe(true);
    expect(beats(c('KH'), c('10H'), SPADES)).toBe(false);
    expect(beats(c('AH'), c('10H'), SPADES)).toBe(true);
    const order = cs('6H 7H 8H 9H JH QH KH 10H AH');
    for (let i = 0; i < order.length; i++)
      for (let j = 0; j < order.length; j++) expect(beats(order[i], order[j], SPADES)).toBe(i > j);
  });

  it('any trump beats any plain card, even an ace', () => {
    expect(beats(c('6S'), c('AH'), SPADES)).toBe(true);
    expect(beats(c('AH'), c('6S'), SPADES)).toBe(false);
  });

  it('a plain card of another suit never beats', () => {
    expect(beats(c('AC'), c('6H'), SPADES)).toBe(false);
  });
});

describe('deck', () => {
  it('has 36 distinct cards worth 120 points', () => {
    const d = createDeck();
    expect(d).toHaveLength(DECK_SIZE);
    expect(new Set(d).size).toBe(36);
    expect(sumPoints(d)).toBe(120);
  });

  it('shuffles deterministically by seed and keeps every card', () => {
    const [a] = shuffle(createDeck(), 42);
    const [b] = shuffle(createDeck(), 42);
    const [x] = shuffle(createDeck(), 43);
    expect(a).toEqual(b);
    expect(a).not.toEqual(x);
    expect([...a].sort((p, q) => p - q)).toEqual(createDeck());
  });

  it('a new game deals 4 cards each and puts the trump card at the bottom', () => {
    const g = createGame({ settings: rules({ mode: '4', trumpChange: false }), seed: 7 });
    expect(g.hands.every((h) => h.length === 4)).toBe(true);
    expect(g.deck).toHaveLength(36 - 16);
    expect(g.deck[g.deck.length - 1]).toBe(g.trumpCard);
    expect(g.finalCard).toBe(-1);
    expect(Math.floor(g.trumpCard / 9)).toBe(g.trump);
    expect(totalPointsInPlay(g)).toBe(120);
  });

  it('trump-change rule: a face-down card lies under the trump card, last in the deck', () => {
    const g = createGame({ settings: rules({ mode: '4', trumpChange: true }), seed: 7 });
    expect(g.deck).toHaveLength(36 - 16);
    expect(g.deck[g.deck.length - 2]).toBe(g.trumpCard);
    expect(g.deck[g.deck.length - 1]).toBe(g.finalCard);
    expect(g.trumpChanged).toBe(false);
    expect(totalPointsInPlay(g)).toBe(120);
  });
});

describe('beating', () => {
  const T = SPADES;
  it('1 card', () => {
    expect(canBeat(cs('9H'), cs('KH'), T)).toBe(true);
    expect(canBeat(cs('9H'), cs('8H'), T)).toBe(false);
    expect(canBeat(cs('9H'), cs('6S'), T)).toBe(true);
    expect(canBeat(cs('9H'), cs('AC'), T)).toBe(false);
  });

  it('2 cards, including suit + trump mix', () => {
    expect(canBeat(cs('7H KH'), cs('8H AH'), T)).toBe(true);
    expect(canBeat(cs('7H KH'), cs('AH 6S'), T)).toBe(true);
    expect(canBeat(cs('7H KH'), cs('8H 9H'), T)).toBe(false);
    expect(canBeat(cs('7H KH'), cs('6S 7S'), T)).toBe(true);
    expect(canBeat(cs('JH QH'), cs('KH 7S'), T)).toBe(true);
    expect(canBeat(cs('JH QH'), cs('KH 7C'), T)).toBe(false);
  });

  it('3 cards', () => {
    const t = 1; // clubs trump
    expect(canBeat(cs('6D 10D AD'), cs('7D 6C 7C'), t)).toBe(true);
    expect(canBeat(cs('6D 10D AD'), cs('KD 6C 9D'), t)).toBe(false);
    expect(canBeat(cs('6D 10D AD'), cs('AC KC QC'), t)).toBe(true);
  });

  it('4 cards (four trumps can only be beaten by four higher trumps)', () => {
    expect(canBeat(cs('6S 7S 8S 9S'), cs('JS QS KS AS'), T)).toBe(true);
    expect(canBeat(cs('6S 7S 8S 9S'), cs('JS QS KS AH'), T)).toBe(false);
    expect(canBeat(cs('6H 7H 8H 9H'), cs('JH 6S QH 7S'), T)).toBe(true);
  });

  it('findCover returns a valid pairing', () => {
    const target = cs('7H KH');
    const cover = cs('6S 8H');
    const m = findCover(target, cover, T)!;
    expect(m).not.toBeNull();
    // 8H can only beat 7H, so 6S must take KH
    expect(target[m[1]]).toBe(c('7H'));
    expect(target[m[0]]).toBe(c('KH'));
  });

  it('wrong number of cards never beats', () => {
    expect(canBeat(cs('7H KH'), cs('AH'), T)).toBe(false);
  });
});

describe('trick play', () => {
  it('discarding is always allowed, beating only when the cards beat', () => {
    const s = position({ hands: ['9H 6C 7C 8C', 'KH 6D 7D 8D'], trumpCard: '6S' });
    const s1 = applyMove(s, { type: 'lead', player: 0, cards: cs('9H') });
    expect(isLegal(s1, { type: 'discard', player: 1, cards: cs('6D') })).toBe(true);
    expect(isLegal(s1, { type: 'discard', player: 1, cards: cs('KH') })).toBe(true);
    expect(isLegal(s1, { type: 'beat', player: 1, cards: cs('KH') })).toBe(true);
    expect(isLegal(s1, { type: 'beat', player: 1, cards: cs('6D') })).toBe(false);
  });

  it('the number of cards must match the lead', () => {
    const s = position({ hands: ['9H 10H 7C 8C', 'KH QH 7D 8D'], trumpCard: '6S' });
    const s1 = applyMove(s, { type: 'lead', player: 0, cards: cs('9H 10H') });
    expect(isLegal(s1, { type: 'discard', player: 1, cards: cs('7D') })).toBe(false);
    expect(isLegal(s1, { type: 'discard', player: 1, cards: cs('7D 8D KH') })).toBe(false);
    expect(isLegal(s1, { type: 'discard', player: 1, cards: cs('7D 8D') })).toBe(true);
    expect(isLegal(s1, { type: 'beat', player: 1, cards: cs('KH QH') })).toBe(false); // neither beats 10H
    expect(() => applyMove(s1, { type: 'beat', player: 1, cards: cs('KH') })).toThrow(IllegalMoveError);
  });

  it('a lead must be one suit and 1..4 cards', () => {
    const s = position({ hands: ['9H 10H 7C 8C', 'KH AH 7D 8D'], trumpCard: '6S' });
    expect(isLegal(s, { type: 'lead', player: 0, cards: cs('9H 7C') })).toBe(false);
    expect(isLegal(s, { type: 'lead', player: 0, cards: [] })).toBe(false);
    expect(isLegal(s, { type: 'lead', player: 0, cards: cs('7C 8C') })).toBe(true);
    expect(isLegal(s, { type: 'lead', player: 1, cards: cs('KH') })).toBe(false); // not his turn
  });

  it('2 players: beater takes everything, then draws first', () => {
    const s = position({ hands: ['9H 6C 7C 8C', 'KH 6D 7D 8D'], trumpCard: '6S', deckTop: 'AC QD' });
    let g = applyMove(s, { type: 'lead', player: 0, cards: cs('9H') });
    g = applyMove(g, { type: 'beat', player: 1, cards: cs('KH') });
    expect(g.phase).toBe('trickEnd');
    expect(g.trick!.winner).toBe(1);
    g = applyMove(g, { type: 'collect' });
    expect(g.taken[1]).toEqual(cs('9H KH'));
    expect(g.hands[1]).toContain(c('AC'));
    expect(g.hands[0]).toContain(c('QD'));
    expect(g.turn).toBe(1);
    expect(g.phase).toBe('lead');
  });

  it('3 players: the last successful beater takes the trick', () => {
    const s = position({ hands: ['9H 6C 7C 8C', 'KH 6D 7D 8D', 'AH 9D 9C JD'], trumpCard: '6S' });
    let g = applyMove(s, { type: 'lead', player: 0, cards: cs('9H') });
    g = applyMove(g, { type: 'beat', player: 1, cards: cs('KH') });
    expect(isLegal(g, { type: 'beat', player: 2, cards: cs('AH') })).toBe(true);
    g = applyMove(g, { type: 'beat', player: 2, cards: cs('AH') });
    expect(g.phase).toBe('trickEnd');
    expect(g.trick!.winner).toBe(2);
    g = applyMove(g, { type: 'collect' });
    expect(sumPoints(g.taken[2])).toBe(4 + 11);
  });

  it('3 players: nobody beats → leader takes, discards go with the trick', () => {
    const s = position({ hands: ['AH 6C 7C 8C', '10D 6D 7D 8D', 'QD 9D 9C JD'], trumpCard: '6S' });
    let g = applyMove(s, { type: 'lead', player: 0, cards: cs('AH') });
    g = applyMove(g, { type: 'discard', player: 1, cards: cs('10D') });
    g = applyMove(g, { type: 'discard', player: 2, cards: cs('QD') });
    expect(g.trick!.winner).toBe(0);
    g = applyMove(g, { type: 'collect' });
    expect(sumPoints(g.taken[0])).toBe(11 + 10 + 3);
  });

  it('4 players: next player must beat the strongest set, not the lead', () => {
    const s = position({ hands: ['9H 6C 7C 8C', 'KH 6D 7D 8D', 'QH 9D 9C JD', '10H JC QC KC'], trumpCard: '6S' });
    let g = applyMove(s, { type: 'lead', player: 0, cards: cs('9H') });
    g = applyMove(g, { type: 'beat', player: 1, cards: cs('KH') });
    expect(isLegal(g, { type: 'beat', player: 2, cards: cs('QH') })).toBe(false); // QH beats 9H but not KH
    g = applyMove(g, { type: 'discard', player: 2, cards: cs('QH') });
    g = applyMove(g, { type: 'discard', player: 3, cards: cs('JC') });
    expect(g.trick!.winner).toBe(1);
  });

  it('4 players: 10 over K wins the trick for the last beater', () => {
    const s = position({ hands: ['9H 6C 7C 8C', 'KH 6D 7D 8D', 'QH 9D 9C JD', '10H JC QC KC'], trumpCard: '6S' });
    let g = applyMove(s, { type: 'lead', player: 0, cards: cs('9H') });
    g = applyMove(g, { type: 'beat', player: 1, cards: cs('KH') });
    g = applyMove(g, { type: 'discard', player: 2, cards: cs('9D') });
    g = applyMove(g, { type: 'beat', player: 3, cards: cs('10H') });
    expect(g.trick!.winner).toBe(3);
  });

  it('2x2: points of partners are added together', () => {
    const s = position({
      settings: { mode: '2x2' },
      hands: ['9H 6C 7C 8C', 'KH 6D 7D 8D', 'AH 9D 9C JD', '10D JC QC KC'],
      trumpCard: '6S',
    });
    let g = applyMove(s, { type: 'lead', player: 0, cards: cs('9H') });
    g = applyMove(g, { type: 'beat', player: 1, cards: cs('KH') });
    g = applyMove(g, { type: 'beat', player: 2, cards: cs('AH') });
    g = applyMove(g, { type: 'discard', player: 3, cards: cs('10D') });
    g = applyMove(g, { type: 'collect' });
    const tp = teamPoints(g);
    expect(tp[0]).toBe(4 + 11 + 10);
    expect(tp[1]).toBe(0);
  });
});

describe('refilling from the deck', () => {
  it('winner draws first, each fills to four', () => {
    const s = position({ hands: ['9H 6C 7C 8C', 'KH 6D 7D 8D', 'AH 9D 9C JD'], trumpCard: '6S', deckTop: '7S 8S 9S' });
    let g = applyMove(s, { type: 'lead', player: 0, cards: cs('9H') });
    g = applyMove(g, { type: 'beat', player: 1, cards: cs('KH') });
    g = applyMove(g, { type: 'discard', player: 2, cards: cs('9D') });
    g = applyMove(g, { type: 'collect' });
    expect(g.hands[1]).toContain(c('7S'));
    expect(g.hands[2]).toContain(c('8S'));
    expect(g.hands[0]).toContain(c('9S'));
    expect(g.hands.every((h) => h.length === 4)).toBe(true);
  });

  it('the trump card is taken last, by whoever draws the final card', () => {
    const s = position({ hands: ['9H 6C 7C 8C', 'KH 6D 7D 8D'], trumpCard: '6S' });
    const short: GameState = { ...s, deck: [c('AD'), c('6S')] };
    let g = applyMove(short, { type: 'lead', player: 0, cards: cs('9H') });
    g = applyMove(g, { type: 'beat', player: 1, cards: cs('KH') });
    g = applyMove(g, { type: 'collect' });
    expect(g.hands[1]).toContain(c('AD'));
    expect(g.hands[0]).toContain(c('6S'));
    expect(g.trumpHolder).toBe(0);
    expect(g.deck).toHaveLength(0);
  });

  it('trump-change rule: drawing the last card turns it up and its suit becomes trump', () => {
    const s = position({ hands: ['9H 6C 7C 8C', 'KH 6D 7D 8D'], trumpCard: '6S' });
    // deck: trump card (6S) then the face-down final card (AD) at the very bottom
    const g0: GameState = { ...s, deck: [c('6S'), c('AD')], finalCard: c('AD'), finalHolder: -1, trumpChanged: false };
    let g = applyMove(g0, { type: 'lead', player: 0, cards: cs('9H') });
    g = applyMove(g, { type: 'beat', player: 1, cards: cs('KH') });
    g = applyMove(g, { type: 'collect' });
    expect(g.hands[1]).toContain(c('6S')); // the winner draws first: the old trump card
    expect(g.hands[0]).toContain(c('AD')); // the other player gets the final card
    expect(g.trumpHolder).toBe(1);
    expect(g.finalHolder).toBe(0);
    expect(g.trump).toBe(2); // diamonds now
    expect(g.trumpChanged).toBe(true);
    expect(g.events).toContainEqual({ type: 'trumpChanged', player: 0, card: c('AD'), suit: 2 });
    // from now on a diamond beats a spade
    expect(beats(c('7D'), c('AS'), g.trump)).toBe(true);
  });

  it('when the deck is short, the rest is shared one card at a time', () => {
    const s = position({ hands: ['9H 10H 7C 8C', 'KH AH 7D 8D'], trumpCard: '6S' });
    const short: GameState = { ...s, deck: [c('AD'), c('6S')], turn: 0 };
    const r = refill({ ...short, hands: [cs('7C 8C'), cs('7D 8D')] }, 1);
    expect(r.hands[1]).toEqual(cs('7D 8D AD'));
    expect(r.hands[0]).toEqual(cs('7C 8C 6S'));
    expect(r.trumpHolder).toBe(0);
  });

  it('after the deck runs out, play continues until the hands are empty', () => {
    const s = position({ hands: ['9H', 'KH'], trumpCard: '6S' });
    const end: GameState = {
      ...s,
      deck: [],
      taken: [cs('AS 10S KS QS JS 9S 8S 7S 6S AH 10H QH JH 8H 7H 6H AD 10D KD QD JD 9D'), cs('8D 7D 6D AC 10C KC QC JC 9C 8C 7C 6C')],
    };
    expect(totalPointsInPlay(end)).toBe(120);
    let g = applyMove(end, { type: 'lead', player: 0, cards: cs('9H') });
    g = applyMove(g, { type: 'discard', player: 1, cards: cs('KH') });
    g = applyMove(g, { type: 'collect' });
    expect(g.phase).toBe('roundEnd');
    expect(g.roundResult!.points[0] + g.roundResult!.points[1]).toBe(120);
  });
});

describe('combinations', () => {
  const T = HEARTS;
  const on = { combos: 'always' as const, fourEnds: true };
  it('detects each combination', () => {
    expect(detectCombo(cs('6H 9H KH AH'), T, on)).toBe('bura');
    expect(detectCombo(cs('AH AS AC 7D'), T, on)).toBe('moskva');
    expect(detectCombo(cs('AS AC AD 7D'), T, on)).toBe(null); // no trump ace → not Moskva
    expect(detectCombo(cs('6S 9S KS AS'), T, on)).toBe('molodka');
    expect(detectCombo(cs('10S 10C AD 10D'), T, on)).toBe('fourEnds');
    expect(detectCombo(cs('10S 10C AD 10D'), T, { ...on, fourEnds: false })).toBe(null);
    expect(detectCombo(cs('6H 9H KH AH'), T, { ...on, combos: 'off' })).toBe(null);
    expect(detectCombo(cs('6S 9S KS'), T, on)).toBe(null);
  });

  it('priority: Bura > Moskva > Molodka > 4 konca', () => {
    expect(COMBO_PRIORITY.bura).toBeGreaterThan(COMBO_PRIORITY.moskva);
    expect(COMBO_PRIORITY.moskva).toBeGreaterThan(COMBO_PRIORITY.molodka);
    expect(COMBO_PRIORITY.molodka).toBeGreaterThan(COMBO_PRIORITY.fourEnds);
    // three aces incl. trump ace + a ten is both Moskva and 4 konca → Moskva
    expect(detectCombo(cs('AH AS AC 10D'), T, on)).toBe('moskva');
    const best = strongestDeclaration([
      { player: 1, kind: 'molodka' as const },
      { player: 2, kind: 'bura' as const },
      { player: 3, kind: 'moskva' as const },
    ]);
    expect(best!.player).toBe(2);
  });

  it('a declared combination is led out of turn, four cards of mixed suits', () => {
    const s = position({
      settings: { combos: 'always' },
      hands: ['9C 6C 7C 8D', 'KD 6D 7D 8C', 'AS AH AC 9D'],
      trumpCard: '6H',
      leader: 0,
    });
    const opened: GameState = { ...s, phase: 'combo', pending: [2], turn: 2, comboLeader: 0 };
    const g = applyMove(opened, { type: 'combo', player: 2, declare: true });
    expect(g.events).toContainEqual({ type: 'combo', player: 2, kind: 'moskva' });
    expect(g.phase).toBe('follow');
    expect(g.trick!.leader).toBe(2);
    expect(g.trick!.count).toBe(4);
    expect(g.turn).toBe(0);
    expect(g.hands[2]).toHaveLength(0);
  });

  it('declining leaves the normal leader to lead', () => {
    const s = position({ settings: { combos: 'always' }, hands: ['9C 6C 7C 8D', 'KD 6D 7D 8C', 'AS AH AC 9D'], trumpCard: '6H' });
    const opened: GameState = { ...s, phase: 'combo', pending: [2], turn: 2, comboLeader: 0 };
    const g = applyMove(opened, { type: 'combo', player: 2, declare: false });
    expect(g.phase).toBe('lead');
    expect(g.turn).toBe(0);
  });

  it('cannot declare without a combination', () => {
    const s = position({ settings: { combos: 'always' }, hands: ['9C 6C 7C 8D', 'KD 6D 7D 8C'], trumpCard: '6H' });
    const opened: GameState = { ...s, phase: 'combo', pending: [0], turn: 0, comboLeader: 0 };
    expect(isLegal(opened, { type: 'combo', player: 0, declare: true })).toBe(false);
  });

  it('special rule: Bura that takes the trick wins the round', () => {
    const s = position({
      settings: { combos: 'always', buraWinsRound: true },
      hands: ['6H 7H 9H AH', 'KD 6D 7D 8C'],
      trumpCard: '8H',
    });
    let g: GameState = { ...s, phase: 'combo', pending: [0], turn: 0, comboLeader: 0 };
    g = applyMove(g, { type: 'combo', player: 0, declare: true });
    g = applyMove(g, { type: 'discard', player: 1, cards: cs('KD 6D 7D 8C') });
    g = applyMove(g, { type: 'collect' });
    expect(g.phase).toBe('roundEnd');
    expect(g.roundResult!.buraWinner).toBe(0);
    expect(g.roundResult!.winners).toEqual([0]);
    expect(g.roundResult!.penalties[1]).toBeGreaterThan(0);
  });
});

describe('penalties', () => {
  const sr = (points: number[], blind: boolean[] = points.map(() => false)) =>
    scoreRound({ points, activeTeams: points.map((_, i) => i), blindTeams: blind, multiplier: 1 });

  it('2 players: 60+ → 0, 40–59 → 2, 1–39 → 4, 0 → 6', () => {
    expect(penaltyFor(60, 2)).toBe(0);
    expect(penaltyFor(59, 2)).toBe(2);
    expect(penaltyFor(40, 2)).toBe(2);
    expect(penaltyFor(39, 2)).toBe(4);
    expect(penaltyFor(1, 2)).toBe(4);
    expect(penaltyFor(0, 2)).toBe(6);
    expect(sr([61, 59]).penalties).toEqual([0, 2]);
    expect(sr([81, 39]).penalties).toEqual([0, 4]);
    expect(sr([120, 0]).penalties).toEqual([0, 6]);
  });

  it('2 players 60:60 — both get nothing (no eggs)', () => {
    const r = sr([60, 60]);
    expect(r.penalties).toEqual([0, 0]);
    expect(r.winners).toEqual([0, 1]);
    expect(r.egg).toBe(false);
    expect(r.nextMultiplier).toBe(1);
  });

  it('3 players: 40+ → 0, 30–39 → 2, 1–29 → 4, 0 → 6', () => {
    expect(penaltyFor(40, 3)).toBe(0);
    expect(penaltyFor(39, 3)).toBe(2);
    expect(penaltyFor(30, 3)).toBe(2);
    expect(penaltyFor(29, 3)).toBe(4);
    expect(penaltyFor(0, 3)).toBe(6);
    expect(sr([50, 40, 30]).penalties).toEqual([0, 0, 2]);
    expect(sr([91, 29, 0]).penalties).toEqual([0, 4, 6]);
    expect(sr([40, 40, 40]).penalties).toEqual([0, 0, 0]);
  });

  it('4 players: 30+ → 0, 20–29 → 2, 1–19 → 4, 0 → 6', () => {
    expect(penaltyFor(30, 4)).toBe(0);
    expect(penaltyFor(29, 4)).toBe(2);
    expect(penaltyFor(20, 4)).toBe(2);
    expect(penaltyFor(19, 4)).toBe(4);
    expect(penaltyFor(0, 4)).toBe(6);
    const r = sr([70, 30, 20, 0]);
    expect(r.penalties).toEqual([0, 0, 2, 6]);
    expect(r.winners).toEqual([0, 1]);
  });

  it('2×2 teams use the two-player table', () => {
    const r = scoreRound({ points: [55, 65], activeTeams: [0, 1], blindTeams: [false, false], multiplier: 1 });
    expect(r.penalties).toEqual([2, 0]);
  });

  it('after someone drops out the table of the players left applies', () => {
    // 4-seat game with team 1 out: three teams left → 3-player table
    const r = scoreRound({ points: [45, 0, 35, 40], activeTeams: [0, 2, 3], blindTeams: [false, false, false, false], multiplier: 1 });
    expect(r.penalties).toEqual([0, 0, 2, 0]);
  });

  it('blind play doubles penalties', () => {
    expect(sr([100, 20], [false, true]).penalties[1]).toBe(8);
    expect(sr([100, 20], [true, false]).penalties[1]).toBe(8);
  });

  it('a Bura that ends the round wins it even with few points', () => {
    const r = scoreRound({ points: [25, 60], activeTeams: [0, 1], blindTeams: [false, false], multiplier: 1, forcedWinner: 0 });
    expect(r.penalties).toEqual([0, 0]);
    expect(r.winners).toEqual([0, 1]);
  });

  it('a player reaching 12 leaves the game; the last one standing wins', () => {
    const base = position({ hands: ['AH', '6H', '7H'], trumpCard: '6S' });
    const rest = cs('AS 10S KS QS JS 9S 8S 7S 6S 10H KH QH JH 9H 8H AD 10D KD QD JD 9D 8D 7D 6D AC 10C KC QC JC 9C 8C 7C 6C');
    const g0: GameState = {
      ...base,
      deck: [],
      taken: [rest.slice(0, 20), [], rest.slice(20)],
      teams: base.teams.map((t, i) => ({ ...t, penalty: i === 1 ? 10 : 0 })),
    };
    expect(totalPointsInPlay(g0)).toBe(120);
    let g = applyMove(g0, { type: 'lead', player: 0, cards: cs('AH') });
    g = applyMove(g, { type: 'discard', player: 1, cards: cs('6H') });
    g = applyMove(g, { type: 'discard', player: 2, cards: cs('7H') });
    g = applyMove(g, { type: 'collect' });
    expect(g.roundResult!.penalties[1]).toBe(6);
    expect(g.teams[1].out).toBe(true);
    expect(g.roundResult!.eliminated).toEqual([1]);
    expect(g.phase).toBe('roundEnd');
    const n = applyMove(g, { type: 'nextRound' });
    expect(n.active).toEqual([true, false, true]);
    expect(n.hands[1]).toHaveLength(0);
    expect(n.hands[0]).toHaveLength(4);
    expect(n.deck).toHaveLength(36 - 8);

    // two-player finish
    const fin: GameState = { ...g, teams: g.teams.map((t, i) => ({ ...t, penalty: i === 2 ? 11 : t.penalty })) };
    expect(fin.teams[2].out).toBe(false);
  });
});

describe('who starts the next round', () => {
  const finish = (winnerTakesAll: boolean, penalties = [0, 0, 0]) => {
    const base = position({ settings: { combos: 'off', blindPlay: false, redeal: false }, hands: ['6H', '7H', 'AH'], trumpCard: '6S', leader: 0 });
    const rest = cs('AS 10S KS QS JS 9S 8S 7S 6S 10H KH QH JH 9H 8H AD 10D KD QD JD 9D 8D 7D 6D AC 10C KC QC JC 9C 8C 7C 6C');
    const g0: GameState = {
      ...base,
      deck: [],
      taken: winnerTakesAll ? [[], [], rest] : [rest.slice(0, 16), rest.slice(16), []],
      teams: base.teams.map((t, i) => ({ ...t, penalty: penalties[i] })),
    };
    let g = applyMove(g0, { type: 'lead', player: 0, cards: cs('6H') });
    g = applyMove(g, { type: 'discard', player: 1, cards: cs('7H') });
    g = applyMove(g, { type: 'beat', player: 2, cards: cs('AH') });
    g = applyMove(g, { type: 'collect' });
    expect(g.lastTrick!.winner).toBe(2);
    return g;
  };

  it('the player who took the last trick leads the next round', () => {
    const g = finish(true);
    expect(g.phase).toBe('roundEnd');
    const n = applyMove(g, { type: 'nextRound' });
    expect(n.roundStarter).toBe(2);
    expect(n.turn).toBe(2);
  });

  it('if that player is out of the game, the next one still in the game leads', () => {
    const g = finish(false, [0, 0, 11]);
    expect(g.teams[2].out).toBe(true);
    const n = applyMove(g, { type: 'nextRound' });
    expect(n.roundStarter).toBe(0);
  });
});

describe('purity and replay', () => {
  it('same seed + same moves ⇒ same game', () => {
    const play = (seed: number) => {
      let g = createGame({ settings: rules({ mode: '3' }), seed, humans: [false, false, false] });
      const rng = makeRng(seed);
      const log: number[] = [];
      for (let i = 0; i < 200 && g.phase !== 'gameOver'; i++) {
        const moves = legalMoves(g);
        const m = moves[Math.floor(rng() * moves.length)];
        g = applyMove(g, m);
        log.push(g.hands.flat().length);
      }
      return log;
    };
    expect(play(5)).toEqual(play(5));
  });

  it('applyMove does not mutate its input', () => {
    const g = createGame({ settings: rules({ mode: '2' }), seed: 3, humans: [false, false] });
    const snapshot = JSON.stringify(g);
    const actor = currentActor(g);
    expect(actor).not.toBeNull();
    applyMove(g, legalMoves(g)[0]);
    expect(JSON.stringify(g)).toBe(snapshot);
  });
});
