import { translate, type TKey } from '@core/i18n/dicts';
import { useSettings } from '../stores/settings';

export type T = (key: TKey, params?: Record<string, string | number>) => string;

/** Translate in the chosen language; templates that call it re-render when the language changes. */
export function useT(): T {
  const settings = useSettings();
  return (key, params) => translate(settings.lang, key, params);
}
