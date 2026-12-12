import { describe, expect, it } from 'vitest';
import { applyMove } from '../src/engine/game';
import type { Card, GameState } from '../src/engine/types';
import { autoSelection } from '../src/store/gameStore';
import { playSelection, wholeSuitLead } from '../src/store/gameRules';
import { cs, position } from './helpers';

describe('automatic card selection for the human', () => {
  it('a Bura on offer selects the whole hand', () => {
    const s = position({ settings: { combos: 'always' }, hands: ['6H 9H KH AH', 'KD 6D 7D 8C'], trumpCard: '8H' });
    const g: GameState = { ...s, phase: 'combo', pending: [0], turn: 0, comboLeader: 0 };
    expect(autoSelection(g).sort()).toEqual(cs('6H 9H KH AH').sort());
  });

  it('leading with nothing but trumps selects them all', () => {
    const s = position({ settings: { combos: 'off' }, hands: ['6H 9H KH AH', 'KD 6D 7D 8C'], trumpCard: '8H' });
    expect(autoSelection(s).sort()).toEqual(cs('6H 9H KH AH').sort());
  });

  it('an ordinary lead starts with nothing selected', () => {
    const s = position({ hands: ['6H 9C KH AS', 'KD 6D 7D 8C'], trumpCard: '8H' });
    expect(autoSelection(s)).toEqual([]);
  });

  it('a one-card answer is left to the player', () => {
    const s = position({ hands: ['6H 9C KH AS', 'KD 6D 7D 8C'], trumpCard: '8H', leader: 1 });
    const g = applyMove(s, { type: 'lead', player: 1, cards: cs('6D') });
    expect(g.turn).toBe(0);
    expect(autoSelection(g)).toEqual([]);
  });

  it('answers are never pre-selected — the player chooses (even with 2+ cards)', () => {
    const s = position({ hands: ['AD 10D 7C 6H', 'KD 6D 7D 8C'], trumpCard: '8S', leader: 1 });
    const g = applyMove(s, { type: 'lead', player: 1, cards: cs('6D 7D') });
    expect(g.turn).toBe(0);
    expect(autoSelection(g)).toEqual([]);
  });

  it('answering a four-card combination with four trumps (Bura) selects the whole hand', () => {
    const s = position({ settings: { combos: 'off' }, hands: ['6H 9H KH AH', '6D 7D 8D 9D'], trumpCard: '8H', leader: 1 });
    const g = applyMove(s, { type: 'lead', player: 1, cards: cs('6D 7D 8D 9D') });
    expect(g.turn).toBe(0);
    expect(autoSelection(g).sort()).toEqual(cs('6H 9H KH AH').sort());
  });

  it('late in the round: all cards are trumps and the lead asks for all of them → all selected', () => {
    const s = position({ settings: { combos: 'off' }, hands: ['9H AH', '6D 7D'], trumpCard: '8H', leader: 1 });
    const g = applyMove(s, { type: 'lead', player: 1, cards: cs('6D 7D') });
    expect(g.turn).toBe(0);
    expect(autoSelection(g).sort()).toEqual(cs('9H AH').sort());
  });

  it('all trumps but only part of them is asked for → the player chooses', () => {
    const s = position({ settings: { combos: 'off' }, hands: ['6H 9H KH AH', '6D 7D 8D 9D'], trumpCard: '8H', leader: 1 });
    const g = applyMove(s, { type: 'lead', player: 1, cards: cs('6D 7D') });
    expect(autoSelection(g)).toEqual([]);
  });

  it('the opponent leads four (Bura) and the whole hand must answer → all four picked, any suits', () => {
    const s = position({ settings: { combos: 'off' }, hands: ['7C JD 9H 9S', '6C KC QC 8C'], trumpCard: 'AC', leader: 1 });
    const g = applyMove(s, { type: 'lead', player: 1, cards: cs('6C KC QC 8C') });
    expect(g.turn).toBe(0);
    expect(autoSelection(g).sort()).toEqual(cs('7C JD 9H 9S').sort());
  });

  it('late in the round: a two-card lead against a two-card hand → both picked', () => {
    const s = position({ settings: { combos: 'off' }, hands: ['7C JD', '6S 7S'], trumpCard: 'AH', leader: 1 });
    const g = applyMove(s, { type: 'lead', player: 1, cards: cs('6S 7S') });
    expect(autoSelection(g).sort()).toEqual(cs('7C JD').sort());
  });
});

describe('penalty limit chosen on the create-game screen', () => {
  it('a player is out only on reaching the chosen limit (24)', async () => {
    const { applyMove: apply } = await import('../src/engine/game');
    const base = position({ settings: { penaltyLimit: 24, combos: 'off', redeal: false }, hands: ['AH', '6H'], trumpCard: '6S' });
    const rest = cs('AS 10S KS QS JS 9S 8S 7S 6S 10H KH QH JH 9H 8H 7H AD 10D KD QD JD 9D 8D 7D 6D AC 10C KC QC JC 9C 8C 7C 6C');
    const g0: GameState = { ...base, deck: [], taken: [rest, []], teams: base.teams.map((t, i) => ({ ...t, penalty: i === 1 ? 12 : 0 })) };
    let g = apply(g0, { type: 'lead', player: 0, cards: cs('AH') });
    g = apply(g, { type: 'discard', player: 1, cards: cs('6H') });
    g = apply(g, { type: 'collect' });
    // player 1 scored 0 → +6 → 18: still in with a 24 limit (would be out with 12)
    expect(g.teams[1].penalty).toBe(18);
    expect(g.teams[1].out).toBe(false);
    expect(g.phase).toBe('roundEnd');
  });

  it('the setting reaches the game rules', async () => {
    const { rulesFrom, DEFAULT_SETTINGS } = await import('../src/store/settings');
    expect(rulesFrom({ ...DEFAULT_SETTINGS, penaltyLimit: 24 }).penaltyLimit).toBe(24);
    expect(DEFAULT_SETTINGS.penaltyLimit).toBe(12);
  });
});

describe('a lead takes every card of its suit along', () => {
  const lead = (s: GameState, cards: string) => {
    let played: Card[] | null = null;
    const ok = playSelection(s, cs(cards), (m) => {
      if (m.type === 'lead') played = m.cards;
      return true;
    });
    return { ok, played: played as Card[] | null };
  };

  it('one diamond played → the other diamond goes with it', () => {
    const s = position({ hands: ['8D 7D 8H 6S', 'KC 6C 7C 8C'], trumpCard: 'AC' });
    const { ok, played } = lead(s, '8D');
    expect(ok).toBe(true);
    expect(played!.slice().sort()).toEqual(cs('8D 7D').sort());
  });

  it('a lone card of its suit still goes alone', () => {
    const s = position({ hands: ['8D 7D 8H 6S', 'KC 6C 7C 8C'], trumpCard: 'AC' });
    expect(lead(s, '6S').played).toEqual(cs('6S'));
  });

  it('never more than the smallest hand allows (the picked card always goes)', () => {
    const s = position({ settings: { combos: 'off' }, hands: ['6D 7D 8D', 'KC 6C'], trumpCard: 'AC' });
    const { played } = lead(s, '8D');
    expect(played!.length).toBe(2);
    expect(played).toContain(cs('8D')[0]);
  });

  it('wholeSuitLead adds only the same suit', () => {
    const s = position({ hands: ['8D 7D 8H 6S', 'KC 6C 7C 8C'], trumpCard: 'AC' });
    expect(wholeSuitLead(s, cs('8H'))).toEqual(cs('8H'));
  });
});
