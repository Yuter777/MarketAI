import { describe, expect, it } from 'vitest';
import { applyMove, forfeit, hasForfeited } from '../src/engine/game';
import { seatView } from '../src/engine/online';
import type { GameState } from '../src/engine/types';
import { cs, position } from './helpers';

/** Online: a player who does not move in time (or leaves) loses. */
describe('losing on time (online)', () => {
  it('with two players the other one wins at once', () => {
    const g0 = position({ settings: { combos: 'off', redeal: false }, hands: ['6H 7H 8H 9H', 'AS AC AD AH'], trumpCard: '6S' });
    const g = forfeit(g0, 0);
    expect(g.phase).toBe('gameOver');
    expect(g.winnerTeam).toBe(g.players[1].team);
    expect(g.teams[g.players[0].team].out).toBe(true);
    expect(g.events.map((e) => e.type)).toEqual(['forfeit', 'gameOver']);
  });

  it('with three players the game goes on; the team leaves at the end of the round', () => {
    const base = position({ settings: { combos: 'off', redeal: false }, hands: ['6H', '7H', 'AH'], trumpCard: '6S', leader: 0 });
    const rest = cs('AS 10S KS QS JS 9S 8S 7S 6S 10H KH QH JH 9H 8H AD 10D KD QD JD 9D 8D 7D 6D AC 10C KC QC JC 9C 8C 7C 6C');
    const g0: GameState = { ...base, deck: [], taken: [rest.slice(0, 16), rest.slice(16), []] };

    let g = forfeit(g0, 1);
    expect(g.phase).toBe('lead');
    expect(hasForfeited(g, 1)).toBe(true);
    expect(g.teams[1].out).toBe(false); // still finishing this round
    // a second call changes nothing
    expect(forfeit(g, 1)).toBe(g);

    g = applyMove(g, { type: 'lead', player: 0, cards: cs('6H') });
    g = applyMove(g, { type: 'discard', player: 1, cards: cs('7H') });
    g = applyMove(g, { type: 'beat', player: 2, cards: cs('AH') });
    g = applyMove(g, { type: 'collect' });
    expect(g.phase).toBe('roundEnd');
    expect(g.teams[1].out).toBe(true);
    expect(g.roundResult!.eliminated).toContain(1);

    const n = applyMove(g, { type: 'nextRound' });
    expect(n.active).toEqual([true, false, true]);
  });

  it('if the last other team runs out of time too, the remaining one wins', () => {
    const base = position({ settings: { combos: 'off', redeal: false }, hands: ['6H 7H', '8H 9H', 'AH AS'], trumpCard: '6S' });
    let g = forfeit(base, 1);
    expect(g.phase).toBe('lead');
    g = forfeit(g, 2);
    expect(g.phase).toBe('gameOver');
    expect(g.winnerTeam).toBe(0);
  });

  it('a 2×2 team loses together', () => {
    const base = position({ settings: { mode: '2x2', combos: 'off', redeal: false }, hands: ['6H', '7H', '8H', '9H'], trumpCard: '6S' });
    const g = forfeit(base, 2);
    expect(g.phase).toBe('gameOver');
    expect(g.winnerTeam).toBe(base.players[1].team);
    expect(g.teams[base.players[0].team].out).toBe(true);
  });

  it('online views carry the forfeit to every player, seats turned', () => {
    const base = position({ settings: { combos: 'off', redeal: false }, hands: ['6H', '7H', 'AH'], trumpCard: '6S' });
    const g = forfeit(base, 2);
    const v = seatView(g, 1); // seat 1 sees seat 2 as seat 1
    expect(v.events).toEqual([{ type: 'forfeit', player: 1 }]);
    expect(v.teams[v.players[1].team].forfeit).toBe(true);
  });
});
