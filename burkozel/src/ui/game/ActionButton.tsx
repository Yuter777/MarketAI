import { AnimatePresence, motion } from 'framer-motion';
import { bestPlay, maxLeadCount } from '../../engine/game';
import { allSameSuit, findCover } from '../../engine/rules';
import type { GameState } from '../../engine/types';
import { useT, type TKey } from '../../i18n';
import { comboKindForHuman, useGame } from '../../store/gameStore';
import type { TableLayout } from '../layout';
import { HUMAN, isHumanTurn } from './logic';

/**
 * One clear button above the hand that says what will happen:
 * "Lead", "Beat", "Throw" or "BURA!". Until the choice is complete it shows
 * a hint with how many cards to pick instead.
 */
export function ActionButton({ g, L }: { g: GameState; L: TableLayout }) {
  const t = useT();
  const selected = useGame((s) => s.selected);
  const tapTable = useGame((s) => s.tapTable);
  const combo = comboKindForHuman(g);

  let label: string | null = null;
  let hint: string | null = null;
  if (combo) {
    label = `${t(`combo_${combo}` as TKey)}! · ${t('actLead')}`;
  } else if (isHumanTurn(g)) {
    const blind = g.blind[HUMAN];
    if (g.phase === 'lead') {
      const ok = blind ? selected.length === 1 : selected.length >= 1 && selected.length <= maxLeadCount(g) && allSameSuit(selected);
      if (ok) label = blind ? t('actPlay') : selected.length > 1 ? `${t('actLead')} · ${selected.length}` : t('actLead');
      else hint = t('pickLead');
    } else if (g.trick) {
      const k = g.trick.count;
      if (selected.length === k) {
        if (blind) label = t('actPlay');
        else label = findCover(bestPlay(g.trick).cards, selected, g.trump) ? t('actBeat') : t('actThrow');
      } else hint = t('pickN', { k, sel: selected.length });
    }
  }

  const top = L.info.y - 58;
  return (
    <AnimatePresence mode="wait">
      {label ? (
        <motion.button
          key={`b-${label}`}
          type="button"
          className="btn-gold absolute z-[60] flex items-center gap-2"
          style={{ right: L.pad + 4, top, minHeight: 50 }}
          initial={{ opacity: 0, scale: 0.8, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.15 }}
          onClick={tapTable}
        >
          {label}
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
        </motion.button>
      ) : hint ? (
        <motion.div
          key={`h-${hint}`}
          className="pointer-events-none absolute z-[60] rounded-full bg-black/45 px-3 py-2 text-[14px] font-bold text-white/90"
          style={{ right: L.pad + 4, top: top + 6, maxWidth: L.w * 0.62 }}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          {hint}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
