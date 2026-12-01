import { useEffect, useState } from 'react';
import { computeLayout, readInsets, type TableLayout } from './geometry';

export * from './geometry';

export function useTableLayout(numSeats: number): TableLayout {
  const calc = () => {
    const ins = readInsets();
    const key = `${numSeats}:${window.innerWidth}x${window.innerHeight}:${ins.top}:${ins.bottom}`;
    return { key, L: computeLayout(window.innerWidth, window.innerHeight, numSeats, ins.top, ins.bottom) };
  };
  const [state, setState] = useState(calc);
  useEffect(() => {
    // Only a real change of size or safe area re-renders the table.
    const on = () => {
      const next = calc();
      setState((cur) => (cur.key === next.key ? cur : next));
    };
    on();
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    const t = setInterval(on, 1500); // safe-area values can arrive after start-up
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('orientationchange', on);
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numSeats]);
  return state.L;
}
