import { Capacitor, registerPlugin } from '@capacitor/core';
import { create } from 'zustand';
import { type ProfileData, useProfile } from './profile';
import { type Stats, useStats } from './stats';
import { loadJson, saveJson } from './storage';

/**
 * Cloud save through Google Play Games (Saved Games), so the same Google
 * account on another phone continues the profile, missions, statistics and
 * an unfinished game. Everything also stays on the phone; the cloud copy is
 * only used when it is newer.
 */

interface PlayGamesPlugin {
  status(): Promise<{ configured: boolean; signedIn: boolean }>;
  signIn(): Promise<{ signedIn: boolean; player?: string }>;
  save(o: { data: string }): Promise<void>;
  load(): Promise<{ data: string | null }>;
}

const PlayGames = registerPlugin<PlayGamesPlugin>('PlayGames');

function isAndroid(): boolean {
  return Capacitor.getPlatform() === 'android';
}

/** Keys of the game's own local saves that travel with the profile. */
const GAME_SAVE_KEY = 'burkozel.save.v2';
const STATS_KEY = 'burkozel.stats.v1';
const CONNECTED_KEY = 'bura.cloud.connected';

interface CloudPayload {
  v: 1;
  savedAt: number;
  profile: ProfileData;
  stats: Partial<Stats>;
  game: unknown;
}

export type CloudStatus = 'web' | 'notConfigured' | 'signedOut' | 'busy' | 'signedIn' | 'error';

interface CloudStore {
  status: CloudStatus;
  player: string | null;
  lastSync: number | null;
  error: string | null;
  init: () => Promise<void>;
  connect: () => Promise<'restored' | 'saved' | 'failed'>;
  push: () => Promise<boolean>;
}

function payload(): CloudPayload {
  return {
    v: 1,
    savedAt: Date.now(),
    profile: useProfile.getState().data(),
    stats: loadJson<Partial<Stats>>(STATS_KEY, {}),
    game: loadJson<unknown>(GAME_SAVE_KEY, null),
  };
}

/** Adopt the cloud copy when its profile is newer than the one on this phone. */
function adopt(remote: CloudPayload): boolean {
  const local = useProfile.getState();
  if (!remote.profile || remote.profile.updatedAt <= local.updatedAt) return false;
  useProfile.getState().replace(remote.profile);
  if (remote.stats) {
    saveJson(STATS_KEY, remote.stats);
    useStats.setState(remote.stats);
  }
  if (remote.game && !loadJson<unknown>(GAME_SAVE_KEY, null)) saveJson(GAME_SAVE_KEY, remote.game);
  return true;
}

export const useCloud = create<CloudStore>((set, get) => ({
  // Cloud save goes through Google Play Games, so it exists only in the Android app.
  status: isAndroid() ? 'signedOut' : 'web',
  player: null,
  lastSync: loadJson<number | null>('bura.cloud.lastSync', null),
  error: null,

  /** On start: if this phone was connected before, sign in quietly and pull a newer copy. */
  init: async () => {
    if (!isAndroid()) return;
    try {
      const st = await PlayGames.status();
      if (!st.configured) {
        set({ status: 'notConfigured' });
        return;
      }
      if (st.signedIn || loadJson<boolean>(CONNECTED_KEY, false)) {
        if (st.signedIn) set({ status: 'signedIn' });
        const res = await PlayGames.load();
        if (res.data) adopt(JSON.parse(res.data) as CloudPayload);
        set({ status: 'signedIn' });
      }
    } catch {
      /* stay signed out; the player can connect from the profile */
    }
  },

  connect: async () => {
    if (!isAndroid()) return 'failed';
    set({ status: 'busy', error: null });
    try {
      const st = await PlayGames.status();
      if (!st.configured) {
        set({ status: 'notConfigured' });
        return 'failed';
      }
      const who = await PlayGames.signIn();
      saveJson(CONNECTED_KEY, true);
      set({ player: who.player ?? null });
      const res = await PlayGames.load();
      const restored = res.data ? adopt(JSON.parse(res.data) as CloudPayload) : false;
      await get().push();
      set({ status: 'signedIn' });
      return restored ? 'restored' : 'saved';
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      set({ status: msg.includes('not configured') ? 'notConfigured' : 'error', error: msg });
      return 'failed';
    }
  },

  push: async () => {
    if (!isAndroid() || !loadJson<boolean>(CONNECTED_KEY, false)) return false;
    try {
      await PlayGames.save({ data: JSON.stringify(payload()) });
      const now = Date.now();
      saveJson('bura.cloud.lastSync', now);
      set({ lastSync: now, status: 'signedIn' });
      return true;
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) });
      return false;
    }
  },
}));

// Save to the cloud a few seconds after the profile changes (end of a game, a claimed mission…).
let timer: ReturnType<typeof setTimeout> | null = null;
useProfile.subscribe((s, prev) => {
  if (s.updatedAt === prev.updatedAt) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void useCloud.getState().push(), 4000);
});
