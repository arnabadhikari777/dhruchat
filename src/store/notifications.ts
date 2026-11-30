import { create } from 'zustand';
import type { AppNotification } from '@/types';
import { services } from '@/services';

interface NotificationState {
  items: AppNotification[];
  /** Ids that were unread when the bell was last pressed; lets the page highlight them once. */
  freshIds: string[];
  unread: number;
  load(): Promise<void>;
  push(n: AppNotification): void;
  /** Bell press: everything becomes read and the badge drops to 0 immediately (optimistic). */
  markAllRead(): void;
  /** "Clear notifications": empties the list now; the service deletes server-side later. */
  clearAll(): void;
}

const countUnread = (items: AppNotification[]) => items.filter((n) => !n.read).length;

export const useNotifications = create<NotificationState>((set, get) => ({
  items: [],
  freshIds: [],
  unread: 0,
  async load() {
    const items = await services.notifications.list();
    set({ items, unread: countUnread(items) });
  },
  push(n) {
    const items = [n, ...get().items];
    set({ items, unread: countUnread(items) });
  },
  markAllRead() {
    const { items } = get();
    const freshIds = items.filter((n) => !n.read).map((n) => n.id);
    set({ items: items.map((n) => ({ ...n, read: true })), freshIds, unread: 0 });
    void services.notifications.markAllRead();
  },
  clearAll() {
    set({ items: [], freshIds: [], unread: 0 });
    void services.notifications.clearAll();
  },
}));
