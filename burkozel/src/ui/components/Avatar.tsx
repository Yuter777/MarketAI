import { seatIdentity } from '../../online/identity';
import { avatarSrc, BOT_AVATARS, useProfile } from '../../store/profile';

/**
 * A player's picture ("Avataaars" people set). Square with rounded corners by default
 * (the table's look); `round` for a circle. The ring marks a partner (blue) or nothing.
 */
export function Avatar({
  n,
  size,
  ring = 'none',
  dim = false,
  round = false,
}: {
  n: number;
  size: number;
  ring?: 'gold' | 'partner' | 'none';
  dim?: boolean;
  round?: boolean;
}) {
  const ringColor = ring === 'partner' ? '#5ec8ff' : ring === 'gold' ? '#f5e04a' : null;
  return (
    <img
      src={avatarSrc(n)}
      alt=""
      draggable={false}
      className={round ? '' : 'avatar-square'}
      style={{
        width: size,
        height: size,
        maxWidth: 'none',
        borderRadius: round ? '50%' : undefined,
        boxShadow: ringColor ? `0 0 0 ${Math.max(2, Math.round(size * 0.05))}px ${ringColor}, 0 3px 8px rgba(0,0,0,0.35)` : undefined,
        filter: dim ? 'grayscale(1) brightness(0.6)' : undefined,
        background: '#fff',
      }}
    />
  );
}

/** The avatar for a seat: the human's chosen one, an online player's own, or the computer player's. */
export function useSeatAvatar(seat: number): number {
  const mine = useProfile((s) => s.avatar);
  if (seat === 0) return mine;
  return seatIdentity(seat)?.avatar ?? BOT_AVATARS[seat] ?? 1;
}

export function SeatAvatar({ seat, size, ring, dim, round }: { seat: number; size: number; ring?: 'gold' | 'partner' | 'none'; dim?: boolean; round?: boolean }) {
  return <Avatar n={useSeatAvatar(seat)} size={size} ring={ring} dim={dim} round={round} />;
}
