import { create } from 'zustand';
import type { User } from '@/types';
import { services } from '@/services';

interface PeopleState {
  byId: Record<string, User>;
  ensure(ids: string[]): Promise<void>;
  refresh(ids: string[]): Promise<void>;
  set(u: User): void;
}

/** Small cache of user records so chat rows, call screens etc. can show names/avatars. */
export const usePeople = create<PeopleState>((set, get) => ({
  byId: {},
  async ensure(ids) {
    const missing = [...new Set(ids)].filter((id) => id !== 'me' && !get().byId[id]);
    if (!missing.length) return;
    const found = await services.people.getMany(missing);
    set((s) => ({ byId: { ...s.byId, ...Object.fromEntries(found.map((u) => [u.id, u])) } }));
  },
  async refresh(ids) {
    const found = await services.people.getMany(ids);
    set((s) => ({ byId: { ...s.byId, ...Object.fromEntries(found.map((u) => [u.id, u])) } }));
  },
  set: (u) => set((s) => ({ byId: { ...s.byId, [u.id]: u } })),
}));
