import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useEffect, useState } from 'react';
import { useT } from './i18n';
import { useCloud } from './store/cloud';
import { flushSave, useGame } from './store/gameStore';
import { useSettings } from './store/settings';
import { preloadCards } from './ui/components/Card';
import { GameScreen } from './ui/screens/GameScreen';
import { HomeScreen } from './ui/screens/HomeScreen';
import { NewGameScreen } from './ui/screens/NewGameScreen';
import { OnlineScreen } from './ui/screens/OnlineScreen';
import { RoomScreen } from './ui/screens/RoomScreen';
import { useOnline } from './online/store';
import { LevelUpDialog, ProfileScreen } from './ui/screens/ProfileScreen';
import { RulesScreen } from './ui/screens/RulesScreen';
import { SettingsScreen } from './ui/screens/SettingsScreen';

/** Android back button / Esc: in game → "leave?" dialog, on a sub-screen → home, on home → exit. */
function handleBack(): void {
  const s = useGame.getState();
  if (s.screen === 'game') s.setExitDialog(!s.exitDialog);
  else if (s.screen === 'room') void useOnline.getState().leaveRoom();
  else if (s.screen !== 'home') s.setScreen('home');
  else if (Capacitor.isNativePlatform()) void CapApp.exitApp();
}

/**
 * bura:// links (iPhone and Android): bura://play?mode=3&ai=easy&start=1&hint=0 starts a game
 * against the computer, bura://online opens the online lobby, anything else the menu.
 */
function openLink(url: string): void {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return;
  }
  const what = (u.hostname || u.pathname.replace(/^\/+/, '')).toLowerCase();
  const game = useGame.getState();
  const settings = useSettings.getState();
  if (what === 'play') {
    const mode = u.searchParams.get('mode');
    if (mode === '2' || mode === '3' || mode === '4' || mode === '2x2') settings.set('mode', mode);
    const ai = u.searchParams.get('ai');
    if (ai === 'easy' || ai === 'medium' || ai === 'hard') settings.set('aiLevel', ai);
    if (u.searchParams.get('hint') === '0') settings.set('hintSeen', true);
    game.newGame();
    if (u.searchParams.get('start') === '1') setTimeout(() => useGame.getState().tapScreen(), 500);
  } else if (what === 'online') game.setScreen('online');
  else if (game.screen !== 'game') game.setScreen('home');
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

  useEffect(() => {
    preloadCards();
    void useCloud.getState().init();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleBack();
    };
    window.addEventListener('keydown', onKey);
    // write the game right away when the app is hidden (it may be closed from the background)
    const onHide = () => document.visibilityState === 'hidden' && flushSave();
    document.addEventListener('visibilitychange', onHide);
    let remove: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      void CapApp.addListener('backButton', handleBack).then((h) => (remove = () => void h.remove()));
      void CapApp.addListener('appUrlOpen', ({ url }) => openLink(url));
      // save and push the latest progress when the app goes to the background
      void CapApp.addListener('pause', () => {
        flushSave();
        void useCloud.getState().push();
      });
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onHide);
      remove?.();
    };
  }, []);

  return (
    <>
      {screen === 'home' && <HomeScreen />}
      {screen === 'newGame' && <NewGameScreen />}
      {screen === 'profile' && <ProfileScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'rules' && <RulesScreen />}
      {screen === 'game' && <GameScreen />}
      {screen === 'online' && <OnlineScreen />}
      {screen === 'room' && <RoomScreen />}
      <LevelUpDialog />
      {landscapePhone && (
        <div className="fixed inset-0 z-[300] grid place-items-center bg-[#2b4f7c] p-6 text-center text-white">
          <div>
            <div className="mx-auto mb-3 h-14 w-9 rounded-md border-4 border-[#f5e04a]" />
            <div className="text-lg font-black">{t('rotate')}</div>
          </div>
        </div>
      )}
    </>
  );
}
