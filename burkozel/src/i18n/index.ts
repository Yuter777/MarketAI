import { useSettings } from '../store/settings';
import { translate, type TKey } from './dicts';

export * from './dicts';

/** React: translate in the chosen language (re-renders when it changes). */
export function useT(): (key: TKey, params?: Record<string, string | number>) => string {
  const lang = useSettings((s) => s.lang);
  return (key, params) => translate(lang, key, params);
}
