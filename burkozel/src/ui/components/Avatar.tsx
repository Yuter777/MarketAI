import { seatIdentity } from '../../online/identity';
import { avatarSrc, BOT_AVATARS, useProfile } from '../../store/profile';

/** Round avatar picture ("Avataaars" people set) with a gold ring, blue for a partner. */
export function Avatar({ n, size, ring = 'gold', dim = false }: { n: number; size: number; ring?: 'gold' | 'partner' | 'none'; dim?: boolean }) {
  const ringColor = ring === 'partner' ? '#5ec8ff' : ring === 'gold' ? '#f5e04a' : 'transparent';
  return (
    <img
      src={avatarSrc(n)}
      alt=""
      draggable={false}
      style={{
        width: size,
        height: size,
        maxWidth: 'none',
        borderRadius: '50%',
        boxShadow: `0 0 0 ${Math.max(2, Math.round(size * 0.05))}px ${ringColor}, 0 3px 8px rgba(0,0,0,0.35)`,
        filter: dim ? 'grayscale(1) brightness(0.6)' : undefined,
        background: '#fff',
      }}
    />
  );
}

/** The avatar for a seat: the human's chosen one, or the computer player's own. */
export function useSeatAvatar(seat: number): number {
  const mine = useProfile((s) => s.avatar);
  if (seat === 0) return mine;
  return seatIdentity(seat)?.avatar ?? BOT_AVATARS[seat] ?? 1;
}

export function SeatAvatar({ seat, size, ring, dim }: { seat: number; size: number; ring?: 'gold' | 'partner' | 'none'; dim?: boolean }) {
  return <Avatar n={useSeatAvatar(seat)} size={size} ring={ring} dim={dim} />;
}
