import { hasForfeited } from '../../engine/game';
import type { GameState } from '../../engine/types';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { SeatAvatar } from '../components/Avatar';
import { CardBack } from '../components/Card';
import type { TableGeom } from '../layout';
import { seatName } from '../names';
import { PenaltyNumber, ResultBadge, StatusLabel, TrickPile } from './SeatBits';
import { TimerFrame } from './TimerFrame';

/**
 * Another player at the table: square avatar with the name inside, the cards they
 * hold fanned out under it, their taken tricks beside it, their penalty written large
 * on the felt under the cards, a running frame while it is their turn, short words
 * over it.
 */
export function Seat({
  g,
  L,
  seat,
  active,
  hideCards,
  showPlace,
}: {
  g: GameState;
  L: TableGeom;
  seat: number;
  active: boolean;
  hideCards: boolean;
  showPlace: boolean;
}) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  // while our move is on its way the next player's clock is not known yet
  const deadlineAt = useGame((s) => (s.online && !s.online.sending ? s.online.deadlineAt : 0));
  const deadlineTotal = useGame((s) => s.online?.deadlineTotal ?? 0);
  const spot = L.seats[seat];
  if (!spot) return null;
  const A = L.avatar;
  const team = g.players[seat].team;
  const out = g.teams[team].out || hasForfeited(g, seat);
  const partner = g.settings.mode === '2x2' && team === g.players[0].team;
  const count = hideCards ? 0 : g.hands[seat].length;
  const w = L.oppCard;
  const spread = count > 1 ? Math.min(12, 40 / (count - 1)) : 0;
  return (
    <>
      {/* the cards held, fanned out and tucked under the avatar */}
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="pointer-events-none absolute"
          style={{
            left: spot.fan.x - w / 2,
            top: spot.fan.y - w * 0.4,
            transformOrigin: '50% 120%',
            transform: `rotate(${(i - (count - 1) / 2) * spread}deg)`,
            transition: 'transform 0.3s ease-out',
          }}
        >
          <CardBack width={w} />
        </div>
      ))}
      <TrickPile count={g.tricksWon[seat]} x={spot.pile.x} y={spot.pile.y} w={Math.round(w * 0.85)} />
      <div className="pointer-events-none absolute" style={{ left: spot.avatar.x - A / 2, top: spot.avatar.y - A / 2, width: A, height: A }}>
        <SeatAvatar seat={seat} size={A} ring={partner ? 'partner' : 'none'} dim={out} />
        <div className="avatar-name">{seatName(seat, lang)}</div>
        {active && !out && <TimerFrame size={A} totalMs={deadlineAt ? deadlineTotal : 0} leftMs={deadlineAt ? Math.max(0, deadlineAt - Date.now()) : 0} key={`${deadlineAt}`} />}
        {out && (
          <div className="absolute inset-0 grid place-items-center">
            <span className="rotate-[-12deg] rounded bg-rose-600/90 px-1.5 text-[11px] font-black uppercase text-white">{t('out')}</span>
          </div>
        )}
      </div>
      <PenaltyNumber g={g} seat={seat} at={spot.penalty} size={L.numSize} />
      <StatusLabel seat={seat} at={spot.status} />
      <ResultBadge g={g} seat={seat} at={spot.badge} showPlace={showPlace} />
    </>
  );
}
