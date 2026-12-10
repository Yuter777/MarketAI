/**
 * Public address and publishable key of the Bura online server (Supabase project
 * "bura-online"). Both are meant to be public: what a player may do is enforced
 * by the server function and row-level security, not by keeping these secret.
 */
export const ONLINE_URL = 'https://mvtgslsuepyahhyhlytt.supabase.co';
export const ONLINE_KEY = 'sb_publishable_VFZl-mXvMtPGqAKprYSXbQ_zsKYyS77';
/**
 * The server function runs next to the database (Frankfurt). Left to itself it runs in
 * the region nearest the phone and every database step then crosses half the world:
 * a move took ~0.8–1.1 s that way and ~0.25 s here.
 */
export const ONLINE_REGION = 'eu-central-1';
