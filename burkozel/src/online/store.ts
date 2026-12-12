import type { RealtimeChannel } from '@supabase/supabase-js';
import { create } from 'zustand';
import type { TKey } from '../i18n';
import { useGame, type OnlineView } from '../store/gameStore';
import { useProfile } from '../store/profile';
import { OnlineError, api, ensureSession, linkEmail, loginWithEmail, sb, signOut } from './client';
import type { SeatIdentity } from './identity';

export type OnlineMode = '2' | '3' | '4' | '2x2';

export interface RoomSeat {
  uid?: string;
  nick?: string;
  avatar?: number;
  bot?: boolean;
  left?: boolean;
}

export interface RoomRow {
  id: string;
  owner: string;
  stake: number;
  mode: OnlineMode;
  penalty_limit: number;
  trump_change: boolean;
  bura_wins: boolean;
  redeal: boolean;
  private: boolean;
  seats: (RoomSeat | null)[];
  status: 'waiting' | 'playing' | 'finished';
  game_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface OnlineProfile {
  nick: string;
  avatar: number;
  coins: number;
  games: number;
  wins: number;
  last_gift: string | null;
}

export type OnlineTab = 'profile' | 'open' | 'private' | 'create';

export interface CreateOptions {
  stake: number;
  mode: OnlineMode;
  penaltyLimit: 12 | 24;
  trumpChange: boolean;
  buraWins: boolean;
  redeal: boolean;
  password: string;
}

/** Bets offered on the create screen (the server accepts exactly these). */
export const STAKES = [0, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];

interface OnlineStore {
  status: 'off' | 'connecting' | 'ready' | 'error';
  uid: string | null;
  profile: OnlineProfile | null;
  email: string | null;
  rooms: RoomRow[];
  myRoom: RoomRow | null;
  tab: OnlineTab;
  busy: boolean;
  /** Short message (translated key) shown at the bottom. */
  notice: { id: number; key: TKey; params?: Record<string, string | number> } | null;
  setTab: (t: OnlineTab) => void;
  connect: () => Promise<void>;
  loadRooms: () => Promise<void>;
  createRoom: (o: CreateOptions) => Promise<void>;
  joinRoom: (id: string, password?: string) => Promise<boolean>;
  quick: (mode?: OnlineMode) => Promise<void>;
  leaveRoom: () => Promise<void>;
  startWithBots: () => Promise<void>;
  gift: () => Promise<void>;
  link: (email: string, password: string) => Promise<boolean>;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  syncProfile: () => Promise<void>;
  say: (key: TKey, params?: Record<string, string | number>) => void;
}

let channels: RealtimeChannel[] = [];
let roomsTimer: ReturnType<typeof setTimeout> | null = null;
let noticeId = 1;

function errorKey(e: unknown): TKey {
  const code = e instanceof OnlineError ? e.code : 'generic';
  const known = ['no_coins', 'password', 'full', 'started', 'email_taken', 'bad_email', 'short_password', 'bad_login', 'network', 'in_game'];
  return (known.includes(code) ? `err_${code}` : 'err_generic') as TKey;
}

/** The room's seats turned so that `uid` sits at 0 (as the table draws it). */
export function identitiesFor(room: RoomRow, uid: string): SeatIdentity[] {
  const n = room.seats.length;
  const mine = Math.max(0, room.seats.findIndex((s) => s?.uid === uid));
  return room.seats.map((_, i) => {
    const s = room.seats[(i + mine) % n];
    return { nick: s?.nick, avatar: s?.avatar, bot: !!s?.bot || !s?.uid, left: !!s?.left };
  });
}

export const useOnline = create<OnlineStore>((set, get) => {
  /** The room the player sits in changed: follow it (waiting room → game). `row`: the first view, when the server sent it along. */
  const followRoom = (room: RoomRow | null, row?: OnlineView) => {
    const prev = get().myRoom;
    set({ myRoom: room });
    const game = useGame.getState();
    if (!room) {
      if (game.screen === 'room') game.setScreen('online');
      return;
    }
    if (room.status === 'playing' && room.game_id) {
      if (game.online?.gameId !== room.game_id) game.startOnline(room.id, room.game_id, identitiesFor(room, get().uid!));
      if (row) useGame.getState().receiveOnline(row);
    } else if (room.status === 'waiting') {
      if (game.screen === 'online' || (prev && prev.id !== room.id)) game.setScreen('room');
    }
  };

  const subscribe = (uid: string) => {
    for (const c of channels) void sb().removeChannel(c);
    channels = [
      sb()
        .channel('lobby')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, (p) => {
          const row = (p.new && 'id' in p.new ? p.new : null) as RoomRow | null;
          const old = (p.old && 'id' in p.old ? p.old : null) as { id: string } | null;
          const mine = get().myRoom;
          if (mine && old && p.eventType === 'DELETE' && old.id === mine.id) followRoom(null);
          if (mine && row && row.id === mine.id) {
            const stillIn = row.seats.some((s) => s?.uid === uid && !s.left);
            followRoom(stillIn && row.status !== 'finished' ? row : null);
          }
          if (roomsTimer) clearTimeout(roomsTimer);
          roomsTimer = setTimeout(() => void get().loadRooms(), 300);
        })
        .subscribe(),
      sb()
        .channel('me')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${uid}` }, (p) => {
          set({ profile: p.new as OnlineProfile });
        })
        .subscribe(),
    ];
  };

  const run = async <T>(fn: () => Promise<T>): Promise<T | null> => {
    set({ busy: true });
    try {
      return await fn();
    } catch (e) {
      get().say(errorKey(e));
      return null;
    } finally {
      set({ busy: false });
    }
  };

  return {
    status: 'off',
    uid: null,
    profile: null,
    email: null,
    rooms: [],
    myRoom: null,
    tab: 'open',
    busy: false,
    notice: null,

    setTab: (tab) => set({ tab }),

    say: (key, params) => {
      const id = noticeId++;
      set({ notice: { id, key, params } });
      setTimeout(() => {
        if (get().notice?.id === id) set({ notice: null });
      }, 2600);
    },

    connect: async () => {
      if (get().status === 'connecting') return;
      set({ status: 'connecting' });
      try {
        const p = useProfile.getState();
        const uid = await ensureSession(p.name, p.avatar);
        const me = await api<{ profile: OnlineProfile; email: string | null; room: RoomRow | null }>('me');
        set({ uid, profile: me.profile, email: me.email, status: 'ready' });
        subscribe(uid);
        void get().syncProfile();
        await get().loadRooms();
        followRoom(me.room);
      } catch {
        set({ status: 'error' });
      }
    },

    loadRooms: async () => {
      const since = new Date(Date.now() - 20 * 60_000).toISOString();
      const { data } = await sb()
        .from('rooms')
        .select('*')
        .eq('status', 'waiting')
        .gte('updated_at', since)
        .order('created_at', { ascending: false })
        .limit(60);
      if (data) set({ rooms: (data as RoomRow[]).filter((r) => r.seats.some((s) => s === null)) });
    },

    createRoom: async (o) => {
      const res = await run(() => api<{ room: RoomRow }>('create', { ...o }));
      if (res) followRoom(res.room);
    },

    joinRoom: async (id, password) => {
      const res = await run(() => api<{ room: RoomRow; row?: OnlineView }>('join', { roomId: id, password }));
      if (res) followRoom(res.room, res.row);
      return !!res;
    },

    quick: async (mode) => {
      const res = await run(() => api<{ room: RoomRow; row?: OnlineView }>('quick', { mode }));
      if (res) followRoom(res.room, res.row);
    },

    leaveRoom: async () => {
      const room = get().myRoom;
      if (!room) return;
      await run(() => api('leave', { roomId: room.id }));
      followRoom(null);
      useGame.getState().setScreen('online');
    },

    startWithBots: async () => {
      const room = get().myRoom;
      if (!room) return;
      const res = await run(() => api<{ room: RoomRow; row?: OnlineView }>('start', { roomId: room.id }));
      if (res) followRoom(res.room, res.row);
    },

    gift: async () => {
      const res = await run(() => api<{ added: number; profile: OnlineProfile }>('gift'));
      if (res) {
        set({ profile: res.profile });
        get().say('giftGot', { n: res.added });
      }
    },

    link: async (email, password) => {
      const res = await run(() => linkEmail(email, password));
      if (res) {
        set({ email: res });
        get().say('linkedOk');
      }
      return !!res;
    },

    login: async (email, password) => {
      const uid = await run(() => loginWithEmail(email, password));
      if (!uid) return false;
      set({ status: 'off' });
      await get().connect();
      return true;
    },

    logout: async () => {
      await run(() => signOut());
      for (const c of channels) void sb().removeChannel(c);
      channels = [];
      set({ status: 'off', uid: null, profile: null, email: null, myRoom: null });
      await get().connect();
    },

    /** The online nick and avatar follow the player's profile on this phone. */
    syncProfile: async () => {
      const p = useProfile.getState();
      const cur = get().profile;
      const nick = p.name.trim() || cur?.nick || '';
      if (!cur || !nick || (cur.nick === nick && cur.avatar === p.avatar)) return;
      try {
        const res = await api<{ profile: OnlineProfile }>('profile', { nick, avatar: p.avatar });
        set({ profile: res.profile });
      } catch {
        /* not important: tried again next time */
      }
    },
  };
});
