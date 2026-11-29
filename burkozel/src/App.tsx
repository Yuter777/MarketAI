import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useEffect } from 'react';
import { useT } from './i18n';
import { useGame } from './store/gameStore';
import { CardDefs } from './ui/components/Card';
import { GameScreen } from './ui/screens/GameScreen';
import { MenuScreen } from './ui/screens/MenuScreen';
import { RulesScreen } from './ui/screens/RulesScreen';
import { SettingsScreen } from './ui/screens/SettingsScreen';
import { StatsScreen } from './ui/screens/StatsScreen';
import { useLayout } from './ui/useLayout';

/** Android back button / Esc: in game → "leave?" dialog, elsewhere → back to the menu, on the menu → exit. */
function handleBack(): void {
  const s = useGame.getState();
  if (s.screen === 'game') s.setExitDialog(!s.exitDialog);
  else if (s.screen !== 'menu') s.setScreen('menu');
  else if (Capacitor.isNativePlatform()) void CapApp.exitApp();
}

export default function App() {
  const screen = useGame((s) => s.screen);
  const t = useT();
  const L = useLayout();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleBack();
    };
    window.addEventListener('keydown', onKey);
    let remove: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      void CapApp.addListener('backButton', handleBack).then((h) => (remove = () => void h.remove()));
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      remove?.();
    };
  }, []);

  return (
    <>
      <CardDefs />
      {screen === 'menu' && <MenuScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'rules' && <RulesScreen />}
      {screen === 'stats' && <StatsScreen />}
      {screen === 'game' && <GameScreen />}
      {L.portrait && L.w < 700 && screen === 'game' && (
        <div className="fixed inset-0 z-[300] grid place-items-center bg-black/85 p-6 text-center text-white">
          <div>
            <div className="mx-auto mb-3 h-16 w-10 animate-[spin_2.5s_ease-in-out_infinite] rounded-md border-4 border-amber-400" />
            <div className="text-lg font-semibold">{t('appName')}</div>
            <div className="text-white/70">↻</div>
          </div>
        </div>
      )}
    </>
  );
}
