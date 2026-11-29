/**
 * Round scoring and penalty points ("палки").
 *
 * The 120 card points are split between the players (teams) still in the game.
 * The penalty depends on how many of them there are:
 *
 *   players | 0 penalty | 2      | 4     | 6
 *   2 / 2×2 | 60+       | 40–59  | 1–39  | 0 points
 *   3       | 40+       | 30–39  | 1–29  | 0 points
 *   4       | 30+       | 20–29  | 1–19  | 0 points
 *
 * When players drop out, the table of the remaining number applies (4 → 3 → 2).
 * Everybody who reaches the first column wins the round (60:60 — both get 0).
 * Blind play (втёмную): a blind loser's penalty ×2; if a blind team wins,
 * every loser's penalty ×2. TAXMIN.
 */

/** Points needed for no penalty (`zero`) and for the small penalty of 2 (`two`), by number of players/teams. */
export const PENALTY_TABLE: Readonly<Record<2 | 3 | 4, { zero: number; two: number }>> = {
  2: { zero: 60, two: 40 },
  3: { zero: 40, two: 30 },
  4: { zero: 30, two: 20 },
};

export const MAX_MULTIPLIER = 8;

export function penaltyFor(points: number, players: number): number {
  const n = Math.min(4, Math.max(2, players)) as 2 | 3 | 4;
  const { zero, two } = PENALTY_TABLE[n];
  if (points >= zero) return 0;
  if (points >= two) return 2;
  if (points >= 1) return 4;
  return 6;
}

export interface ScoreInput {
  /** Card points per team index. */
  points: readonly number[];
  /** Team indices that played this round. */
  activeTeams: readonly number[];
  /** Per team index: did any member play blind. */
  blindTeams: readonly boolean[];
  /** Penalty multiplier for the round (1 unless a variant raises it). */
  multiplier: number;
  /** Team that won outright (Bura special combo), if any. */
  forcedWinner?: number;
}

export interface ScoreOutput {
  /** Penalty per team index (0 for inactive teams). */
  penalties: number[];
  /** Teams without a penalty this round. */
  winners: number[];
  /** Kept for saved games / UI; the threshold table has no "eggs". */
  egg: boolean;
  /** Multiplier to use in the next round. */
  nextMultiplier: number;
}

export function scoreRound(input: ScoreInput): ScoreOutput {
  const { points, activeTeams, blindTeams, multiplier, forcedWinner } = input;
  const n = activeTeams.length;
  const base: number[] = points.map(() => 0);
  for (const t of activeTeams) base[t] = penaltyFor(points[t], n);
  // A Bura that ends the round wins it outright, whatever the points so far.
  if (forcedWinner !== undefined && forcedWinner >= 0) base[forcedWinner] = 0;

  const winners = activeTeams.filter((t) => base[t] === 0);
  const blindWinner = winners.some((t) => blindTeams[t]);
  const penalties: number[] = points.map(() => 0);
  for (const t of activeTeams) {
    if (base[t] === 0) continue;
    let p = base[t];
    if (blindTeams[t]) p *= 2;
    if (blindWinner) p *= 2;
    penalties[t] = p * multiplier;
  }
  return { penalties, winners, egg: false, nextMultiplier: 1 };
}
