import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useEffect, useState } from 'react';
import { useT } from './i18n';
import { useGame } from './store/gameStore';
import { preloadCards } from './ui/components/Card';
import { GameScreen } from './ui/screens/GameScreen';
import { HomeScreen } from './ui/screens/HomeScreen';
import { RulesScreen } from './ui/screens/RulesScreen';

/** Android back button / Esc: in game → "leave?" dialog, on a sub-screen → home, on home → exit. */
function handleBack(): void {
  const s = useGame.getState();
  if (s.screen === 'game') s.setExitDialog(!s.exitDialog);
  else if (s.aboutOpen) s.setAbout(false);
  else if (s.screen !== 'home') s.setScreen('home');
  else if (Capacitor.isNativePlatform()) void CapApp.exitApp();
}

function useIsLandscapePhone(): boolean {
  const calc = () => window.innerWidth > window.innerHeight && window.innerHeight < 500;
  const [v, setV] = useState(calc);
  useEffect(() => {
    const on = () => setV(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return v;
}

export default function App() {
  const screen = useGame((s) => s.screen);
  const t = useT();
  const landscapePhone = useIsLandscapePhone();

  useEffect(() => preloadCards(), []);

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
      {screen === 'home' && <HomeScreen />}
      {screen === 'rules' && <RulesScreen />}
      {screen === 'game' && <GameScreen />}
      {landscapePhone && (
        <div className="fixed inset-0 z-[300] grid place-items-center bg-[#0b3a3d] p-6 text-center text-white">
          <div>
            <div className="mx-auto mb-3 h-14 w-9 rounded-md border-4 border-[#f5e04a]" />
            <div className="text-lg font-black">{t('rotate')}</div>
          </div>
        </div>
      )}
    </>
  );
}
