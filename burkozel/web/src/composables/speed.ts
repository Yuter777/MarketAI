/** `?fast` in the URL shortens all pauses (used by the automated browser run). */
export const SPEED = typeof location !== 'undefined' && new URLSearchParams(location.search).has('fast') ? 0.08 : 1;
