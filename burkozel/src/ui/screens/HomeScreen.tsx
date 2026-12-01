import { motion } from 'framer-motion';
import { useState } from 'react';
import { makeCard } from '../../engine/deck';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { claimableCount, levelInfo, useProfile } from '../../store/profile';
import { useSettings } from '../../store/settings';
import { Avatar } from '../components/Avatar';
import { CardFace } from '../components/Card';
import { Coin } from '../components/Coin';
import { Icon, type IconName } from '../components/Icon';
import { ComputerIcon, PeopleOnlineIcon } from '../components/PlayMode';
import { CLOTH_BG, NOISE_BG, TABLES } from '../theme';

const LOGO = [makeCard(3, 8), makeCard(0, 8), makeCard(2, 8), makeCard(1, 8)];

/** Main menu: profile chip, logo, PLAY / CONTINUE, ONLINE and shortcuts. */
export function HomeScreen() {
  const t = useT();
  const { resume, hasSave, setScreen } = useGame.getState();
  const [canResume] = useState(hasSave);
  const table = useSettings((s) => s.table);
  const p = useProfile();
  const lv = levelInfo(p.xp);
  const claimable = claimableCount(p);
  const short = Math.min(window.innerWidth, window.innerHeight * 0.75);
  const cw = Math.round(Math.max(56, Math.min(110, short * 0.2)));

  const shortcuts: { icon: IconName; label: string; go: () => void; badge?: number }[] = [
    { icon: 'partner', label: t('profileTitle'), go: () => setScreen('profile') },
    { icon: 'trophy', label: t('menuMissions'), go: () => setScreen('profile'), badge: claimable },
    { icon: 'gear', label: t('settingsTitle'), go: () => setScreen('settings') },
    { icon: 'book', label: t('menuRules'), go: () => setScreen('rules') },
  ];

  return (
    <div className="fixed inset-0 overflow-hidden text-white" style={{ background: TABLES[table === 'random' ? 1 : table] }}>
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: `${NOISE_BG}, ${CLOTH_BG}` }} />
      <div className="pt-safe pb-safe relative mx-auto flex h-full max-w-[520px] flex-col px-4">
        {/* profile + coins */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button type="button" onClick={() => setScreen('profile')} className="flex min-w-0 items-center gap-2.5 rounded-full bg-black/25 py-1 pl-1 pr-3">
            <Avatar n={p.avatar} size={42} />
            <div className="min-w-0 text-left leading-tight">
              <div className="truncate text-[15px] font-black">{p.name || t('you')}</div>
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-white/75">
                <span>{t('level', { n: lv.level })}</span>
                <span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/20">
                  <span className="block h-full rounded-full bg-amber-300" style={{ width: `${(lv.into / lv.need) * 100}%` }} />
                </span>
              </div>
            </div>
          </button>
          <div className="flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-2 text-[15px] font-black">
            <Coin size={20} /> {p.coins}
          </div>
        </div>

        {/* logo */}
        <div className="flex flex-1 flex-col items-center justify-center">
          <div className="relative" style={{ width: cw * 2.6, height: cw * 1.7 }}>
            {LOGO.map((c, i) => (
              <motion.div
                key={c}
                className="absolute bottom-0"
                style={{ left: cw * 0.8, transformOrigin: '50% 110%' }}
                initial={{ rotate: 0, opacity: 0, y: 20 }}
                animate={{ rotate: (i - 1.5) * 15, opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.08, type: 'spring', stiffness: 200, damping: 18 }}
              >
                <CardFace card={c} width={cw} />
              </motion.div>
            ))}
          </div>
          <h1 className="mt-2 text-[56px] font-black leading-none tracking-tight drop-shadow-lg">{t('appName')}</h1>
          <p className="mt-1 text-[15px] font-semibold text-white/75">{t('tagline')}</p>
        </div>

        {/* buttons */}
        <div className="mx-auto flex w-full max-w-[360px] flex-col gap-3 pb-4">
          {canResume && (
            <button type="button" className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] bg-black/30 px-3 text-[16px] font-black ring-2 ring-[#f5e04a]/80" onClick={resume}>
              <Icon name="play" size={16} />
              {t('continue')}
              <span className="text-[13px] font-bold text-white/65">· {t('continueSub')}</span>
            </button>
          )}
          <ModeCard
            testId="play-offline"
            className="btn-gold"
            icon={<ComputerIcon size={28} />}
            title={t('modeOfflineTitle')}
            sub={t('modeOfflineSub')}
            onClick={() => setScreen('newGame')}
          />
          <ModeCard
            testId="play-online"
            className="btn-online"
            icon={<PeopleOnlineIcon size={30} />}
            title={t('modeOnlineTitle')}
            sub={t('modeOnlineSub')}
            onClick={() => setScreen('online')}
            live
          />
        </div>

        {/* shortcuts */}
        <div className="grid grid-cols-4 gap-2 pb-2">
          {shortcuts.map((s) => (
            <button key={s.label} type="button" onClick={s.go} className="relative flex flex-col items-center gap-1 rounded-2xl bg-black/20 py-2.5 text-[12px] font-bold text-white/85">
              <Icon name={s.icon} size={24} />
              <span className="truncate px-1">{s.label}</span>
              {!!s.badge && <span className="absolute right-2 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-black">{s.badge}</span>}
            </button>
          ))}
        </div>
      </div>
      <HomeToast />
    </div>
  );
}

/** A big menu card: icon in a circle, title, one line saying what it means. */
function ModeCard({
  icon,
  title,
  sub,
  onClick,
  className,
  testId,
  live = false,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  onClick: () => void;
  className: string;
  testId: string;
  live?: boolean;
}) {
  return (
    <button type="button" data-testid={testId} onClick={onClick} className={[className, 'flex w-full items-center gap-3 !px-3 py-2.5 text-left'].join(' ')}>
      <span className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-black/15">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[21px] font-black leading-tight">{title}</span>
        <span className="block text-[13px] font-bold leading-snug opacity-80">{sub}</span>
      </span>
      {live && <span className="mr-1 h-3 w-3 shrink-0 animate-pulse rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]" />}
    </button>
  );
}

function HomeToast() {
  const toast = useGame((s) => s.toast);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center">
      <div className="rounded-full bg-black/75 px-4 py-2 text-[14px] font-bold text-white shadow-lg">{toast.text}</div>
    </div>
  );
}
