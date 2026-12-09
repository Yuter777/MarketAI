import { animate, motion, motionValue, useMotionValue } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { suitOf } from '../../engine/deck';
import type { Card, GameState } from '../../engine/types';
import { comboKindForHuman, useGame } from '../../store/gameStore';
import { cardName } from '../cardArt';
import { CardFace } from '../components/Card';
import type { TableGeom } from '../layout';
import { beatableCards, handOrder, isHumanTurn } from './logic';

const SHAKE_A = [0, -9, 9, -6, 6, 0];
const SHAKE_B = [0, 9, -9, 6, -6, 0];
/** How far up a card must be dragged to count as "thrown on the table". */
const DROP_DISTANCE = 60;
/** A quick flick upwards also throws the card, even if it travelled less. */
const FLICK_DISTANCE = 30;
const FLICK_SPEED = 450;
/** A finger that moves less than this between down and up is a tap (real taps wobble a little). */
const TAP_SLOP = 18;
/** The card starts following the finger after this much movement. */
const DRAG_START = 5;
/** Cards held under the finger are a little bigger. */
const DRAG_SCALE = 1.12;

/** A motion value that never moves (for the cards not being dragged). */
const STILL = motionValue(0);

/** The cards that go with `card` when it is dragged (the same ones `dragPlay` plays). */
function dragGroup(g: GameState, selected: readonly Card[], card: Card): Card[] {
  if (selected.includes(card)) return selected.slice();
  if (g.phase === 'follow' && g.trick) return [...selected, card].slice(-g.trick.count);
  return [card];
}

/**
 * The human's hand: big cards along the bottom edge, running into the white panel,
 * always sorted from the left with each suit in its own group. Tap a card to pick it
 * up (a lead picks up its whole suit), or drag it up onto the table — the cards picked
 * with it come along, all alike. When answering, the cards that can beat stand a
 * little higher with a soft light behind them.
 */
