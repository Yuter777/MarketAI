import { useEffect, useState } from 'react';
import { readInsets } from './geometry';
import { computeTableLayout, type TableGeom } from './tableLayout';

export * from './geometry';
export * from './tableLayout';

/** The table geometry for this window (re-computed only when the size or safe area really changes). */
export function useTableLayout(numSeats: number): TableGeom {
  const calc = () => {
    const ins = readInsets();
    const key = `${numSeats}:${window.innerWidth}x${window.innerHeight}:${ins.top}:${ins.bottom}`;
    return { key, L: computeTableLayout(window.innerWidth, window.innerHeight, numSeats, ins.top, ins.bottom) };
  };
  const [state, setState] = useState(calc);
  useEffect(() => {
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
