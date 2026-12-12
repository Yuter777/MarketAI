import type { TKey } from '@core/i18n/dicts';
import { OnlineError, api, ensureSession, linkEmail, loginWithEmail, sb, signOut } from '@core/online/client';
import type { SeatIdentity } from '@core/online/identity';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { defineStore } from 'pinia';
import { useGame } from './game';
import { useProfile } from './profile';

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

interface Notice {
  id: number;
  key: TKey;
  params?: Record<string, string | number>;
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

/** Online lobby: the player's account and coins, open rooms, the room they sit in. */
export const useOnline = defineStore('online', {
  state: () => ({
    status: 'off' as 'off' | 'connecting' | 'ready' | 'error',
    uid: null as string | null,
    profile: null as OnlineProfile | null,
    email: null as string | null,
    rooms: [] as RoomRow[],
    myRoom: null as RoomRow | null,
    tab: 'open' as OnlineTab,
    busy: false,
    /** Short message (translated key) shown at the bottom. */
    notice: null as Notice | null,
  }),
  actions: {
    setTab(tab: OnlineTab) {
      this.tab = tab;
    },

    say(key: TKey, params?: Record<string, string | number>) {
      const id = noticeId++;
      this.notice = { id, key, params };
      setTimeout(() => {
        if (this.notice?.id === id) this.notice = null;
      }, 2600);
    },

    /** The room the player sits in changed: follow it (waiting room → game). */
    followRoom(room: RoomRow | null) {
      const prev = this.myRoom;
      this.myRoom = room;
      const game = useGame();
      if (!room) {
        if (game.screen === 'room') game.setScreen('online');
        return;
      }
      if (room.status === 'playing' && room.game_id) {
        if (game.online?.gameId !== room.game_id) game.startOnline(room.id, room.game_id, identitiesFor(room, this.uid!));
      } else if (room.status === 'waiting') {
        if (game.screen === 'online' || (prev && prev.id !== room.id)) game.setScreen('room');
      }
    },

    subscribe(uid: string) {
      for (const c of channels) void sb().removeChannel(c);
      channels = [
        sb()
          .channel('lobby')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, (p) => {
            const row = (p.new && 'id' in p.new ? p.new : null) as RoomRow | null;
            const old = (p.old && 'id' in p.old ? p.old : null) as { id: string } | null;
            const mine = this.myRoom;
            if (mine && old && p.eventType === 'DELETE' && old.id === mine.id) this.followRoom(null);
            if (mine && row && row.id === mine.id) {
              const stillIn = row.seats.some((s) => s?.uid === uid && !s.left);
              this.followRoom(stillIn && row.status !== 'finished' ? row : null);
            }
            if (roomsTimer) clearTimeout(roomsTimer);
            roomsTimer = setTimeout(() => void this.loadRooms(), 300);
          })
          .subscribe(),
        sb()
          .channel('me')
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${uid}` }, (p) => {
            this.profile = p.new as OnlineProfile;
          })
          .subscribe(),
      ];
    },

    async run<T>(fn: () => Promise<T>): Promise<T | null> {
      this.busy = true;
      try {
        return await fn();
      } catch (e) {
        this.say(errorKey(e));
        return null;
      } finally {
        this.busy = false;
      }
    },

    async connect() {
      if (this.status === 'connecting') return;
      this.status = 'connecting';
      try {
        const p = useProfile();
        const uid = await ensureSession(p.name, p.avatar);
        const me = await api<{ profile: OnlineProfile; email: string | null; room: RoomRow | null }>('me');
        this.uid = uid;
        this.profile = me.profile;
        this.email = me.email;
        this.status = 'ready';
        this.subscribe(uid);
        void this.syncProfile();
        await this.loadRooms();
        this.followRoom(me.room);
      } catch {
        this.status = 'error';
      }
    },

    async loadRooms() {
      const since = new Date(Date.now() - 20 * 60_000).toISOString();
      const { data } = await sb()
        .from('rooms')
        .select('*')
        .eq('status', 'waiting')
        .gte('updated_at', since)
        .order('created_at', { ascending: false })
        .limit(60);
      if (data) this.rooms = (data as RoomRow[]).filter((r) => r.seats.some((s) => s === null));
    },

    async createRoom(o: CreateOptions) {
      const res = await this.run(() => api<{ room: RoomRow }>('create', { ...o }));
      if (res) this.followRoom(res.room);
    },

    async joinRoom(id: string, password?: string): Promise<boolean> {
      const res = await this.run(() => api<{ room: RoomRow }>('join', { roomId: id, password }));
      if (res) this.followRoom(res.room);
      return !!res;
    },

    async quick(mode?: OnlineMode) {
      const res = await this.run(() => api<{ room: RoomRow }>('quick', { mode }));
      if (res) this.followRoom(res.room);
    },

    async leaveRoom() {
      const room = this.myRoom;
      if (!room) return;
      await this.run(() => api('leave', { roomId: room.id }));
      this.followRoom(null);
      useGame().setScreen('online');
    },

    async startWithBots() {
      const room = this.myRoom;
      if (!room) return;
      const res = await this.run(() => api<{ room: RoomRow }>('start', { roomId: room.id }));
      if (res) this.followRoom(res.room);
    },

    async gift() {
      const res = await this.run(() => api<{ added: number; profile: OnlineProfile }>('gift'));
      if (res) {
        this.profile = res.profile;
        this.say('giftGot', { n: res.added });
      }
    },

    async link(email: string, password: string): Promise<boolean> {
      const res = await this.run(() => linkEmail(email, password));
      if (res) {
        this.email = res;
        this.say('linkedOk');
      }
      return !!res;
    },

    async login(email: string, password: string): Promise<boolean> {
      const uid = await this.run(() => loginWithEmail(email, password));
      if (!uid) return false;
      this.status = 'off';
      await this.connect();
      return true;
    },

    async logout() {
      await this.run(() => signOut());
      for (const c of channels) void sb().removeChannel(c);
      channels = [];
      this.status = 'off';
      this.uid = null;
      this.profile = null;
      this.email = null;
      this.myRoom = null;
      await this.connect();
    },

    /** The online nick and avatar follow the player's profile in this browser. */
    async syncProfile() {
      const p = useProfile();
      const cur = this.profile;
      const nick = p.name.trim() || cur?.nick || '';
      if (!cur || !nick || (cur.nick === nick && cur.avatar === p.avatar)) return;
      try {
        const res = await api<{ profile: OnlineProfile }>('profile', { nick, avatar: p.avatar });
        this.profile = res.profile;
      } catch {
        /* not important: tried again next time */
      }
    },
  },
});
