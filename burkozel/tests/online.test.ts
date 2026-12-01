import { describe, expect, it } from 'vitest';
import { chooseMove } from '../src/engine/ai';
import { makeRng } from '../src/engine/deck';
import { applyMove, createGame, currentActor, legalMoves } from '../src/engine/game';
import { HIDDEN_FINAL, moveForSeat, realCardsIn, seatView } from '../src/engine/online';
import type { GameState, Move, RuleSettings } from '../src/engine/types';
import { knownMask } from '../src/engine/view';
import { rules } from './helpers';

/** Play a whole game with easy AIs, calling `check` before every step. */
function walk(settings: RuleSettings, seed: number, check: (g: GameState) => void): number {
  const n = settings.mode === '2' ? 2 : settings.mode === '3' ? 3 : 4;
  let g = createGame({ settings, seed, humans: new Array(n).fill(true) });
  const rng = makeRng(seed);
  let steps = 0;
  while (g.phase !== 'gameOver' && steps < 5000) {
    check(g);
    let move: Move;
    if (g.phase === 'trickEnd') move = { type: 'collect' };
    else if (g.phase === 'roundEnd') move = { type: 'nextRound' };
    else {
      const actor = currentActor(g)!;
      move = chooseMove('easy', g, actor, { rng });
    }
    g = applyMove(g, move);
    steps++;
  }
  check(g);
  return steps;
}

const MODES: RuleSettings[] = [
  rules({ mode: '2' }),
  rules({ mode: '3' }),
  rules({ mode: '4' }),
  rules({ mode: '2x2' }),
  rules({ mode: '4', trumpChange: false, redeal: true, buraWinsRound: true }),
];

describe('online seat views', () => {
  it('a view never shows a card its reader may not know (all modes, whole games)', () => {
    let checked = 0;
    for (const settings of MODES) {
      for (let seed = 1; seed <= 6; seed++) {
        walk(settings, seed, (g) => {
          for (let seat = 0; seat < g.numSeats; seat++) {
            const known = knownMask(g, seat);
            const view = seatView(g, seat);
            for (const c of realCardsIn(view)) {
              if (!known[c]) throw new Error(`seat ${seat} sees hidden card ${c} (phase ${g.phase})`);
            }
            expect(view.rng).toBe(0);
            checked++;
          }
        });
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('the reader is seat 0: own hand, turn and teams line up after turning the table', () => {
    for (const settings of MODES) {
      walk(settings, 3, (g) => {
        const n = g.numSeats;
        for (let seat = 0; seat < n; seat++) {
          const v = seatView(g, seat);
          expect(v.hands[0]).toEqual(g.hands[seat]);
          expect(v.turn).toBe((g.turn - seat + n) % n);
          expect(v.players[0].team).toBe(g.players[seat].team);
          for (let s = 0; s < n; s++) {
            expect(v.hands[s].length).toBe(g.hands[(s + seat) % n].length);
            expect(v.teams[v.players[s].team].members).toContain(s);
          }
          if (g.trick) expect(v.trick!.leader).toBe((g.trick.leader - seat + n) % n);
        }
      });
    }
  });

  it('on the reader’s turn the view offers exactly the real legal moves', () => {
    let turns = 0;
    for (const settings of MODES) {
      walk(settings, 5, (g) => {
        const actor = currentActor(g);
        if (actor === null || (g.phase !== 'lead' && g.phase !== 'follow' && g.phase !== 'combo')) return;
        const view = seatView(g, actor);
        const fromView = legalMoves(view).map((m) => JSON.stringify(moveForSeat(m, actor)));
        const real = legalMoves(g).map((m) => JSON.stringify(m));
        expect(fromView.sort()).toEqual(real.sort());
        turns++;
      });
    }
    expect(turns).toBeGreaterThan(100);
  });

  it('the face-down last card stays hidden until it is drawn and turned up', () => {
    const g = createGame({ settings: rules({ mode: '2', trumpChange: true }), seed: 9, humans: [true, true] });
    const v = seatView(g, 1);
    expect(v.finalCard).toBe(HIDDEN_FINAL);
    expect(realCardsIn(v).has(g.finalCard)).toBe(false);
    const turned: GameState = { ...g, trumpChanged: true, finalHolder: 0, trump: Math.floor(g.finalCard / 9) as GameState['trump'] };
    expect(seatView(turned, 1).finalCard).toBe(g.finalCard);
  });
});
