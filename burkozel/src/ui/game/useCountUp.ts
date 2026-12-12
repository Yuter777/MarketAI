import { useEffect, useRef, useState } from 'react';

/** Show a number that counts up/down to `value` (penalty totals) after a short delay. */
export function useCountUp(value: number, delayMs = 900, durationMs = 700): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (value === from.current) return;
    const start = from.current;
    let raf = 0;
    const timer = setTimeout(() => {
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / durationMs);
        setShown(Math.round(start + (value - start) * k));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, value > start ? delayMs : 0);
    from.current = value;
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      setShown(value);
    };
  }, [value, delayMs, durationMs]);
  return shown;
}
