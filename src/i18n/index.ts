import { en, type TKey } from './en';
import { bn } from './bn';
import { useUi } from '@/store/ui';

export type Lang = 'en' | 'bn';
export const dictionaries: Record<Lang, Record<TKey, string>> = { en, bn };

/** React hook: const t = useT(); t('nav_chats') */
export function useT() {
  const lang = useUi((s) => s.lang);
  return (key: TKey) => dictionaries[lang][key] ?? en[key];
}
export type { TKey };
