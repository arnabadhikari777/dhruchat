import type { RealtimeClient, RealtimeEvents } from './types';

/**
 * In-memory realtime bus. A WebSocket implementation of RealtimeClient
 * can replace this later without touching any store or component.
 */
export class MockRealtimeClient implements RealtimeClient {
  private handlers = new Map<string, Set<(p: never) => void>>();
  connect() {}
  disconnect() {}
  on<K extends keyof RealtimeEvents>(event: K, handler: (payload: RealtimeEvents[K]) => void) {
    const set = this.handlers.get(event) ?? new Set();
    set.add(handler as (p: never) => void);
    this.handlers.set(event, set);
    return () => set.delete(handler as (p: never) => void);
  }
  emit<K extends keyof RealtimeEvents>(event: K, payload: RealtimeEvents[K]) {
    this.handlers.get(event)?.forEach((h) => (h as (p: RealtimeEvents[K]) => void)(payload));
  }
}
