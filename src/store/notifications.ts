import { create } from 'zustand';
import type { AppNotification, NotificationPrefs } from '@/types';
import { services } from '@/services';

interface NotificationState {
  items: AppNotification[];
  prefs: NotificationPrefs | null;
  /** Ids that were unread when the bell was last pressed; lets the page highlight them once. */
  freshIds: string[];
  unread: number;
  load(): Promise<void>;
  push(n: AppNotification): void;
  /** Bell press: everything becomes read and the badge drops to 0 immediately (optimistic). */
  markAllRead(): void;
  markRead(id: string): void;
  /** Remove a single notification. */
  remove(id: string): void;
  /** "Clear notifications": empties the list now; the service deletes server-side later. */
  clearAll(): void;
  setPrefs(patch: Partial<NotificationPrefs>): Promise<void>;
}

const countUnread = (items: AppNotification[]) => items.filter((n) => !n.read).length;

export const useNotifications = create<NotificationState>((set, get) => ({
  items: [], prefs: null, freshIds: [], unread: 0,
  async load() {
    const [items, prefs] = await Promise.all([services.notifications.list(), services.notifications.getPrefs()]);
    set({ items, prefs, unread: countUnread(items) });
  },
  push(n) {
    const prefs = get().prefs;
    if (prefs && prefs[n.type] === false) return; // category disabled in preferences
    const items = [n, ...get().items];
    set({ items, unread: countUnread(items) });
  },
  markAllRead() {
    const { items } = get();
    const freshIds = items.filter((n) => !n.read).map((n) => n.id);
    set({ items: items.map((n) => ({ ...n, read: true })), freshIds, unread: 0 });
    void services.notifications.markAllRead();
  },
  markRead(id) {
    const items = get().items.map((n) => (n.id === id ? { ...n, read: true } : n));
    set({ items, unread: countUnread(items) });
    void services.notifications.markRead(id);
  },
  remove(id) {
    const items = get().items.filter((n) => n.id !== id);
    set({ items, unread: countUnread(items) });
    void services.notifications.remove(id);
  },
  clearAll() {
    set({ items: [], freshIds: [], unread: 0 });
    void services.notifications.clearAll();
  },
  async setPrefs(patch) {
    set((s) => ({ prefs: s.prefs ? { ...s.prefs, ...patch } : s.prefs }));
    set({ prefs: await services.notifications.setPrefs(patch) });
  },
}));
