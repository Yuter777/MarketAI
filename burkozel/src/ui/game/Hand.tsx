import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { GameState } from '../../engine/types';
import { comboKindForHuman, useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { CardBack, CardFace } from '../components/Card';
import type { TableLayout } from '../layout';
import { HUMAN, handOrder, isHumanTurn, playableCards } from './logic';

const SHAKE_A = [0, -9, 9, -6, 6, 0];
const SHAKE_B = [0, 9, -9, 6, -6, 0];
/** How far up a card must be dragged to count as "thrown on the table". */
const DROP_DISTANCE = 70;

/**
 * The human's hand: big cards fanned along the bottom edge (no frame).
 * Tap a card to select it, or drag it up onto the table to play it —
 * a dragged card grows a little, like picking it up.
 */
export function Hand({ g, L, hidden }: { g: GameState; L: TableLayout; hidden: boolean }) {
  const selected = useGame((s) => s.selected);
  const shake = useGame((s) => s.shake);
  const tapCard = useGame((s) => s.tapCard);
  const dragPlay = useGame((s) => s.dragPlay);
  const sort = useSettings((s) => s.sort);
  const highlight = useSettings((s) => s.highlight);
  // Shake only right after an invalid move (not later when a card gets selected).
  const [shaking, setShaking] = useState(0);
  useEffect(() => {
    if (!shake) return;
    setShaking(shake);
    const t = setTimeout(() => setShaking(0), 350);
    return () => clearTimeout(t);
  }, [shake]);

  const cards = handOrder(g, sort);
  const combo = !!comboKindForHuman(g);
  const canAct = isHumanTurn(g) || combo;
  const playable = highlight ? playableCards(g, selected) : null;
  const blind = g.blind[HUMAN];
  const cw = L.handCard;
  const n = cards.length;
  const avail = L.w - L.pad * 2;
  const step = n > 1 ? Math.min(cw * 0.8, (avail - cw) / (n - 1)) : 0;
  const total = cw + step * Math.max(0, n - 1);
  const x0 = (L.w - total) / 2;
  const mid = (n - 1) / 2;

  if (hidden) return null;
  return (
    <>
      {cards.map((card, i) => {
        const isSel = combo || selected.includes(card);
        const dim = !!playable && !playable.has(card) && !isSel;
        const off = i - mid;
        return (
          <motion.div
            key={card}
            layoutId={`card-${card}`}
            data-card={card}
            role="button"
            aria-pressed={isSel}
            className={['absolute touch-none rounded-[6%]', isSel ? 'card-selected' : '', dim ? 'card-dim' : ''].join(' ')}
            style={{ left: x0 + i * step, top: L.handTop + off * off * 3, zIndex: 20 + i, cursor: canAct ? 'grab' : 'default' }}
            initial={{ opacity: 0, y: -60 }}
            animate={{
              opacity: 1,
              y: isSel ? -24 : 0,
              rotate: off * 4,
              x: isSel && shaking ? (shaking % 2 ? SHAKE_A : SHAKE_B) : 0,
            }}
            transition={{ y: { duration: 0.12 }, x: { duration: 0.3 }, opacity: { duration: 0.2 }, layout: { duration: 0.3 } }}
            onTap={() => tapCard(card)}
            drag={canAct}
            dragSnapToOrigin
            dragElastic={0.6}
            dragMomentum={false}
            whileDrag={{ scale: 1.15, rotate: 0, zIndex: 200 }}
            onDragEnd={(_, info) => {
              if (info.offset.y < -DROP_DISTANCE) dragPlay(card);
            }}
          >
            {blind ? <CardBack width={cw} /> : <CardFace card={card} width={cw} />}
          </motion.div>
        );
      })}
    </>
  );
}
