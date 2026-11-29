import { useEffect, useState } from 'react';

export interface Layout {
  w: number;
  h: number;
  portrait: boolean;
  handCard: number;
  tableCard: number;
  oppCard: number;
}

function compute(): Layout {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const short = Math.min(w, h);
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  return {
    w,
    h,
    portrait: h > w,
    handCard: Math.round(clamp(short * 0.215, 54, 128)),
    tableCard: Math.round(clamp(short * 0.14, 38, 92)),
    oppCard: Math.round(clamp(short * 0.07, 20, 46)),
  };
}

export function useLayout(): Layout {
  const [layout, setLayout] = useState(compute);
  useEffect(() => {
    const on = () => setLayout(compute());
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('orientationchange', on);
    };
  }, []);
  return layout;
}

export type SeatPos = 'bottom' | 'top' | 'left' | 'right' | 'topLeft' | 'topRight';

/** Where each seat sits on screen (turn order runs clockwise from the bottom). */
export function seatPosition(seat: number, numSeats: number): SeatPos {
  if (seat === 0) return 'bottom';
  if (numSeats === 2) return 'top';
  if (numSeats === 3) return seat === 1 ? 'topLeft' : 'topRight';
  return (['bottom', 'left', 'top', 'right'] as SeatPos[])[seat];
}

export const SEAT_DIR: Record<SeatPos, { x: number; y: number }> = {
  bottom: { x: 0, y: 1 },
  top: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  topLeft: { x: -0.8, y: -0.75 },
  topRight: { x: 0.8, y: -0.75 },
};
