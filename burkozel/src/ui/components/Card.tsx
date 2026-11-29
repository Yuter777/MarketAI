import { memo } from 'react';
import { rankOf, suitOf } from '../../engine/deck';
import type { Card as CardT, Suit } from '../../engine/types';
import { RANK_LABELS } from '../../i18n';
import { useSettings, type CardBackStyle } from '../../store/settings';
import { SUIT_COLOR, SUIT_PATHS } from './SuitIcon';

/** Card art is drawn in a 200×280 box. */
const W = 200;
const H = 280;

const COL = { L: 64, C: 100, R: 136 };

/** Pip layouts for 6..10 (rank index 0..3 and 7). [x, y] */
const PIPS: Record<number, [number, number][]> = {
  0: [[COL.L, 72], [COL.R, 72], [COL.L, 140], [COL.R, 140], [COL.L, 208], [COL.R, 208]],
  1: [[COL.L, 72], [COL.R, 72], [COL.C, 106], [COL.L, 140], [COL.R, 140], [COL.L, 208], [COL.R, 208]],
  2: [[COL.L, 72], [COL.R, 72], [COL.C, 106], [COL.L, 140], [COL.R, 140], [COL.C, 174], [COL.L, 208], [COL.R, 208]],
  3: [[COL.L, 70], [COL.R, 70], [COL.L, 116], [COL.R, 116], [COL.C, 140], [COL.L, 164], [COL.R, 164], [COL.L, 210], [COL.R, 210]],
  7: [[COL.L, 70], [COL.R, 70], [COL.C, 93], [COL.L, 116], [COL.R, 116], [COL.L, 164], [COL.R, 164], [COL.C, 187], [COL.L, 210], [COL.R, 210]],
};

function Pip({ suit, x, y, size, flip }: { suit: Suit; x: number; y: number; size: number; flip?: boolean }) {
  const s = size / 100;
  return (
    <path
      d={SUIT_PATHS[suit]}
      fill={SUIT_COLOR[suit]}
      transform={`translate(${x - size / 2} ${y - size / 2}) ${flip ? `rotate(180 ${size / 2} ${size / 2})` : ''} scale(${s})`}
    />
  );
}

/** Court emblems (original geometric crowns / cap). */
function Emblem({ rank, color }: { rank: number; color: string }) {
  if (rank === 6) {
    // King: three-peak crown
    return (
      <g>
        <path d="M70 92 L76 62 L90 78 L100 54 L110 78 L124 62 L130 92 Z" fill={color} opacity="0.9" />
        <rect x="70" y="92" width="60" height="9" rx="2" fill={color} />
        <circle cx="76" cy="60" r="4" fill="#e3b341" />
        <circle cx="100" cy="51" r="4.5" fill="#e3b341" />
        <circle cx="124" cy="60" r="4" fill="#e3b341" />
      </g>
    );
  }
  if (rank === 5) {
    // Queen: rounded tiara
    return (
      <g>
        <path d="M72 96 C72 80 80 68 86 74 C90 62 96 58 100 66 C104 58 110 62 114 74 C120 68 128 80 128 96 Z" fill={color} opacity="0.9" />
        <rect x="72" y="94" width="56" height="8" rx="3" fill={color} />
        <circle cx="100" cy="60" r="5" fill="#e3b341" />
        <circle cx="86" cy="70" r="3" fill="#e3b341" />
        <circle cx="114" cy="70" r="3" fill="#e3b341" />
      </g>
    );
  }
  // Jack: feathered cap
  return (
    <g>
      <path d="M74 98 C76 78 92 68 112 70 C122 71 128 78 128 86 L128 98 Z" fill={color} opacity="0.9" />
      <path d="M112 70 C120 56 134 52 142 56 C132 60 124 66 118 74 Z" fill="#e3b341" />
      <rect x="72" y="96" width="58" height="7" rx="3" fill={color} />
    </g>
  );
}

interface FaceProps {
  card: CardT;
  width: number;
}

