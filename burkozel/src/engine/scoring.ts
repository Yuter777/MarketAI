/**
 * Round scoring and penalty points ("палки").
 *
 *  - the team with the most card points wins the round and gets no penalty;
 *  - every other team: 31+ points → 2, 1–30 → 4, 0 points → 6;
 *  - all active teams equal (60:60, 40:40:40 …) → "tuxum" (egg): nobody gets a
 *    penalty and the next round's penalties are doubled. TAXMIN.
 *  - blind play (втёмную): a blind loser's penalty ×2; if a blind team wins,
 *    every loser's penalty ×2. TAXMIN.
 */

export const MAX_MULTIPLIER = 8;

export function basePenalty(points: number): number {
  if (points <= 0) return 6;
  if (points <= 30) return 4;
  return 2;
}

export interface ScoreInput {
  /** Card points per team index. */
  points: readonly number[];
  /** Team indices that played this round. */
  activeTeams: readonly number[];
  /** Per team index: did any member play blind. */
  blindTeams: readonly boolean[];
  /** Multiplier carried from previous eggs (1, 2, 4 …). */
  multiplier: number;
  /** Team that won outright (Bura special combo), if any. */
  forcedWinner?: number;
}

export interface ScoreOutput {
  /** Penalty per team index (0 for inactive teams). */
  penalties: number[];
  winners: number[];
  egg: boolean;
  /** Multiplier to use in the next round. */
  nextMultiplier: number;
}

export function scoreRound(input: ScoreInput): ScoreOutput {
  const { points, activeTeams, blindTeams, multiplier, forcedWinner } = input;
  const penalties: number[] = points.map(() => 0);

  let winners: number[];
  if (forcedWinner !== undefined && forcedWinner >= 0) {
    winners = [forcedWinner];
  } else {
    // TAXMIN: every team tied for the most points is a winner (no penalty); all equal = egg.
    const max = Math.max(...activeTeams.map((t) => points[t]));
    winners = activeTeams.filter((t) => points[t] === max);
    if (winners.length === activeTeams.length && activeTeams.length > 1) {
      return {
        penalties,
        winners: [],
        egg: true,
        nextMultiplier: Math.min(MAX_MULTIPLIER, multiplier * 2),
      };
    }
  }

  const blindWinner = winners.some((t) => blindTeams[t]);
  for (const t of activeTeams) {
    if (winners.includes(t)) continue;
    let p = basePenalty(points[t]); // TAXMIN: 0 points → 6 even with point-less tricks
    if (blindTeams[t]) p *= 2;
    if (blindWinner) p *= 2;
    penalties[t] = p * multiplier;
  }
  return { penalties, winners, egg: false, nextMultiplier: 1 };
}
