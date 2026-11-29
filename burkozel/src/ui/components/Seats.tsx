import { motion } from 'framer-motion';
import { sumPoints } from '../../engine/deck';
import type { GameState } from '../../engine/types';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import { seatName } from '../names';
import { CardBack, CardFace } from './Card';
import { Icon } from './Icon';

const AVATAR_COLORS = ['#e3b341', '#5aa9e6', '#e76f51', '#8ac926'];

interface SeatProps {
  state: GameState;
  seat: number;
  cardWidth: number;
  thinking: boolean;
}

/** Name plate: avatar, name, penalty bar, optional round points. */
export function NamePlate({ state, seat, thinking }: Omit<SeatProps, 'cardWidth'>) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const showPoints = useSettings((s) => s.showPoints);
  const p = state.players[seat];
  const team = state.teams[p.team];
  const out = !state.active[seat];
  const limit = state.settings.penaltyLimit;
  const pts = sumPoints(state.taken[seat]);
  const teamMode = state.settings.mode === '2x2';
  const partner = teamMode && p.team === state.players[0].team && seat !== 0;
  const name = seatName(seat, lang);
  return (
    <div
      className={[
        'flex items-center gap-2 rounded-full bg-black/35 py-1 pl-1 pr-3 text-white shadow-md backdrop-blur-sm',
        thinking ? 'ring-2 ring-amber-300 seat-thinking' : 'ring-1 ring-white/10',
        out ? 'opacity-50' : '',
      ].join(' ')}
    >
      <div
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold text-black/80"
        style={{ background: AVATAR_COLORS[seat % 4] }}
      >
        {name.slice(0, 1)}
      </div>
      <div className="min-w-0 leading-tight">
        <div className="flex items-center gap-1 text-[13px] font-semibold">
          <span className="truncate">{name}</span>
          {partner && <Icon name="partner" size={14} className="text-sky-300" />}
          {state.blind[seat] && <Icon name="eyeOff" size={14} className="text-purple-300" />}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-white/80">
          <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/15" title={t('penalty')}>
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(100, (team.penalty / limit) * 100)}%`,
                background: team.penalty >= limit * 0.66 ? '#ef4444' : team.penalty >= limit * 0.33 ? '#f59e0b' : '#22c55e',
              }}
            />
          </div>
          <span>
            {team.penalty}/{limit}
          </span>
          {showPoints && !out && <span className="rounded bg-white/15 px-1 font-semibold text-amber-200">{pts}</span>}
        </div>
      </div>
    </div>
  );
}

/** A small fan of face-down cards. */
export function OpponentFan({ count, width }: { count: number; width: number }) {
  const step = width * 0.4;
  return (
    <div className="relative" style={{ width: width + step * Math.max(0, count - 1), height: width * 1.4 }}>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute top-0"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0, rotate: (i - (count - 1) / 2) * 7 }}
          style={{ left: i * step }}
        >
          <CardBack width={width} />
        </motion.div>
      ))}
    </div>
  );
}

/** A side opponent: card fan above the name plate. */
export function OpponentSeat({ state, seat, cardWidth, thinking }: SeatProps) {
  return (
    <div className="flex flex-col items-center gap-1">
      <OpponentFan count={state.hands[seat].length} width={cardWidth} />
      <NamePlate state={state} seat={seat} thinking={thinking} />
    </div>
  );
}

/** Deck with the trump card peeking out underneath. */
export function DeckPile({ state, cardWidth }: { state: GameState; cardWidth: number }) {
  const t = useT();
  const n = state.deck.length;
  const trumpInDeck = state.trumpHolder === -1 && n > 0;
  const showFace = !state.settings.hideTrump;
  const layers = Math.min(3, Math.max(0, n - 1));
  return (
    <div className="relative flex items-center" style={{ width: cardWidth * 2.1, height: cardWidth * 1.45 }}>
      {trumpInDeck && (
        <div className="absolute" style={{ left: cardWidth * 0.55, top: cardWidth * 0.2, transform: 'rotate(90deg)' }}>
          {showFace ? <CardFace card={state.trumpCard} width={cardWidth} /> : <CardBack width={cardWidth} />}
        </div>
      )}
      {Array.from({ length: layers }).map((_, i) => (
        <div key={i} className="absolute" style={{ left: i * 1.5, top: -i * 1.5 }}>
          <CardBack width={cardWidth} />
        </div>
      ))}
      {n > 1 && (
        <div className="absolute grid place-items-center rounded-full bg-black/70 text-[11px] font-bold text-white" style={{ left: cardWidth * 0.18, top: cardWidth * 0.5, width: cardWidth * 0.64, height: cardWidth * 0.42 }} title={t('deck')}>
          {n}
        </div>
      )}
    </div>
  );
}
