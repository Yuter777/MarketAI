/** 1000 → 1K, 2500 → 2.5K. */
export function shortNum(n: number): string {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${+(n / 1000).toFixed(1)}K`;
  return String(n);
}

/** 25000 → "25 000". */
export function longNum(n: number): string {
  return n.toLocaleString('ru-RU');
}
