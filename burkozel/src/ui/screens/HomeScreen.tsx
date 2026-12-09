import { useState, type ReactNode } from 'react';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { claimableCount, levelInfo, useProfile } from '../../store/profile';
import { Avatar } from '../components/Avatar';
import { Coin } from '../components/Coin';
import { Icon, type IconName } from '../components/Icon';
import { ComputerIcon, PeopleOnlineIcon } from '../components/PlayMode';
import { NOISE_BG } from '../theme';

/** One cell of the menu grid: a white icon over an italic caption. */
function Cell({
  icon,
  label,
  sub,
  onClick,
  wide = false,
  badge,
  testId,
  live = false,
}: {
  icon: ReactNode;
  label: string;
  sub?: string;
  onClick: () => void;
  wide?: boolean;
  badge?: number;
  testId?: string;
  live?: boolean;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={['menu-cell relative flex flex-col items-center justify-center gap-1 border-b py-3.5', wide ? 'col-span-2' : 'even:border-l'].join(' ')}
    >
      <span className="relative flex items-center gap-2 text-white">
        {icon}
        {live && <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />}
      </span>
      <span className={['font-display leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]', wide ? 'text-[32px]' : 'text-[25px]'].join(' ')}>{label}</span>
      {sub && <span className="text-[12.5px] font-bold text-white/75">{sub}</span>}
      {!!badge && <span className="absolute right-3 top-2 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-black">{badge}</span>}
    </button>
  );
}

const icon = (name: IconName) => <Icon name={name} size={26} />;

/** Main menu: profile card on white, then the menu grid on the blue cloth. */
export function HomeScreen() {
  const t = useT();
  const { resume, hasSave, setScreen } = useGame.getState();
  const [canResume] = useState(hasSave);
  const p = useProfile();
  const lv = levelInfo(p.xp);
  const claimable = claimableCount(p);

  return (
    <div className="menu-body fixed inset-0 flex flex-col overflow-hidden text-white">
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: NOISE_BG }} />
      {/* profile card */}
      <div className="menu-header pt-safe relative z-10 shrink-0">
        <div className="mx-auto max-w-[560px] px-3 pb-3">
          <div className="pb-2 text-center text-[21px] font-semibold text-[#5d6673]">{t('appName')}</div>
          <button type="button" onClick={() => setScreen('profile')} className="flex w-full items-center gap-3 text-left">
            <Avatar n={p.avatar} size={76} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[20px] font-extrabold text-[#2b3440]">{p.name || t('you')}</div>
              <div className="mt-1 flex items-center gap-2 text-[13px] font-bold text-[#6b7480]">
                <span>{t('level', { n: lv.level })}</span>
                <span className="h-2 w-24 overflow-hidden rounded-full bg-black/10">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(lv.into / lv.need) * 100}%` }} />
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[26px] font-semibold tabular-nums text-[#d9283b]">
              {p.coins} <Coin size={26} />
            </div>
          </button>
        </div>
      </div>

      {/* menu grid */}
      <main className="pb-safe relative z-10 min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-[560px] grid-cols-2">
          {canResume && <Cell wide icon={icon('play')} label={t('continue')} sub={t('continueSub')} onClick={resume} />}
          <Cell wide testId="play-offline" icon={<ComputerIcon size={30} />} label={t('menuPlayOffline')} sub={t('modeOfflineSub')} onClick={() => setScreen('newGame')} />
          <Cell wide testId="play-online" icon={<PeopleOnlineIcon size={32} />} label={t('menuPlayOnline')} sub={t('modeOnlineSub')} onClick={() => setScreen('online')} live />
          <Cell icon={icon('partner')} label={t('profileTitle')} onClick={() => setScreen('profile')} />
          <Cell icon={icon('trophy')} label={t('menuMissions')} onClick={() => setScreen('profile')} badge={claimable} />
          <Cell icon={icon('gear')} label={t('settingsTitle')} onClick={() => setScreen('settings')} />
          <Cell icon={icon('book')} label={t('menuRules')} onClick={() => setScreen('rules')} />
        </div>
      </main>
      <HomeToast />
    </div>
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
