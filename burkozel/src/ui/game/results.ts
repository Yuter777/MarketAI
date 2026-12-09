import type { GameState } from '../../engine/types';

/** Places at the end of the game: teams still in by penalty total; those out after them. */
export function finalPlaces(g: GameState): Map<number, number> {
  const order = g.teams
    .map((t, i) => ({ i, out: t.out, total: t.penalty, winner: i === g.winnerTeam }))
    .sort((a, b) => Number(b.winner) - Number(a.winner) || Number(a.out) - Number(b.out) || a.total - b.total);
  const places = new Map<number, number>();
  order.forEach((t, k) => places.set(t.i, k + 1));
  return places;
}

/** What a seat scored in the round that just ended: card points and the penalty added. */
export function roundEntry(g: GameState, seat: number): { points: number; penalty: number; winner: boolean } | null {
  const r = g.roundResult;
  if (!r || (g.phase !== 'roundEnd' && g.phase !== 'gameOver')) return null;
  const team = g.players[seat].team;
  if (!r.activeTeams.includes(team)) return null;
  return { points: r.points[team], penalty: r.penalties[team], winner: r.winners.includes(team) };
}
