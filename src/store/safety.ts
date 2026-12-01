import { create } from 'zustand';
import type { MessageRequest, PrivacySettings, ReportReason, User } from '@/types';
import { services } from '@/services';
import { usePeople } from './people';
import { useChat } from './chat';

interface SafetyState {
  blocked: User[];
  requests: MessageRequest[];
  sent: string[];
  privacy: PrivacySettings | null;
  load(): Promise<void>;
  block(userId: string): Promise<void>;
  unblock(userId: string): Promise<void>;
  report(userId: string, reason: ReportReason, details?: string, messageId?: string): Promise<void>;
  respond(id: string, accept: boolean): Promise<void>;
  sendRequest(userId: string, text: string): Promise<void>;
  setPrivacy(patch: Partial<PrivacySettings>): Promise<void>;
}

export const useSafety = create<SafetyState>((set, get) => ({
  blocked: [], requests: [], sent: [], privacy: null,
  async load() {
    const [blocked, requests, privacy, sent] = await Promise.all([services.safety.listBlocked(), services.safety.listRequests(), services.safety.getPrivacy(), services.safety.listSent()]);
    await usePeople.getState().ensure(requests.map((r) => r.fromUserId));
    set({ blocked, requests, privacy, sent });
  },
  async block(userId) {
    await services.safety.block(userId);
    await usePeople.getState().refresh([userId]);
    await get().load();
    await useChat.getState().loadChats();
  },
  async unblock(userId) {
    await services.safety.unblock(userId);
    await usePeople.getState().refresh([userId]);
    await get().load();
    await useChat.getState().loadChats();
  },
  async report(userId, reason, details, messageId) { await services.safety.report(userId, reason, details, messageId); },
  async respond(id, accept) {
    set((s) => ({ requests: s.requests.filter((r) => r.id !== id) }));
    await services.safety.respondRequest(id, accept);
    if (accept) await useChat.getState().loadChats();
  },
  async sendRequest(userId, text) {
    await services.safety.sendRequest(userId, text);
    set((s) => ({ sent: [...new Set([...s.sent, userId])] }));
  },
  async setPrivacy(patch) {
    set((s) => ({ privacy: s.privacy ? { ...s.privacy, ...patch } : s.privacy }));
    set({ privacy: await services.safety.setPrivacy(patch) });
  },
}));
