import { createClient, type FunctionRegion, type SupabaseClient } from '@supabase/supabase-js';
import { loadJson, removeKey, saveJson } from '../store/storage';
import { ONLINE_KEY, ONLINE_REGION, ONLINE_URL } from './config';

/**
 * Connection to the Bura online server. A player starts as a guest (no form to
 * fill in: an account is made for this phone and remembered); linking an e-mail
 * and password later keeps the same account, coins and all, for other phones.
 */

const GUEST_KEY = 'bura.online.guest.v1';

interface GuestCreds {
  email: string;
  password: string;
}

let client: SupabaseClient | null = null;

export function sb(): SupabaseClient {
  if (!client) {
    client = createClient(ONLINE_URL, ONLINE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'bura.online.session' },
      realtime: { params: { eventsPerSecond: 20 } },
    });
  }
  return client;
}

/** A server answer that is an error: `code` is one of the server's short codes (no_coins, password…). */
export class OnlineError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

/** Call the server ("api" edge function); throws OnlineError with the server's code. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function api<T = any>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb().functions.invoke('api', { body: { action, ...body }, region: ONLINE_REGION as FunctionRegion });
  if (error) {
    let code = 'network';
    const ctx = (error as { context?: { json?: () => Promise<{ error?: string }> } }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        code = (await ctx.json()).error ?? 'server';
      } catch {
        code = 'server';
      }
    }
    throw new OnlineError(code);
  }
  return data as T;
}

export async function userId(): Promise<string | null> {
  const { data } = await sb().auth.getSession();
  return data.session?.user.id ?? null;
}

/** Signed in already, or as this phone's guest (made on first use). */
export async function ensureSession(nick: string, avatar: number): Promise<string> {
  const current = await userId();
  if (current) return current;
  let creds = loadJson<GuestCreds | null>(GUEST_KEY, null);
  if (!creds) {
    creds = await api<GuestCreds>('guest', { nick, avatar });
    saveJson(GUEST_KEY, creds);
  }
  const { data, error } = await sb().auth.signInWithPassword(creds);
  if (error || !data.user) {
    // the guest account is gone (or its password changed when an e-mail was linked)
    removeKey(GUEST_KEY);
    throw new OnlineError('login');
  }
  return data.user.id;
}

/** Sign in to an e-mail account made on another phone. */
export async function loginWithEmail(email: string, password: string): Promise<string> {
  const { data, error } = await sb().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error || !data.user) throw new OnlineError('bad_login');
  return data.user.id;
}

/** Give this account an e-mail and password (it stops being a guest; the guest password is forgotten). */
export async function linkEmail(email: string, password: string): Promise<string> {
  const res = await api<{ email: string }>('link', { email, password });
  removeKey(GUEST_KEY);
  // keep the session valid with the new password
  await sb().auth.signInWithPassword({ email: res.email, password });
  return res.email;
}

/** Sign out of an e-mail account (this phone's guest account, if any, stays remembered). */
export async function signOut(): Promise<void> {
  await sb().auth.signOut();
}
