import { motion } from 'framer-motion';
import { useT } from '../../i18n';
import { useOnline } from '../../online/store';
import { useSettings } from '../../store/settings';
import { Avatar } from '../components/Avatar';
import { Coin } from '../components/Coin';
import { CLOTH_BG, NOISE_BG, TABLES } from '../theme';
import { OnlineNotice, RoomBadges } from './OnlineScreen';

/** Waiting room: the table's seats filling up; the owner may start with computer players. */
export function RoomScreen() {
  const t = useT();
  const table = useSettings((s) => s.table);
  const room = useOnline((s) => s.myRoom);
  const uid = useOnline((s) => s.uid);
  const busy = useOnline((s) => s.busy);
  const leave = useOnline((s) => s.leaveRoom);
  const start = useOnline((s) => s.startWithBots);
  if (!room) return null;
  const owner = room.owner === uid;
  const avatar = 72;

  return (
    <div className="fixed inset-0 flex flex-col text-white" style={{ background: TABLES[table === 'random' ? 1 : table] }}>
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: `${NOISE_BG}, ${CLOTH_BG}` }} />
      <div className="pt-safe pb-safe relative z-10 mx-auto flex h-full w-full max-w-[520px] flex-col px-4">
        <h1 className="pt-4 text-center text-[22px] font-black drop-shadow">{t('waitingTitle')}</h1>
        <div className="mt-2 flex items-center justify-center gap-3">
          <span className="flex items-center gap-1.5 text-[22px] font-black tabular-nums">
            {room.stake > 0 ? room.stake.toLocaleString('ru-RU') : t('freeStake')} {room.stake > 0 && <Coin size={20} />}
          </span>
          <RoomBadges room={room} />
        </div>

        <div className="grid flex-1 place-items-center">
          <div className={['grid gap-x-6 gap-y-7', room.seats.length > 2 ? 'grid-cols-2' : 'grid-cols-1'].join(' ')}>
            {room.seats.map((s, i) => (
              <div key={i} className="flex w-[120px] flex-col items-center gap-1.5">
                {s?.uid ? (
                  <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                    <Avatar n={s.avatar ?? 3} size={avatar} ring={s.uid === uid ? 'partner' : 'gold'} />
                  </motion.div>
                ) : (
                  <div className="grid place-items-center rounded-full border-[3px] border-dashed border-white/55" style={{ width: avatar, height: avatar }}>
                    <motion.svg
                      width="26"
                      height="26"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="text-white/70"
                      animate={{ rotate: [0, 180, 180] }}
                      transition={{ duration: 2, repeat: Infinity, times: [0, 0.4, 1] }}
                    >
                      <path d="M6 3h12M6 21h12M7.5 3.5 12 12l4.5-8.5M7.5 20.5 12 12l4.5 8.5" />
                    </motion.svg>
                  </div>
                )}
                <span className="max-w-full truncate rounded-full bg-black/35 px-2.5 text-[14px] font-bold leading-6">{s?.uid ? s.nick : t('waitingSeat')}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 pb-6">
          {owner && (
            <>
              <button type="button" disabled={busy} className="btn-gold btn-gold-big w-full max-w-[320px] disabled:opacity-60" onClick={() => void start()}>
                {t('startWithBots')}
              </button>
              <p className="-mt-1 text-center text-[13px] font-bold text-white/65">{t('startWithBotsNote')}</p>
            </>
          )}
          <button type="button" disabled={busy} className="min-h-[48px] w-full max-w-[320px] rounded-[14px] bg-black/30 text-[17px] font-black ring-1 ring-white/20" onClick={() => void leave()}>
            {t('leaveRoom')}
          </button>
        </div>
      </div>
      <OnlineNotice />
    </div>
  );
}
