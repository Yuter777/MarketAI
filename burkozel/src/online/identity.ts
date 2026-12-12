/**
 * Who sits where in the online game being shown, indexed the way the table is
 * drawn (seat 0 = this player). Set when an online game opens, cleared after.
 * A plain module value: it changes only between games.
 */
export interface SeatIdentity {
  nick?: string;
  avatar?: number;
  bot?: boolean;
  left?: boolean;
}

let seats: SeatIdentity[] | null = null;

export function setSeatIdentities(list: SeatIdentity[] | null): void {
  seats = list;
}

export function seatIdentity(seat: number): SeatIdentity | null {
  return seats ? (seats[seat] ?? null) : null;
}