export function Hand({ g, L, hidden }: { g: GameState; L: TableGeom; hidden: boolean }) {
  const selected = useGame((s) => s.selected);
  const shake = useGame((s) => s.shake);
  const tapCard = useGame((s) => s.tapCard);
  const dragPlay = useGame((s) => s.dragPlay);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const [group, setGroup] = useState<Card[] | null>(null);
  const press = useRef<{ card: Card; id: number; x: number; y: number; dragging: boolean; samples: { t: number; y: number }[] } | null>(null);
  // Shake only right after an invalid move (not later when a card gets selected).
  const [shaking, setShaking] = useState(0);
  useEffect(() => {
    if (!shake) return;
    setShaking(shake);
    const tm = setTimeout(() => setShaking(0), 350);
    return () => clearTimeout(tm);
  }, [shake]);

  const cards = useMemo(() => handOrder(g), [g]);
  const combo = !!comboKindForHuman(g);
  const canAct = isHumanTurn(g) || combo;
  const beatable = useMemo(() => beatableCards(g), [g]);
  const cw = L.handCard;
  const ch = cw * 1.4;

  // Suit groups: cards of one suit overlap, a gap separates suits.
  const n = cards.length;
  let inStep = cw * 0.56;
  let gapStep = cw * 0.86 + 10;
  const steps = cards.slice(1).map((c, i) => (suitOf(c) === suitOf(cards[i]) ? inStep : gapStep));
  const raw = cw + steps.reduce((a, b) => a + b, 0);
  const avail = L.w - L.pad * 2;
  if (raw > avail) {
    const f = (avail - cw) / Math.max(1, raw - cw);
    inStep *= f;
    gapStep *= f;
    for (let i = 0; i < steps.length; i++) steps[i] *= f;
  }
  const total = cw + steps.reduce((a, b) => a + b, 0);
  const xs: number[] = [];
  let x = (L.w - total) / 2;
  for (let i = 0; i < n; i++) {
    if (i > 0) x += steps[i - 1];
    xs.push(x);
  }
  const mid = (n - 1) / 2;

  const endDrag = (played: boolean) => {
    if (played) {
      dragX.set(0);
      dragY.set(0);
      setGroup(null);
      return;
    }
    // back into the hand
    void animate(dragX, 0, { duration: 0.2, ease: 'easeOut' });
    void animate(dragY, 0, { duration: 0.2, ease: 'easeOut', onComplete: () => setGroup(null) });
  };

  const onPointerDown = (card: Card, e: React.PointerEvent) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* moves and the release still reach the card */
    }
    press.current = { card, id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false, samples: [{ t: e.timeStamp, y: e.clientY }] };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || e.pointerId !== p.id) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.samples.push({ t: e.timeStamp, y: e.clientY });
    if (p.samples.length > 8) p.samples.shift();
    if (!p.dragging) {
      if (!canAct || Math.hypot(dx, dy) < DRAG_START) return;
      p.dragging = true;
      setGroup(dragGroup(g, selected, p.card));
    }
    dragX.set(dx);
    dragY.set(dy);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || e.pointerId !== p.id) return;
    press.current = null;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.hypot(dx, dy) < TAP_SLOP) {
      if (p.dragging) endDrag(false);
      tapCard(p.card);
      return;
    }
    if (!p.dragging) return;
    const up = -dy;
    const recent = p.samples.filter((s) => e.timeStamp - s.t < 120);
    const first = recent[0] ?? p.samples[p.samples.length - 1];
    const dt = e.timeStamp - first.t;
    const speed = dt > 0 ? ((e.clientY - first.y) / dt) * 1000 : 0;
    const throwIt = up > DROP_DISTANCE || (up > FLICK_DISTANCE && speed < -FLICK_SPEED);
    // play first: the cards' on-screen places (where they were dropped) are measured for the flight
    if (throwIt) dragPlay(p.card);
    endDrag(throwIt && !useGame.getState().game?.hands[0].includes(p.card) ? true : false);
  };

  const onPointerCancel = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || e.pointerId !== p.id) return;
    press.current = null;
    if (p.dragging) endDrag(false);
  };

  if (hidden) return null;
  return (
    <>
      {cards.map((card, i) => {
        const isSel = combo || selected.includes(card);
        const canBeat = beatable.has(card);
        const inGroup = !!group && group.includes(card);
        const off = i - mid;
        const lift = inGroup ? 0 : isSel ? -26 : canBeat ? -12 : 0;
        return (
          // Layers: the card's place in the hand (slides when re-sorted) › the finger's
          // offset while dragged (shared by every card that goes along) › the card itself.
          <motion.div
            key={card}
            className="absolute"
            style={{ left: 0, top: L.handTop + off * off * 2.5, zIndex: inGroup ? 200 + i : 20 + i }}
            initial={{ x: xs[i] }}
            animate={{ x: xs[i] }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <motion.div style={{ x: inGroup ? dragX : STILL, y: inGroup ? dragY : STILL }}>
              <motion.div
                data-card={card}
                aria-label={cardName(card)}
                role="button"
                aria-pressed={isSel}
                className={['touch-none rounded-[6%]', isSel && !inGroup ? 'card-selected' : ''].join(' ')}
                style={{ cursor: canAct ? 'grab' : 'default' }}
                initial={{ opacity: 0, y: -60 }}
                animate={{
                  opacity: 1,
                  y: lift,
                  rotate: inGroup ? 0 : off * 3.5,
                  scale: inGroup ? DRAG_SCALE : 1,
                  x: isSel && shaking ? (shaking % 2 ? SHAKE_A : SHAKE_B) : 0,
                }}
                transition={{ y: { duration: 0.14 }, x: { duration: 0.3 }, opacity: { duration: 0.2 }, scale: { duration: 0.12 }, rotate: { duration: 0.12 } }}
                onPointerDown={(e) => onPointerDown(card, e)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                onLostPointerCapture={onPointerCancel}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    tapCard(card);
                  }
                }}
                tabIndex={0}
              >
                {canBeat && !isSel && !inGroup && (
                  // soft light behind a card that can beat (a plain gradient: cheap to draw)
                  <div
                    className="pointer-events-none absolute"
                    style={{
                      left: -14,
                      top: -14,
                      width: cw + 28,
                      height: ch + 28,
                      borderRadius: cw * 0.16,
                      background: 'radial-gradient(closest-side, rgba(255, 236, 150, 0.5), rgba(255, 236, 150, 0.18) 70%, rgba(255, 236, 150, 0))',
                      zIndex: -1,
                    }}
                  />
                )}
                <CardFace card={card} width={cw} />
              </motion.div>
            </motion.div>
          </motion.div>
        );
      })}
    </>
  );
}
