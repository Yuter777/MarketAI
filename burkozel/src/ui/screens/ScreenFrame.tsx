import type { ReactNode } from 'react';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { Icon } from '../components/Icon';
import { TABLE_BG } from './GameScreen';

/** Common frame for menu sub-screens: header with back button, scrollable body. */
export function ScreenFrame({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  const setScreen = useGame((s) => s.setScreen);
  const tableColor = useSettings((s) => s.tableColor);
  return (
    <div className="fixed inset-0 flex flex-col text-white" style={{ background: TABLE_BG[tableColor] }}>
      <div className="felt-texture pointer-events-none absolute inset-0" />
      <header className="safe-x relative z-10 flex h-12 shrink-0 items-center gap-2 px-3">
        <button type="button" onClick={() => setScreen('menu')} className="flex h-9 items-center gap-1 rounded-full bg-black/30 pl-2 pr-3 text-sm font-semibold hover:bg-black/45">
          <Icon name="back" size={18} /> {t('back')}
        </button>
        <h1 className="text-lg font-bold">{title}</h1>
      </header>
      <main className="safe-x relative z-10 min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        <div className="mx-auto max-w-2xl rounded-2xl bg-black/30 p-3 sm:p-4">{children}</div>
      </main>
    </div>
  );
}
