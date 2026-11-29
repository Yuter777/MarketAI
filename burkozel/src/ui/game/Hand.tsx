import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { GameState } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { CardBack, CardFace } from '../components/Card';
import type { TableLayout } from '../layout';
import { HUMAN, handSlots, isHumanTurn, playableCards } from './logic';

const SHAKE_A = [0, -9, 9, -6, 6, 0];
const SHAKE_B = [0, 9, -9, 6, -6, 0];

/** The human's hand in its framed zone. Tap a card to select it; selected cards rise 20 px. */
export function Hand({ g, L, hidden, comboSelected }: { g: GameState; L: TableLayout; hidden: boolean; comboSelected: boolean }) {
  const selected = useGame((s) => s.selected);
  const shake = useGame((s) => s.shake);
  // Shake only right after an invalid tap (not later when a card gets selected).
  const [shaking, setShaking] = useState(0);
  useEffect(() => {
    if (!shake) return;
    setShaking(shake);
    const t = setTimeout(() => setShaking(0), 350);
    return () => clearTimeout(t);
  }, [shake]);
  const tapCard = useGame((s) => s.tapCard);
  const sort = useSettings((s) => s.sort);
  const highlight = useSettings((s) => s.highlight);
  const zone = L.handZone;
  const cw = L.handCard;
  const slots = handSlots(g, sort, cw, zone.w);
  const playable = highlight ? playableCards(g, selected) : null;
  const interactive = isHumanTurn(g);
  const blind = g.blind[HUMAN];
  const baseY = zone.y + zone.h - cw * 1.4 - 6;

  return (
    <>
      <div
        className="pointer-events-none absolute rounded-2xl border border-[#d9c24a]/60 bg-black/15"
        style={{ left: zone.x, top: zone.y, width: zone.w, height: zone.h }}
      />
      {!hidden &&
        slots.map(({ card, x }, i) => {
          const isSel = comboSelected || selected.includes(card);
          const dim = !!playable && !playable.has(card) && !isSel;
          return (
            <motion.button
              key={card}
              layoutId={`card-${card}`}
              type="button"
              data-card={card}
              aria-pressed={isSel}
              onClick={() => tapCard(card)}
              className={['absolute rounded-[9%] outline-none', isSel ? 'card-selected' : '', dim ? 'card-dim' : ''].join(' ')}
              style={{ left: zone.x + x, top: baseY, zIndex: 20 + i, cursor: interactive ? 'pointer' : 'default' }}
              initial={{ opacity: 0, y: -40 }}
              animate={{
                opacity: 1,
                y: isSel ? -20 : 0,
                x: isSel && shaking ? (shaking % 2 ? SHAKE_A : SHAKE_B) : 0,
              }}
              transition={{ y: { duration: 0.12 }, x: { duration: 0.3 }, opacity: { duration: 0.2 }, layout: { duration: 0.3 } }}
            >
              {blind ? <CardBack width={cw} /> : <CardFace card={card} width={cw} />}
            </motion.button>
          );
        })}
    </>
  );
}
