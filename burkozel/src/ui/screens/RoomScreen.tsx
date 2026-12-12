import { motion } from 'framer-motion';
import { useT } from '../../i18n';
import { useOnline } from '../../online/store';
import { useProfile } from '../../store/profile';
import { Avatar } from '../components/Avatar';
import { CardBack } from '../components/Card';
import { Coin } from '../components/Coin';
import { Icon } from '../components/Icon';
import { useTableLayout } from '../layout';
import { FELTS, NOISE_BG } from '../theme';
import { OnlineNotice, RoomBadges } from './OnlineScreen';

/** A turning ring: a player who has not come yet. */
function Spinner({ size, className = '' }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={['animate-spin', className].join(' ')} aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Waiting room, drawn as the card table itself: the seats where the other players will
 * sit (a turning ring until someone takes the seat), the deck at the edge, the human's
 * avatar in the white panel. The owner may start at once with computer players.
 */
export function RoomScreen() {
  const t = useT();
  const room = useOnline((s) => s.myRoom);
  const uid = useOnline((s) => s.uid);
  const busy = useOnline((s) => s.busy);
  const coins = useOnline((s) => s.profile?.coins ?? 0);
  const leave = useOnline((s) => s.leaveRoom);
  const start = useOnline((s) => s.startWithBots);
  const myName = useProfile((s) => s.name);
  const n = room?.seats.length ?? 2;
  const L = useTableLayout(n);
  if (!room) return null;

  const owner = room.owner === uid;
  const mine = Math.max(0, room.seats.findIndex((s) => s?.uid === uid));
  const me = room.seats[mine];
  const A = L.avatar;
  const waiting = room.seats.filter((s) => !s?.uid).length;
  const deckW = L.deck.w;

  return (
    <div className="felt fixed inset-0 overflow-hidden text-white" style={{ backgroundColor: FELTS[1] }} data-testid="room-table">
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: NOISE_BG }} />
      <div className="panel-white absolute inset-x-0 bottom-0 z-[49]" style={{ top: L.panelTop }} />

      <div className="absolute inset-y-0 select-none" style={{ left: L.left, width: L.w }}>
        {/* top bar: leave, the table's rules, the bet */}
        <div className="absolute inset-x-0 z-40 flex items-center justify-between px-2" style={{ top: L.barY - 20, height: 40 }}>
          <button type="button" disabled={busy} className="grid h-10 w-10 place-items-center rounded-xl bg-black/20 text-white/90" aria-label={t('leaveRoom')} onClick={() => void leave()}>
            <Icon name="back" size={20} />
          </button>
          <RoomBadges room={room} />
          <div className="flex min-w-10 items-center justify-end gap-1 text-[22px] font-medium tabular-nums text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.4)]">
            {room.stake > 0 ? room.stake.toLocaleString('ru-RU') : t('freeStake')}
            {room.stake > 0 && <Coin size={20} />}
          </div>
        </div>

        {/* the other seats, where they will be in the game */}
        {Array.from({ length: n - 1 }, (_, i) => i + 1).map((k) => {
          const spot = L.seats[k];
          const s = room.seats[(mine + k) % n];
          const partner = room.mode === '2x2' && k === 2;
          return (
            <div
              key={k}
              data-testid={s?.uid ? 'room-seat-taken' : 'room-seat-waiting'}
              className="pointer-events-none absolute"
              style={{ left: spot.avatar.x - A / 2, top: spot.avatar.y - A / 2, width: A, height: A }}
            >
              {s?.uid ? (
                <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ width: A, height: A }}>
                  <Avatar n={s.avatar ?? 3} size={A} ring={partner ? 'partner' : 'none'} />
                </motion.div>
              ) : (
                <div className="grid place-items-center bg-black/25 ring-1 ring-white/30" style={{ width: A, height: A, borderRadius: '12%' }}>
                  <Spinner size={Math.round(A * 0.42)} className="text-white/85" />
                </div>
              )}
              <div className="avatar-name">{s?.uid ? s.nick : t('waitingSeat')}</div>
            </div>
          );
        })}

        {/* the deck waits at the edge */}
        <div className="pointer-events-none absolute" style={{ left: 0, top: 0 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="absolute" style={{ left: L.deck.x - deckW / 2 + i * 1.5, top: L.deck.y - deckW * 0.7 - i * 1.5 }}>
              <CardBack width={deckW} />
            </div>
          ))}
        </div>

        {/* the middle of the table: who we wait for, and the owner's "start now" */}
        <div className="absolute inset-x-0 z-30 flex flex-col items-center gap-3 px-6" style={{ top: L.trick.y + L.trick.h * 0.3 }}>
          <div className="flex items-center gap-2 rounded-full bg-black/30 px-3.5 py-1.5 text-[15px] font-bold text-white/90">
            <Spinner size={18} />
            {t('waitingTitle')}
            {waiting > 0 && <span className="tabular-nums text-white/70">· {n - waiting}/{n}</span>}
          </div>
          {owner && (
            <>
              <button type="button" disabled={busy} data-testid="start-with-bots" className="btn-action btn-action-sm disabled:opacity-60" onClick={() => void start()}>
                {t('startWithBots')}
              </button>
              <p className="-mt-1 text-center text-[13px] font-bold text-white/70">{t('startWithBotsNote')}</p>
            </>
          )}
        </div>

        {/* the white panel: leave, the human's own avatar, their coins */}
        <div className="absolute z-[50]" style={{ left: 0, top: L.panelTop, width: L.w, height: L.h - L.panelTop }}>
          <div className="relative flex items-center" style={{ height: L.panelH }}>
            <div className="flex h-full min-w-0 flex-1 items-center justify-start pl-2 pr-2">
              <button type="button" disabled={busy} data-testid="leave-room" className="btn-action btn-action-sm disabled:opacity-60" onClick={() => void leave()}>
                {t('leaveRoom')}
              </button>
            </div>
            <div className="relative shrink-0" style={{ width: L.me.size, height: L.me.size }}>
              <Avatar n={me?.avatar ?? 3} size={L.me.size} />
              <div className="avatar-name">{me?.nick || myName.trim() || t('you')}</div>
            </div>
            <div className="flex h-full min-w-0 flex-1 items-center justify-end gap-1 pl-2 pr-3 text-[20px] font-black tabular-nums text-[#2b3440]">
              {coins.toLocaleString('ru-RU')} <Coin size={20} />
            </div>
          </div>
        </div>
      </div>
      <OnlineNotice />
    </div>
  );
}
