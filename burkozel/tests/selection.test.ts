import { describe, expect, it } from 'vitest';
import { applyMove } from '../src/engine/game';
import { canBeat } from '../src/engine/rules';
import type { GameState } from '../src/engine/types';
import { autoSelection } from '../src/store/gameStore';
import { c, cs, position } from './helpers';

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

  it('a two-card answer pre-selects a set that beats, when there is one', () => {
    const s = position({ hands: ['AD 10D 7C 6H', 'KD 6D 7D 8C'], trumpCard: '8S', leader: 1 });
    const g = applyMove(s, { type: 'lead', player: 1, cards: cs('6D 7D') });
    const sel = autoSelection(g);
    expect(sel).toHaveLength(2);
    expect(canBeat(cs('6D 7D'), sel, g.trump)).toBe(true);
  });

  it('a two-card answer that cannot beat pre-selects the cheapest cards to throw', () => {
    const s = position({ hands: ['AC 6C 7H 10H', 'KD QD 7D 8C'], trumpCard: '8S', leader: 1 });
    const g = applyMove(s, { type: 'lead', player: 1, cards: cs('KD QD') });
    const sel = autoSelection(g).sort();
    expect(sel).toEqual([c('6C'), c('7H')].sort());
  });
});
