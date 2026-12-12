import type { GameState } from '../engine/types';
import { type Lang, translate } from '../i18n/dicts';
import { seatIdentity } from '../online/identity';

export function seatName(seat: number, lang: Lang): string {
  if (seat === 0) return translate(lang, 'you');
  // online: the other players' own names (bots keep the usual computer names)
  const online = seatIdentity(seat);
  if (online?.nick) return online.nick;
  const bots = translate(lang, 'botNames').split(',');
  return bots[(seat - 1) % bots.length];
}

/** Display name of a team: a single player, or "You & X" / "A & B" in 2×2. */
export function teamName(state: GameState, team: number, lang: Lang): string {
  const members = state.teams[team].members;
  if (members.length === 1) return seatName(members[0], lang);
  if (members.includes(0)) {
    const partner = members.find((m) => m !== 0)!;
    return translate(lang, 'teamYou', { name: seatName(partner, lang) });
  }
  return members.map((m) => seatName(m, lang)).join(' & ');
}
