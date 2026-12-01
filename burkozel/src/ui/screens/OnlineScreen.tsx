import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import type { Suit } from '../../engine/types';
import { useT } from '../../i18n';
import { STAKES, useOnline, type CreateOptions, type OnlineMode, type OnlineTab, type RoomRow } from '../../online/store';
import { useGame } from '../../store/gameStore';
import { useProfile } from '../../store/profile';
import { useSettings } from '../../store/settings';
import { Avatar } from '../components/Avatar';
import { Coin } from '../components/Coin';
import { Icon } from '../components/Icon';
import { GoldButton, Modal } from '../components/Modal';
import { Check, ModeIcon, Segments } from '../components/Segments';
import { SuitIcon } from '../components/SuitIcon';
import { CLOTH_BG, NOISE_BG, TABLES } from '../theme';

/** 1000 → 1K, 2500 → 2.5K. */
export function shortNum(n: number): string {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${+(n / 1000).toFixed(1)}K`;
  return String(n);
}

function Person({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </svg>
  );
}

function Lock({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** Small icons for a room's rules: players, 24-point game, trump change, Bura wins, redeal. */
export function RoomBadges({ room }: { room: Pick<RoomRow, 'mode' | 'penalty_limit' | 'trump_change' | 'bura_wins' | 'redeal'> }) {
  return (
    <span className="flex items-center gap-1.5 text-white/75">
      {room.mode === '2x2' && <span className="rounded border border-white/50 px-1 text-[12px] font-black leading-4">2×2</span>}
      <span className="rounded border border-white/50 px-1 text-[12px] font-black leading-4">{room.penalty_limit}</span>
      {room.trump_change && <ModeIcon mode="trumpChange" size={17} />}
      {room.bura_wins && <ModeIcon mode="buraWinsRound" size={17} />}
      {room.redeal && <ModeIcon mode="redeal" size={17} />}
    </span>
  );
}

function seatsTaken(room: RoomRow): number {
  return room.seats.filter((s) => s?.uid).length;
}

function RoomList({ rooms, onPick, empty, locked }: { rooms: RoomRow[]; onPick: (r: RoomRow) => void; empty: string; locked?: boolean }) {
  if (rooms.length === 0) return <p className="px-4 py-10 text-center text-[15px] font-bold text-white/70">{empty}</p>;
  return (
    <ul className="divide-y divide-white/15">
      {rooms.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => onPick(r)} className="flex w-full flex-col gap-1 px-2 py-2.5 text-left active:bg-white/10">
            <span className="truncate text-center text-[16px] font-extrabold text-white">
              {r.seats
                .filter((s) => s?.uid)
                .map((s) => s!.nick)
                .join(', ')}
            </span>
            <span className="flex items-center gap-2">
              {locked && (
                <span className="text-white/70">
                  <Lock />
                </span>
              )}
              <span className="flex items-center gap-1 text-[20px] font-black tabular-nums">
                {r.stake > 0 ? shortNum(r.stake) : '0'} <Coin size={18} />
              </span>
              <span className="flex items-center gap-1 text-[18px] font-black tabular-nums text-white/90">
                {seatsTaken(r)}/{r.seats.length} <Person />
              </span>
              <span className="ml-auto">
                <RoomBadges room={r} />
              </span>
              <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15">
                <Icon name="play" size={14} />
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function OpenTab() {
  const t = useT();
  const rooms = useOnline((s) => s.rooms);
  const quick = useOnline((s) => s.quick);
  const join = useOnline((s) => s.joinRoom);
  const busy = useOnline((s) => s.busy);
  const mode = useSettings((s) => s.mode);
  const open = rooms.filter((r) => !r.private);
  return (
    <div>
      <div className="px-2 pb-3 pt-1">
        <button type="button" disabled={busy} className="btn-gold btn-gold-big flex w-full items-center justify-center gap-2" onClick={() => void quick(mode)}>
          <Icon name="play" size={18} /> {t('quickGame')}
        </button>
      </div>
      <RoomList rooms={open} onPick={(r) => void join(r.id)} empty={t('noRooms')} />
    </div>
  );
}

function PrivateTab() {
  const t = useT();
  const rooms = useOnline((s) => s.rooms);
  const join = useOnline((s) => s.joinRoom);
  const [pick, setPick] = useState<RoomRow | null>(null);
  const [pw, setPw] = useState('');
  return (
    <div>
      <RoomList rooms={rooms.filter((r) => r.private)} onPick={(r) => (setPick(r), setPw(''))} empty={t('noPrivate')} locked />
      <Modal open={!!pick}>
        <div className="mb-3 text-lg font-black text-[#f5e04a]">{t('enterPassword')}</div>
        <input
          className="mb-4 w-full rounded-xl bg-white px-3 py-2.5 text-[16px] font-bold text-[#1d3557] outline-none"
          type="text"
          inputMode="text"
          autoFocus
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder={t('passwordPh')}
        />
        <div className="flex justify-end gap-2">
          <GoldButton onClick={() => setPick(null)}>{t('cancel')}</GoldButton>
          <GoldButton
            onClick={async () => {
              if (pick && (await join(pick.id, pw))) setPick(null);
            }}
          >
            {t('joinBtn')}
          </GoldButton>
        </div>
      </Modal>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <h2 className="mb-2 text-center text-[18px] font-black italic tracking-wide text-white drop-shadow">{title}</h2>
      {children}
    </section>
  );
}

const MODE_TOGGLES: { key: 'trumpChange' | 'buraWins' | 'redeal'; icon: string; label: 'modeTrumpChange' | 'modeBuraWins' | 'modeRedeal' }[] = [
  { key: 'trumpChange', icon: 'trumpChange', label: 'modeTrumpChange' },
  { key: 'buraWins', icon: 'buraWinsRound', label: 'modeBuraWins' },
  { key: 'redeal', icon: 'redeal', label: 'modeRedeal' },
];

function CreateTab() {
  const t = useT();
  const coins = useOnline((s) => s.profile?.coins ?? 0);
  const create = useOnline((s) => s.createRoom);
  const busy = useOnline((s) => s.busy);
  const st = useSettings();
  const affordable = STAKES.filter((v) => v <= coins);
  const [o, setO] = useState<CreateOptions>({
    stake: Math.min(100, affordable[affordable.length - 1] ?? 0),
    mode: st.mode,
    penaltyLimit: st.penaltyLimit,
    trumpChange: st.trumpChange,
    buraWins: st.buraWinsRound,
    redeal: st.redeal,
    password: '',
  });
  const [withPw, setWithPw] = useState(false);
  const idx = Math.max(0, affordable.indexOf(o.stake));
  return (
    <div className="px-1">
      <Section title={t('stake')}>
        <div className="rounded-2xl bg-black/20 px-4 py-3">
          <div className="mb-2 flex items-center justify-center gap-2 text-[28px] font-black tabular-nums">
            {o.stake > 0 ? o.stake.toLocaleString('ru-RU') : t('freeStake')} {o.stake > 0 && <Coin size={24} />}
          </div>
          <input
            type="range"
            className="stake-range w-full"
            min={0}
            max={Math.max(0, affordable.length - 1)}
            step={1}
            value={idx}
            onChange={(e) => setO({ ...o, stake: affordable[Number(e.target.value)] ?? 0 })}
          />
          <div className="mt-1 flex justify-between text-[12px] font-bold text-white/60">
            <span>{t('freeStake')}</span>
            <span>{shortNum(affordable[affordable.length - 1] ?? 0)}</span>
          </div>
        </div>
      </Section>
      <Section title={t('secPlayers')}>
        <Segments<OnlineMode>
          value={o.mode}
          onChange={(mode) => setO({ ...o, mode })}
          options={[
            { v: '2', label: '2' },
            { v: '3', label: '3' },
            { v: '4', label: '4' },
            { v: '2x2', label: '2×2' },
          ]}
        />
      </Section>
      <Section title={t('secLimit')}>
        <Segments<12 | 24> value={o.penaltyLimit} onChange={(penaltyLimit) => setO({ ...o, penaltyLimit })} options={[12, 24].map((v) => ({ v: v as 12 | 24, label: String(v) }))} />
      </Section>
      <Section title={t('secModes')}>
        <div className="grid grid-cols-3 gap-2.5">
          {MODE_TOGGLES.map((m) => {
            const on = o[m.key];
            return (
              <button
                key={m.key}
                type="button"
                aria-pressed={on}
                onClick={() => setO({ ...o, [m.key]: !on })}
                className={['relative flex aspect-[1.15] flex-col items-center justify-center gap-1 rounded-2xl px-1 shadow-md', on ? 'bg-white text-[#1e4f8a]' : 'bg-white/70 text-[#5b7aa3]'].join(' ')}
              >
                <ModeIcon mode={m.icon} size={32} />
                <span className="text-center text-[12px] font-extrabold leading-tight">{t(m.label)}</span>
                {on && (
                  <span className="absolute right-1.5 top-1.5">
                    <Check />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Section>
      <div className="mb-3 flex items-center gap-3 rounded-2xl bg-black/20 px-3 py-2.5">
        <button type="button" aria-pressed={withPw} onClick={() => setWithPw(!withPw)} className="flex items-center gap-2 text-[16px] font-extrabold">
          <span className="grid h-7 w-7 place-items-center rounded-lg border-2 border-white/80">{withPw && <Check />}</span>
          {t('passwordOpt')}
        </button>
        {withPw && (
          <input
            className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2 text-[16px] font-bold text-[#1d3557] outline-none"
            value={o.password}
            maxLength={20}
            onChange={(e) => setO({ ...o, password: e.target.value })}
            placeholder={t('passwordPh')}
          />
        )}
      </div>
      <div className="flex justify-center pb-3">
        <button
          type="button"
          disabled={busy || (withPw && !o.password.trim())}
          className="btn-gold btn-gold-big min-w-[220px] disabled:opacity-60"
          onClick={() => void create({ ...o, password: withPw ? o.password.trim() : '' })}
        >
          {t('createBtn')}
        </button>
      </div>
    </div>
  );
}

function Field({ value, onChange, placeholder, type = 'text' }: { value: string; onChange: (v: string) => void; placeholder: string; type?: string }) {
  return (
    <input
      className="w-full rounded-xl bg-white px-3 py-2.5 text-[16px] font-bold text-[#1d3557] outline-none"
      type={type}
      value={value}
      autoCapitalize="off"
      autoCorrect="off"
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

function ProfileTab() {
  const t = useT();
  const p = useProfile();
  const on = useOnline();
  const [name, setName] = useState(p.name);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [lEmail, setLEmail] = useState('');
  const [lPw, setLPw] = useState('');
  const giftToday = on.profile?.last_gift === new Date().toISOString().slice(0, 10);
  return (
    <div className="px-2">
      <div className="mb-4 flex items-center gap-3 rounded-2xl bg-black/20 p-3">
        <Avatar n={p.avatar} size={64} />
        <div className="min-w-0 flex-1">
          <input
            className="w-full rounded-lg bg-white/90 px-2 py-1.5 text-[17px] font-black text-[#1d3557] outline-none"
            value={name}
            maxLength={24}
            placeholder={t('yourName')}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              p.setName(name.trim());
              void on.syncProfile();
            }}
          />
          <div className="mt-1.5 text-[13px] font-bold text-white/75">{t('onlineStats', { g: on.profile?.games ?? 0, w: on.profile?.wins ?? 0 })}</div>
        </div>
      </div>
      <div className="mb-4 flex items-center justify-between rounded-2xl bg-black/20 px-4 py-3">
        <span className="flex items-center gap-2 text-[26px] font-black tabular-nums">
          <Coin size={26} /> {(on.profile?.coins ?? 0).toLocaleString('ru-RU')}
        </span>
        <button type="button" disabled={giftToday || on.busy} className="btn-gold px-4 disabled:opacity-50" onClick={() => void on.gift()}>
          {t('dailyGift')}
        </button>
      </div>
      {giftToday && <p className="-mt-2 mb-4 text-center text-[13px] font-bold text-white/65">{t('giftTaken')}</p>}

      <h3 className="mb-2 text-[17px] font-black text-[#f5e04a]">{t('accountTitle')}</h3>
      {on.email ? (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl bg-black/20 px-4 py-3">
          <span className="min-w-0 truncate text-[15px] font-bold">{t('linked', { email: on.email })}</span>
          <button type="button" className="shrink-0 rounded-lg border border-white/40 px-3 py-1.5 text-[13px] font-bold" onClick={() => void on.logout()}>
            {t('logoutBtn')}
          </button>
        </div>
      ) : (
        <div className="mb-4 flex flex-col gap-2 rounded-2xl bg-black/20 p-3">
          <p className="text-[13px] font-bold leading-snug text-white/80">{t('guestNote')}</p>
          <Field value={email} onChange={setEmail} placeholder={t('emailPh')} type="email" />
          <Field value={pw} onChange={setPw} placeholder={t('passwordMinPh')} type="password" />
          <GoldButton
            onClick={async () => {
              if (await on.link(email, pw)) setPw('');
            }}
          >
            {t('linkBtn')}
          </GoldButton>
        </div>
      )}
      {!on.email && (
        <div className="mb-6 flex flex-col gap-2 rounded-2xl bg-black/20 p-3">
          <h4 className="text-[15px] font-black">{t('loginTitle')}</h4>
          <p className="text-[12px] font-bold text-white/65">{t('loginNote')}</p>
          <Field value={lEmail} onChange={setLEmail} placeholder={t('emailPh')} type="email" />
          <Field value={lPw} onChange={setLPw} placeholder={t('passwordPh')} type="password" />
          <GoldButton onClick={() => void on.login(lEmail, lPw)}>{t('loginBtn')}</GoldButton>
        </div>
      )}
    </div>
  );
}

const TABS: { id: OnlineTab; suit: Suit; label: 'tabProfile' | 'tabOpen' | 'tabPrivate' | 'tabCreate' }[] = [
  { id: 'profile', suit: 1, label: 'tabProfile' },
  { id: 'open', suit: 3, label: 'tabOpen' },
  { id: 'private', suit: 0, label: 'tabPrivate' },
  { id: 'create', suit: 2, label: 'tabCreate' },
];

/** The online lobby: open and private tables, create a table, the online profile. */
export function OnlineScreen() {
  const t = useT();
  const setScreen = useGame((s) => s.setScreen);
  const table = useSettings((s) => s.table);
  const on = useOnline();
  useEffect(() => {
    if (on.status === 'off') void on.connect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (on.status !== 'ready') return;
    const id = setInterval(() => void on.loadRooms(), 15000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on.status]);

  return (
    <div className="fixed inset-0 flex flex-col text-white" style={{ background: TABLES[table === 'random' ? 1 : table] }}>
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: `${NOISE_BG}, ${CLOTH_BG}` }} />
      <header className="pt-safe relative z-10 shrink-0 px-3 pb-2">
        <div className="relative flex h-12 items-center justify-center">
          <button type="button" onClick={() => setScreen('home')} className="btn-ghost absolute left-0" aria-label="back">
            <Icon name="back" size={22} />
          </button>
          <h1 className="flex items-center gap-2 text-[21px] font-black tracking-wide drop-shadow">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            {t('onlineTitle')}
          </h1>
          {on.profile && (
            <span className="absolute right-0 flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1.5 text-[15px] font-black tabular-nums">
              <Coin size={18} /> {shortNum(on.profile.coins)}
            </span>
          )}
        </div>
      </header>
      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[560px] px-2">
          {on.status === 'ready' ? (
            <>
              {on.tab === 'profile' && <ProfileTab />}
              {on.tab === 'open' && <OpenTab />}
              {on.tab === 'private' && <PrivateTab />}
              {on.tab === 'create' && <CreateTab />}
            </>
          ) : on.status === 'error' ? (
            <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
              <p className="text-[16px] font-bold">{t('connectError')}</p>
              <GoldButton onClick={() => void on.connect()}>{t('retry')}</GoldButton>
            </div>
          ) : (
            <p className="py-16 text-center text-[16px] font-bold text-white/80">{t('connecting')}</p>
          )}
        </div>
      </main>
      <nav className="pb-safe relative z-10 shrink-0 bg-[#f4f6f9] text-[#5d6673] shadow-[0_-2px_10px_rgba(0,0,0,0.25)]">
        <div className="mx-auto grid max-w-[560px] grid-cols-4">
          {TABS.map((tab) => {
            const active = on.tab === tab.id;
            return (
              <button key={tab.id} type="button" onClick={() => on.setTab(tab.id)} className="flex flex-col items-center gap-0.5 pb-1.5 pt-2">
                <span className="relative">
                  <SuitIcon suit={tab.suit} size={30} color={active ? (tab.suit === 0 || tab.suit === 1 ? '#1d1f24' : '#e0313b') : '#b8bec7'} />
                  {tab.id === 'private' && (
                    <span className="absolute inset-0 grid place-items-center pt-1 text-white">
                      <Lock size={13} />
                    </span>
                  )}
                  {tab.id === 'create' && <span className="absolute inset-0 grid place-items-center text-[18px] font-black leading-none text-white">+</span>}
                </span>
                <span className={['text-[12.5px] font-bold', active ? 'text-[#c8202b]' : ''].join(' ')}>{t(tab.label)}</span>
              </button>
            );
          })}
        </div>
      </nav>
      <OnlineNotice />
    </div>
  );
}

export function OnlineNotice() {
  const t = useT();
  const notice = useOnline((s) => s.notice);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[250] flex justify-center px-4">
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.id}
            className="rounded-full bg-black/80 px-4 py-2 text-center text-[14px] font-bold text-white shadow-lg"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {t(notice.key, notice.params)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
