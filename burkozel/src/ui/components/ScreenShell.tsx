import type { ReactNode } from 'react';
import { useGame, type Screen } from '../../store/gameStore';
import { NOISE_BG } from '../theme';
import { Icon } from './Icon';

/** White title bar with a back arrow over the blue menu cloth (the menus' look). */
export function MenuHeader({ title, onBack, right }: { title: ReactNode; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="menu-header pt-safe relative z-10 shrink-0">
      <div className="relative mx-auto flex h-12 max-w-[560px] items-center justify-center px-3">
        {onBack && (
          <button type="button" onClick={onBack} className="absolute left-1 grid h-11 w-11 place-items-center rounded-xl text-[#6b7480] active:bg-black/5" aria-label="back">
            <Icon name="back" size={24} />
          </button>
        )}
        <h1 className="flex items-center gap-2 truncate px-12 text-[21px] font-semibold text-[#5d6673]">{title}</h1>
        {right && <div className="absolute right-2 flex items-center">{right}</div>}
      </div>
    </header>
  );
}

/** Full-screen menu page: white title bar, blue cloth below. */
export function ScreenShell({ title, children, back = 'home', right }: { title: ReactNode; children: ReactNode; back?: Screen; right?: ReactNode }) {
  const setScreen = useGame((s) => s.setScreen);
  return (
    <div className="menu-body fixed inset-0 flex flex-col text-white">
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: NOISE_BG }} />
      <MenuHeader title={title} onBack={() => setScreen(back)} right={right} />
      <main className="pb-safe relative z-10 min-h-0 flex-1 overflow-y-auto px-3 pt-3">
        <div className="mx-auto w-full max-w-[520px]">{children}</div>
      </main>
    </div>
  );
}
