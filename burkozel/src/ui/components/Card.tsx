import { memo } from 'react';
import { rankOf, suitOf } from '../../engine/deck';
import type { Card as CardT, Suit } from '../../engine/types';
import { useSettings, type CardBackStyle, type IndexStyle } from '../../store/settings';
import { SUIT_COLOR, SUIT_PATHS } from './SuitIcon';

/** Card art is drawn in a 200×280 box; everything here is original vector art. */
const W = 200;
const H = 280;
const SERIF = "Georgia, 'Times New Roman', serif";

export const INDEX_LABELS: Record<IndexStyle, string[]> = {
  cyr: ['6', '7', '8', '9', 'В', 'Д', 'К', '10', 'Т'],
  lat: ['6', '7', '8', '9', 'V', 'D', 'K', '10', 'T'],
  intl: ['6', '7', '8', '9', 'J', 'Q', 'K', '10', 'A'],
};

const COL = { L: 64, C: 100, R: 136 };

/** Traditional pip layouts for 6..10 (rank index 0..3 and 7). [x, y] */
const PIPS: Record<number, [number, number][]> = {
  0: [[COL.L, 72], [COL.R, 72], [COL.L, 140], [COL.R, 140], [COL.L, 208], [COL.R, 208]],
  1: [[COL.L, 72], [COL.R, 72], [COL.C, 106], [COL.L, 140], [COL.R, 140], [COL.L, 208], [COL.R, 208]],
  2: [[COL.L, 72], [COL.R, 72], [COL.C, 106], [COL.L, 140], [COL.R, 140], [COL.C, 174], [COL.L, 208], [COL.R, 208]],
  3: [[COL.L, 70], [COL.R, 70], [COL.L, 116], [COL.R, 116], [COL.C, 140], [COL.L, 164], [COL.R, 164], [COL.L, 210], [COL.R, 210]],
  7: [[COL.L, 70], [COL.R, 70], [COL.C, 93], [COL.L, 116], [COL.R, 116], [COL.L, 164], [COL.R, 164], [COL.C, 187], [COL.L, 210], [COL.R, 210]],
};

const RED = '#d6242b';
const INK = '#1d1f24';
const GOLD = '#e0b43a';
const SKIN = '#f3d3b0';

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

/** Upper half of a court card: a simple stylised bust. The lower half is the same, rotated. */
function CourtHalf({ rank, suit }: { rank: number; suit: Suit }) {
  const robe = suit >= 2 ? RED : INK;
  const trim = GOLD;
  return (
    <g>
      {/* robe / shoulders */}
      <path d="M48 140 C50 116 70 104 100 104 C130 104 150 116 152 140 Z" fill={robe} />
      <path d="M86 106 L100 132 L114 106" fill="none" stroke={trim} strokeWidth="4" />
      <path d="M50 134 C80 128 120 128 150 134" fill="none" stroke={trim} strokeWidth="3" opacity="0.8" />
      {rank === 5 && <path d="M66 112 C62 96 66 70 78 60 L80 104 Z M134 112 C138 96 134 70 122 60 L120 104 Z" fill="#7a4a24" />}
      {/* neck + head */}
      <rect x="93" y="92" width="14" height="14" fill={SKIN} />
      <circle cx="100" cy="80" r="18" fill={SKIN} stroke="#c9a07c" strokeWidth="1" />
      <circle cx="94" cy="78" r="1.8" fill={INK} />
      <circle cx="106" cy="78" r="1.8" fill={INK} />
      {rank === 6 && (
        <g>
          {/* king: beard + three-peak crown */}
          <path d="M84 84 C86 104 114 104 116 84 C110 92 90 92 84 84 Z" fill="#6b4423" />
          <path d="M80 64 L84 44 L92 56 L100 40 L108 56 L116 44 L120 64 Z" fill={trim} stroke="#a37d1f" strokeWidth="1.5" />
          <circle cx="100" cy="46" r="3" fill={RED} />
        </g>
      )}
      {rank === 5 && (
        <g>
          {/* queen: long hair + small tiara */}
          <path d="M82 80 C80 58 120 58 118 80 C114 66 86 66 82 80 Z" fill="#7a4a24" />
          <path d="M86 62 L90 52 L95 58 L100 48 L105 58 L110 52 L114 62 Z" fill={trim} />
          <circle cx="100" cy="88" r="2.5" fill={RED} />
        </g>
      )}
      {rank === 4 && (
        <g>
          {/* jack: cap with feather */}
          <path d="M80 70 C80 52 120 52 120 70 Z" fill={robe} />
          <rect x="78" y="66" width="44" height="6" rx="3" fill={trim} />
          <path d="M116 60 C126 44 140 40 148 42 C138 48 130 54 122 64 Z" fill={trim} />
        </g>
      )}
    </g>
  );
}

/** Ornament around the ace's big pip. */
function AceOrnament({ color }: { color: string }) {
  return (
    <g>
      <circle cx="100" cy="140" r="66" fill="none" stroke={GOLD} strokeWidth="2" />
      <circle cx="100" cy="140" r="58" fill="none" stroke={color} strokeWidth="1" opacity="0.35" />
      {Array.from({ length: 16 }).map((_, i) => (
        <ellipse key={i} cx="100" cy="78" rx="4" ry="9" fill={color} opacity={i % 2 ? 0.25 : 0.45} transform={`rotate(${i * 22.5} 100 140)`} />
      ))}
    </g>
  );
}

