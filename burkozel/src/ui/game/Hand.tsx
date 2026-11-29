import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { suitOf } from '../../engine/deck';
import type { Card, GameState } from '../../engine/types';
import { comboKindForHuman, useGame } from '../../store/gameStore';
import { CardBack, CardFace } from '../components/Card';
import type { TableLayout } from '../layout';
import { HUMAN, beatableCards, handOrder, isHumanTurn } from './logic';

const SHAKE_A = [0, -9, 9, -6, 6, 0];
const SHAKE_B = [0, 9, -9, 6, -6, 0];
/** How far up a card must be dragged to count as "thrown on the table". */
const DROP_DISTANCE = 60;
/** A quick flick upwards also throws the card, even if it travelled less. */
const FLICK_DISTANCE = 30;
const FLICK_SPEED = 450;
/**
 * A finger that moves less than this between down and up is a tap, not a drag.
 * Real taps on a phone wobble a few pixels; Framer Motion's own `onTap` is not
 * used because, after such a wobble turned into a tiny drag, it stopped
 * answering on that card for good.
 */
const TAP_SLOP = 18;

/**
 * The human's hand: big cards along the bottom edge, always sorted from the
 * left with each suit in its own group. Tap a card to pick it up (a lead picks
 * up its whole suit), or drag it up onto the table. When answering, the cards
 * that can beat stand a little higher with a soft light behind them.
 */
export function Hand({ g, L, hidden }: { g: GameState; L: TableLayout; hidden: boolean }) {
  const selected = useGame((s) => s.selected);
  const shake = useGame((s) => s.shake);
  const tapCard = useGame((s) => s.tapCard);
  const dragPlay = useGame((s) => s.dragPlay);
  const press = useRef<{ card: Card; x: number; y: number } | null>(null);
  // Shake only right after an invalid move (not later when a card gets selected).
  const [shaking, setShaking] = useState(0);
  useEffect(() => {
    if (!shake) return;
    setShaking(shake);
    const t = setTimeout(() => setShaking(0), 350);
    return () => clearTimeout(t);
  }, [shake]);

  const cards = handOrder(g);
  const combo = !!comboKindForHuman(g);
  const canAct = isHumanTurn(g) || combo;
  const beatable = beatableCards(g);
  const blind = g.blind[HUMAN];
  const cw = L.handCard;
  const ch = cw * 1.4;

  // Suit groups: cards of one suit overlap, a gap separates suits.
  const n = cards.length;
  let inStep = cw * 0.56;
  let gapStep = cw * 0.86 + 10;
  const steps = cards.slice(1).map((c, i) => (!blind && suitOf(c) === suitOf(cards[i]) ? inStep : gapStep));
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

  // Our own tap detection: pointer down → up within TAP_SLOP pixels.
  const onPointerDown = (card: Card, e: React.PointerEvent) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const start = { card, x: e.clientX, y: e.clientY };
    press.current = start;
    const finish = (ev: PointerEvent) => {
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (press.current !== start) return;
      press.current = null;
      if (ev.type === 'pointerup' && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < TAP_SLOP) tapCard(card);
    };
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  if (hidden) return null;
  return (
    <>
      {cards.map((card, i) => {
        const isSel = combo || selected.includes(card);
        const canBeat = beatable.has(card);
        const off = i - mid;
        const lift = isSel ? -26 : canBeat ? -12 : 0;
        return (
          <motion.div
            key={card}
            layoutId={`card-${card}`}
            data-card={card}
            role="button"
            aria-pressed={isSel}
            className={['absolute touch-none rounded-[6%]', isSel ? 'card-selected' : ''].join(' ')}
            style={{ left: xs[i], top: L.handTop + off * off * 2.5, zIndex: 20 + i, cursor: canAct ? 'grab' : 'default' }}
            initial={{ opacity: 0, y: -60 }}
            animate={{
              opacity: 1,
              y: lift,
              rotate: off * 3.5,
              x: isSel && shaking ? (shaking % 2 ? SHAKE_A : SHAKE_B) : 0,
            }}
            transition={{ y: { duration: 0.14 }, x: { duration: 0.3 }, opacity: { duration: 0.2 }, layout: { duration: 0.3 } }}
            onPointerDown={(e) => onPointerDown(card, e)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') tapCard(card);
            }}
            tabIndex={0}
            drag={canAct}
            dragSnapToOrigin
            dragElastic={0.6}
            dragMomentum={false}
            whileDrag={{ scale: 1.15, rotate: 0, zIndex: 200 }}
            onDragEnd={(_, info) => {
              const up = -info.offset.y;
              if (up > DROP_DISTANCE || (up > FLICK_DISTANCE && info.velocity.y < -FLICK_SPEED)) dragPlay(card);
            }}
          >
            {canBeat && !isSel && (
              // soft light behind a card that can beat
              <div
                className="pointer-events-none absolute"
                style={{
                  left: -10,
                  top: -10,
                  width: cw + 20,
                  height: ch + 20,
                  borderRadius: cw * 0.14,
                  background: 'radial-gradient(closest-side, rgba(255, 236, 150, 0.55), rgba(255, 236, 150, 0))',
                  filter: 'blur(4px)',
                  zIndex: -1,
                }}
              />
            )}
            {blind ? <CardBack width={cw} /> : <CardFace card={card} width={cw} />}
          </motion.div>
        );
      })}
    </>
  );
}
