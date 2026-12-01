import type { TKey } from '@/i18n';

/** Returns an i18n key describing the first problem, or null when valid. */
export function passwordIssue(p: string): TKey | null {
  if (p.length < 8) return 'password_short';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'password_mix';
  return null;
}
export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
export const usernameOk = (u: string) => /^[a-z0-9_]{3,20}$/.test(u);