export const CardFace = memo(function CardFace({ card, width }: { card: CardT; width: number }) {
  const indexStyle = useSettings((s) => s.indexStyle);
  const suit = suitOf(card);
  const rank = rankOf(card);
  const label = INDEX_LABELS[indexStyle][rank];
  const color = SUIT_COLOR[suit];
  const isCourt = rank >= 4 && rank <= 6;
  const corner = (
    <g>
      <text x="24" y="46" textAnchor="middle" fontSize={label.length > 1 ? 34 : 42} fontWeight="700" fill={color} fontFamily={SERIF}>
        {label}
      </text>
      <Pip suit={suit} x={24} y={70} size={26} />
    </g>
  );
  return (
    <svg width={width} height={width * 1.4} viewBox={`0 0 ${W} ${H}`} className="block select-none" aria-label={label}>
      <rect x="2" y="2" width={W - 4} height={H - 4} rx="16" fill="#fffefa" stroke="#cfc8b8" strokeWidth="3" />
      {corner}
      <g transform={`rotate(180 ${W / 2} ${H / 2})`}>{corner}</g>
      {rank <= 3 || rank === 7 ? (
        PIPS[rank].map(([x, y], i) => <Pip key={i} suit={suit} x={x} y={y} size={36} flip={y > 150} />)
      ) : rank === 8 ? (
        <g>
          <AceOrnament color={color} />
          <Pip suit={suit} x={100} y={140} size={84} />
        </g>
      ) : isCourt ? (
        <g>
          <rect x="44" y="36" width="112" height="208" rx="8" fill={suit >= 2 ? '#fdf0ee' : '#eef1f6'} stroke={color} strokeWidth="2" />
          <g clipPath="url(#court-top)">
            <CourtHalf rank={rank} suit={suit} />
          </g>
          <g transform={`rotate(180 ${W / 2} ${H / 2})`} clipPath="url(#court-top)">
            <CourtHalf rank={rank} suit={suit} />
          </g>
          <line x1="44" y1="140" x2="156" y2="140" stroke={color} strokeWidth="2" />
          <Pip suit={suit} x={60} y={54} size={20} />
          <Pip suit={suit} x={140} y={226} size={20} flip />
        </g>
      ) : null}
    </svg>
  );
});

const BACKS: Record<CardBackStyle, { bg: string; fg: string; edge: string }> = {
  blue: { bg: '#2b4fd8', fg: '#c9d6ff', edge: '#1a2f8a' },
  red: { bg: '#b3262e', fg: '#ffd6c9', edge: '#6e1218' },
  green: { bg: '#1f7a4d', fg: '#cfeedd', edge: '#0f4429' },
  violet: { bg: '#5b3cc4', fg: '#e2d8ff', edge: '#33207a' },
};

/** Shared <defs> for the card backs (symmetric geometric patterns), rendered once in the app. */
export function CardDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <clipPath id="court-top">
          <rect x="46" y="38" width="108" height="102" />
        </clipPath>
        <pattern id="bk-blue" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill={BACKS.blue.bg} />
          <path d="M12 0 L24 12 L12 24 L0 12 Z" fill="none" stroke={BACKS.blue.fg} strokeWidth="1.6" opacity="0.8" />
          <circle cx="12" cy="12" r="2.2" fill={BACKS.blue.fg} opacity="0.9" />
        </pattern>
        <pattern id="bk-red" width="22" height="22" patternUnits="userSpaceOnUse">
          <rect width="22" height="22" fill={BACKS.red.bg} />
          <rect x="4" y="4" width="14" height="14" fill="none" stroke={BACKS.red.fg} strokeWidth="1.4" opacity="0.75" />
          <rect x="8.5" y="8.5" width="5" height="5" fill={BACKS.red.fg} opacity="0.7" />
        </pattern>
        <pattern id="bk-green" width="20" height="14" patternUnits="userSpaceOnUse">
          <rect width="20" height="14" fill={BACKS.green.bg} />
          <path d="M0 10 L10 3 L20 10" fill="none" stroke={BACKS.green.fg} strokeWidth="1.8" opacity="0.75" />
        </pattern>
        <pattern id="bk-violet" width="30" height="30" patternUnits="userSpaceOnUse">
          <rect width="30" height="30" fill={BACKS.violet.bg} />
          <rect x="9" y="9" width="12" height="12" fill="none" stroke={BACKS.violet.fg} strokeWidth="1.4" opacity="0.8" />
          <rect x="9" y="9" width="12" height="12" fill="none" stroke={BACKS.violet.fg} strokeWidth="1.4" opacity="0.8" transform="rotate(45 15 15)" />
        </pattern>
      </defs>
    </svg>
  );
}

export const CardBack = memo(function CardBack({ width, style }: { width: number; style?: CardBackStyle }) {
  const chosen = useSettings((s) => s.cardBack);
  const st = style ?? chosen;
  const c = BACKS[st];
  return (
    <svg width={width} height={width * 1.4} viewBox={`0 0 ${W} ${H}`} className="block select-none" aria-hidden="true">
      <rect x="2" y="2" width={W - 4} height={H - 4} rx="16" fill="#fffefa" stroke={c.edge} strokeWidth="3" />
      <rect x="14" y="14" width={W - 28} height={H - 28} rx="10" fill={`url(#bk-${st})`} stroke={c.edge} strokeWidth="3" />
      {/* central medallion keeps the back symmetric */}
      <g transform="translate(100 140)">
        <circle r="34" fill={c.bg} stroke={c.fg} strokeWidth="3" />
        <path d="M0 -24 L7 -7 L24 0 L7 7 L0 24 L-7 7 L-24 0 L-7 -7 Z" fill={c.fg} opacity="0.9" />
        <circle r="5" fill={c.bg} />
      </g>
      <rect x="22" y="22" width={W - 44} height={H - 44} rx="6" fill="none" stroke={c.fg} strokeWidth="1.5" opacity="0.6" />
    </svg>
  );
});
