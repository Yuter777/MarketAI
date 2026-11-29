import { describe, expect, it } from 'vitest';
import { chooseMove } from '../src/engine/ai';
import { makeRng } from '../src/engine/deck';
import { applyMove, createGame, currentActor, isLegal } from '../src/engine/game';
import type { AiLevel, GameState } from '../src/engine/types';
import { determinize, unknownCards } from '../src/engine/view';
import { c, cs, position, rules } from './helpers';

/** Swap hidden cards between two opponents: the AI must not notice. */
function shuffleHidden(state: GameState, me: number): GameState {
  const hidden = new Set(unknownCards(state, me));
  const hands = state.hands.map((h) => h.slice());
  const others = hands.map((_, s) => s).filter((s) => s !== me && state.active[s]);
  const a = others[0];
  const b = others[1] ?? -1;
  if (b >= 0) {
    const ia = hands[a].findIndex((x) => hidden.has(x));
    const ib = hands[b].findIndex((x) => hidden.has(x));
    if (ia >= 0 && ib >= 0) [hands[a][ia], hands[b][ib]] = [hands[b][ib], hands[a][ia]];
  } else {
    const deck = state.deck.slice();
    const ia = hands[a].findIndex((x) => hidden.has(x));
    const id = deck.findIndex((x, i) => hidden.has(x) && i < deck.length - 1);
    if (ia >= 0 && id >= 0) [hands[a][ia], deck[id]] = [deck[id], hands[a][ia]];
    return { ...state, hands, deck };
  }
  return { ...state, hands };
}

describe('AI', () => {
  it('never uses hidden information (same public info ⇒ same move)', () => {
    for (const level of ['medium', 'hard'] as AiLevel[]) {
      for (let seed = 1; seed <= 15; seed++) {
        let g = createGame({ settings: rules({ mode: seed % 2 ? '3' : '2' }), seed, humans: [false, false, false] });
        // advance a few random moves
        const r = makeRng(seed);
        for (let i = 0; i < 5 && g.phase !== 'gameOver'; i++) {
          if (g.phase === 'trickEnd') g = applyMove(g, { type: 'collect' });
          const a = currentActor(g);
          if (a === null) break;
          g = applyMove(g, chooseMove('easy', g, a, { rng: r }));
        }
        if (g.phase === 'trickEnd') g = applyMove(g, { type: 'collect' });
        const me = currentActor(g);
        if (me === null) continue;
        const alt = shuffleHidden(g, me);
        const m1 = chooseMove(level, g, me, { rng: makeRng(99), maxPlayouts: 20, timeBudgetMs: 1e9 });
        const m2 = chooseMove(level, alt, me, { rng: makeRng(99), maxPlayouts: 20, timeBudgetMs: 1e9 });
        expect(m2).toEqual(m1);
      }
    }
  });

  it('determinize keeps my hand and public cards, and conserves the deck', () => {
    const g = createGame({ settings: rules({ mode: '4' }), seed: 11, humans: [false, false, false, false] });
    const d = determinize(g, 0, makeRng(3));
    expect(d.hands[0]).toEqual(g.hands[0]);
    // trump-change rule is on by default: the known trump card sits just above the hidden final card
    expect(d.deck[d.deck.length - 2]).toBe(g.trumpCard);
    expect(d.finalCard).toBe(d.deck[d.deck.length - 1]);
    const all = [...d.hands.flat(), ...d.deck].sort((a, b) => a - b);
    expect(all).toEqual(Array.from({ length: 36 }, (_, i) => i));
    expect(d.hands.map((h) => h.length)).toEqual(g.hands.map((h) => h.length));
  });

  it('the hidden final card stays unknown to the AI until it is drawn', () => {
    const g = createGame({ settings: rules({ mode: '2' }), seed: 13, humans: [false, false] });
    expect(unknownCards(g, 0)).toContain(g.finalCard);
    const revealed: GameState = { ...g, trumpChanged: true };
    expect(unknownCards(revealed, 0)).not.toContain(g.finalCard);
  });

  it('determinize with hidden trump puts some trump at the bottom', () => {
    const g = createGame({ settings: rules({ mode: '2', hideTrump: true }), seed: 12, humans: [false, false] });
    for (let i = 0; i < 20; i++) {
      const d = determinize(g, 0, makeRng(i));
      expect(Math.floor(d.deck[d.deck.length - 2] / 9)).toBe(g.trump);
    }
  });

  it('medium beats a cheap lead with a cheap card instead of a trump', () => {
    const s = position({ hands: ['9H 6C 7C 8C', 'KH 6S 7D 8D'], trumpCard: '7S', allAi: true });
    const g = applyMove(s, { type: 'lead', player: 0, cards: cs('9H') });
    const m = chooseMove('medium', g, 1, { rng: makeRng(1) });
    expect(m).toEqual({ type: 'beat', player: 1, cards: [c('KH')] });
  });

  it('medium always declares a combination', () => {
    const s = position({ settings: { combos: 'always' }, hands: ['9C 6C 7C 8D', 'AH 6H 7H 8H'], trumpCard: '9H', allAi: true });
    const g: GameState = { ...s, phase: 'combo', pending: [1], turn: 1, comboLeader: 0 };
    expect(chooseMove('medium', g, 1, { rng: makeRng(1) })).toEqual({ type: 'combo', player: 1, declare: true });
  });

  it('every AI level only returns legal moves', () => {
    for (const level of ['easy', 'medium', 'hard'] as AiLevel[]) {
      let g = createGame({ settings: rules({ mode: '2', combos: 'always' }), seed: 21, humans: [false, false] });
      const rng = makeRng(5);
      for (let i = 0; i < 60 && g.phase !== 'gameOver'; i++) {
        if (g.phase === 'trickEnd') { g = applyMove(g, { type: 'collect' }); continue; }
        if (g.phase === 'roundEnd') { g = applyMove(g, { type: 'nextRound' }); continue; }
        const a = currentActor(g)!;
        const m = chooseMove(level, g, a, { rng, maxPlayouts: 10, timeBudgetMs: 50 });
        expect(isLegal(g, m)).toBe(true);
        g = applyMove(g, m);
      }
    }
  });

  it('medium wins clearly more often than easy (2 players, 300 games)', () => {
    let mediumWins = 0;
    const games = 300;
    for (let seed = 1; seed <= games; seed++) {
      let g = createGame({ settings: rules({ mode: '2' }), seed, humans: [false, false] });
      const rng = makeRng(seed + 1000);
      const levels: AiLevel[] = seed % 2 ? ['medium', 'easy'] : ['easy', 'medium'];
      while (g.phase !== 'gameOver') {
        if (g.phase === 'trickEnd') g = applyMove(g, { type: 'collect' });
        else if (g.phase === 'roundEnd') g = applyMove(g, { type: 'nextRound' });
        else {
          const a = currentActor(g)!;
          g = applyMove(g, chooseMove(levels[a], g, a, { rng }));
        }
      }
      if (levels[g.winnerTeam] === 'medium') mediumWins++;
    }
    expect(mediumWins / games).toBeGreaterThan(0.6);
  });
});
