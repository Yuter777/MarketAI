import type { ReactNode } from 'react';
import { useGame, type Screen } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { CLOTH_BG, NOISE_BG, TABLES } from '../theme';
import { Icon } from './Icon';

/** Full-screen page on the table cloth with a centred title and a back arrow. */
export function ScreenShell({ title, children, back = 'home' }: { title: string; children: ReactNode; back?: Screen }) {
  const setScreen = useGame((s) => s.setScreen);
  const table = useSettings((s) => s.table);
  return (
    <div className="fixed inset-0 flex flex-col text-white" style={{ background: TABLES[table === 'random' ? 1 : table] }}>
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: `${NOISE_BG}, ${CLOTH_BG}` }} />
      <header className="pt-safe relative z-10 shrink-0 px-3 pb-2">
        <div className="relative flex h-12 items-center justify-center">
          <button type="button" onClick={() => setScreen(back)} className="btn-ghost absolute left-0" aria-label="back">
            <Icon name="back" size={22} />
          </button>
          <h1 className="text-[21px] font-black tracking-wide drop-shadow">{title}</h1>
        </div>
      </header>
      <main className="pb-safe relative z-10 min-h-0 flex-1 overflow-y-auto px-3">
        <div className="mx-auto w-full max-w-[520px]">{children}</div>
      </main>
    </div>
  );
}
