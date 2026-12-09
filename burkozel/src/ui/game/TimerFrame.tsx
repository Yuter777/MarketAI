import { memo } from 'react';

/**
 * Frame around the avatar of the player whose turn it is. Online it runs down over
 * the time left (green → yellow → red, as a CSS animation: no work per frame);
 * against the computer it just glows.
 */
export const TimerFrame = memo(function TimerFrame({
  size,
  totalMs,
  leftMs,
}: {
  size: number;
  /** Whole time for this move, ms (0 = no countdown). */
  totalMs: number;
  /** Time left now, ms. */
  leftMs: number;
}) {
  const stroke = Math.max(4, Math.round(size * 0.07));
  const outer = size + stroke * 2;
  const r = Math.round(size * 0.14) + stroke / 2;
  const timed = totalMs > 0;
  const style: React.CSSProperties = timed
    ? {
        strokeDasharray: 100,
        animation: `timer-run ${totalMs}ms linear ${-(totalMs - leftMs)}ms both, timer-color ${totalMs}ms linear ${-(totalMs - leftMs)}ms both`,
      }
    : { stroke: '#7ed321', animation: 'turn-glow 1.4s ease-in-out infinite' };
  return (
    <svg
      className="pointer-events-none absolute"
      width={outer}
      height={outer}
      style={{ left: -stroke, top: -stroke, overflow: 'visible' }}
      aria-hidden="true"
    >
      <rect
        x={stroke / 2}
        y={stroke / 2}
        width={outer - stroke}
        height={outer - stroke}
        rx={r}
        fill="none"
        stroke="#7ed321"
        strokeWidth={stroke}
        strokeLinecap="round"
        pathLength={100}
        style={style}
      />
    </svg>
  );
});
