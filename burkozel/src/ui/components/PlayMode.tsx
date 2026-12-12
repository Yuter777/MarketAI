/**
 * Makes "against the computer" and "online with people" easy to tell apart:
 * the same icon and colour on the menu cards, screen titles and at the table.
 */

/** A small monitor: playing against the computer, no internet needed. */
export function ComputerIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

/** Two people and a signal arc: playing online with other people. */
export function PeopleOnlineIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="10" r="3" />
      <circle cx="16" cy="10" r="3" />
      <path d="M2.5 20c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5M10.5 20c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5" />
      <path d="M7 4.2a7.5 7.5 0 0 1 10 0" />
    </svg>
  );
}

/** "Online" (green) or "Offline" (grey) tag, e.g. at the table under the sound button. */
export function PlayModeTag({ online, label }: { online: boolean; label: string }) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-black uppercase tracking-wide shadow',
        online ? 'bg-emerald-500 text-white' : 'bg-black/40 text-white/85',
      ].join(' ')}
    >
      {online ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : <ComputerIcon size={12} />}
      {label}
    </span>
  );
}
