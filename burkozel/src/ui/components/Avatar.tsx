/** Round avatar: warm gradient, black silhouette, gold ring (blue ring for a partner). Original vector art. */
export type AvatarKind = 'male' | 'female' | 'you';

export function avatarKind(seat: number): AvatarKind {
  if (seat === 0) return 'you';
  return seat === 2 ? 'female' : 'male';
}

export function Avatar({
  kind,
  size,
  ring = 'gold',
  dim = false,
}: {
  kind: AvatarKind;
  size: number;
  ring?: 'gold' | 'partner';
  dim?: boolean;
}) {
  const id = `av-${kind}`;
  const ringColor = ring === 'partner' ? '#5ec8ff' : '#f5e04a';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ filter: dim ? 'grayscale(1) brightness(0.55)' : undefined }}>
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor={kind === 'you' ? '#3fb3a9' : '#f7a94e'} />
          <stop offset="1" stopColor={kind === 'you' ? '#0f4c4f' : '#7d3f17'} />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx="50" cy="50" r="44" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="44" fill={`url(#${id}-bg)`} />
      <g clipPath={`url(#${id}-clip)`} fill="#14110f">
        {kind === 'female' ? (
          <>
            <path d="M28 58 C24 30 36 16 50 16 C64 16 76 30 72 58 C70 66 64 70 58 72 L42 72 C36 70 30 66 28 58 Z" />
            <path d="M18 100 C18 80 32 70 50 70 C68 70 82 80 82 100 Z" />
          </>
        ) : (
          <>
            <circle cx="50" cy="40" r="17" />
            <path d="M16 100 C16 76 32 64 50 64 C68 64 84 76 84 100 Z" />
          </>
        )}
      </g>
      <circle cx="50" cy="50" r="45" fill="none" stroke={ringColor} strokeWidth="5" />
    </svg>
  );
}