export const CardFace = memo(function CardFace({ card, width }: FaceProps) {
  const lang = useSettings((s) => s.lang);
  const suit = suitOf(card);
  const rank = rankOf(card);
  const label = RANK_LABELS[lang][rank];
  const color = SUIT_COLOR[suit];
  const isCourt = rank >= 4 && rank <= 6;
  const corner = (
    <g>
      <text x="22" y="46" textAnchor="middle" fontSize={label.length > 1 ? 34 : 40} fontWeight="700" fill={color} fontFamily="Georgia, 'Times New Roman', serif">
        {label}
      </text>
      <Pip suit={suit} x={22} y={70} size={26} />
    </g>
  );
  return (
    <svg width={width} height={width * 1.4} viewBox={`0 0 ${W} ${H}`} className="block select-none" aria-label={`${label}`}>
      <rect x="2" y="2" width={W - 4} height={H - 4} rx="16" fill="#fffdf8" stroke="#c9c2b4" strokeWidth="3" />
      {corner}
      <g transform={`rotate(180 ${W / 2} ${H / 2})`}>{corner}</g>
      {rank <= 3 || rank === 7 ? (
        PIPS[rank].map(([x, y], i) => <Pip key={i} suit={suit} x={x} y={y} size={36} flip={y > 150} />)
      ) : rank === 8 ? (
        <g>
          <circle cx="100" cy="140" r="62" fill={color} opacity="0.06" />
          <Pip suit={suit} x={100} y={140} size={96} />
        </g>
      ) : isCourt ? (
        <g>
          <rect x="44" y="40" width="112" height="200" rx="10" fill={suit >= 2 ? '#fbeaea' : '#eceff4'} stroke={color} strokeWidth="2.5" />
          <rect x="51" y="47" width="98" height="186" rx="7" fill="none" stroke="#e3b341" strokeWidth="1.5" strokeDasharray="4 3" />
          <g transform="translate(0 14)">
            <Emblem rank={rank} color={color} />
          </g>
          <text x="100" y="178" textAnchor="middle" fontSize="66" fontWeight="700" fill={color} fontFamily="Georgia, 'Times New Roman', serif">
            {label}
          </text>
          <Pip suit={suit} x={100} y={212} size={34} />
        </g>
      ) : null}
    </svg>
  );
});

const BACK_COLORS: Record<CardBackStyle, { bg: string; fg: string; edge: string }> = {
  lattice: { bg: '#1f3b73', fg: '#6f8fd1', edge: '#0f2149' },
  diamond: { bg: '#7a1c2b', fg: '#d9a35f', edge: '#4a0f19' },
  dots: { bg: '#0f5a46', fg: '#7fd1b0', edge: '#06392c' },
  star: { bg: '#123c46', fg: '#e3b341', edge: '#08252c' },
};

/** Shared <defs> for card backs, rendered once in the app. */
export function CardDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <pattern id="bk-lattice" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="20" height="20" fill={BACK_COLORS.lattice.bg} />
          <path d="M0 10 H20 M10 0 V20" stroke={BACK_COLORS.lattice.fg} strokeWidth="2.2" opacity="0.7" />
        </pattern>
        <pattern id="bk-diamond" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill={BACK_COLORS.diamond.bg} />
          <path d="M12 2 L22 12 L12 22 L2 12 Z" fill="none" stroke={BACK_COLORS.diamond.fg} strokeWidth="1.8" opacity="0.85" />
          <circle cx="12" cy="12" r="2" fill={BACK_COLORS.diamond.fg} />
        </pattern>
        <pattern id="bk-dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill={BACK_COLORS.dots.bg} />
          <circle cx="4" cy="4" r="2.4" fill={BACK_COLORS.dots.fg} opacity="0.75" />
          <circle cx="12" cy="12" r="2.4" fill={BACK_COLORS.dots.fg} opacity="0.45" />
        </pattern>
        <pattern id="bk-star" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill={BACK_COLORS.star.bg} />
          {/* eight-point star (two overlapping squares) with connecting lines */}
          <rect x="11" y="11" width="18" height="18" fill="none" stroke={BACK_COLORS.star.fg} strokeWidth="1.6" />
          <rect x="11" y="11" width="18" height="18" fill="none" stroke={BACK_COLORS.star.fg} strokeWidth="1.6" transform="rotate(45 20 20)" />
          <path d="M0 0 L7.3 7.3 M40 0 L32.7 7.3 M0 40 L7.3 32.7 M40 40 L32.7 32.7" stroke={BACK_COLORS.star.fg} strokeWidth="1.2" opacity="0.6" />
          <circle cx="20" cy="20" r="3" fill={BACK_COLORS.star.fg} />
        </pattern>
      </defs>
    </svg>
  );
}

export const CardBack = memo(function CardBack({ width, style }: { width: number; style?: CardBackStyle }) {
  const chosen = useSettings((s) => s.cardBack);
  const st = style ?? chosen;
  const c = BACK_COLORS[st];
  return (
    <svg width={width} height={width * 1.4} viewBox={`0 0 ${W} ${H}`} className="block select-none" aria-hidden="true">
      <rect x="2" y="2" width={W - 4} height={H - 4} rx="16" fill="#fffdf8" stroke={c.edge} strokeWidth="3" />
      <rect x="14" y="14" width={W - 28} height={H - 28} rx="10" fill={`url(#bk-${st})`} stroke={c.fg} strokeWidth="3" />
      <rect x="24" y="24" width={W - 48} height={H - 48} rx="6" fill="none" stroke={c.fg} strokeWidth="1.5" opacity="0.6" />
    </svg>
  );
});
