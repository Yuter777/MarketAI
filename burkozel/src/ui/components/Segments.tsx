import type { ReactNode } from 'react';

/** Red tick shown on the chosen option. */
export function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#e0313b" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** White pill bar with one choice ticked (like a segmented control). */
export function Segments<T extends string | number>({ value, options, onChange }: { value: T; options: { v: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex overflow-hidden rounded-2xl bg-white/95 shadow-md">
      {options.map((o, i) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={[
            'flex min-h-[48px] flex-1 items-center justify-center gap-1 text-[18px] font-black',
            value === o.v ? 'bg-white text-[#1e4f8a]' : 'bg-[#e7eef7] text-[#5b7aa3]',
            i > 0 ? 'border-l border-[#c9d6e6]' : '',
          ].join(' ')}
        >
          {o.label}
          {value === o.v && <Check />}
        </button>
      ))}
    </div>
  );
}

/** Line icons for the game modes (create-game tiles, lobby rows). */
export const MODE_ICONS: Record<string, ReactNode> = {
  trumpChange: <path d="M7 7h10l-3-3M17 17H7l3 3M17 7v4M7 17v-4" />,
  buraWinsRound: <path d="M4 18h16l-2-10-4 4-2-6-2 6-4-4z" />,
  redeal: <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" />,
};


/** A mode icon at any size. */
export function ModeIcon({ mode, size = 18 }: { mode: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {MODE_ICONS[mode]}
    </svg>
  );
}
