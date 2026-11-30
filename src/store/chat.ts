import { create } from 'zustand';
import type { Chat, Message } from '@/types';
import { services } from '@/services';
import { usePeople } from './people';
import { uid } from '@/lib/format';

interface ChatState {
  chats: Chat[];
  loaded: boolean;
  messages: Record<string, Message[]>;
  typing: Record<string, boolean>;
  replyTo: Record<string, Message | null>;
  activeChatId: string | null;
  loadChats(): Promise<void>;
  openChat(id: string): Promise<void>;
  closeChat(): void;
  send(chatId: string, text: string): Promise<void>;
  deleteMessage(chatId: string, messageId: string): Promise<void>;
  setReply(chatId: string, m: Message | null): void;
  ensureDirect(userId: string): Promise<string>;
  togglePin(chatId: string): Promise<void>;
  toggleMute(chatId: string): Promise<void>;
  // realtime handlers
  onNew(m: Message): void;
  onStatus(p: { chatId: string; messageId: string; status: Message['status'] }): void;
  onTyping(p: { chatId: string; typing: boolean }): void;
}

const patchChat = (chats: Chat[], id: string, f: (c: Chat) => Chat) => chats.map((c) => (c.id === id ? f(c) : c));

export const useChat = create<ChatState>((set, get) => ({
  chats: [], loaded: false, messages: {}, typing: {}, replyTo: {}, activeChatId: null,

  async loadChats() {
    const chats = await services.chat.listChats();
    await usePeople.getState().ensure(chats.flatMap((c) => c.memberIds));
    set({ chats, loaded: true });
  },

  async openChat(id) {
    set({ activeChatId: id });
    const list = await services.chat.listMessages(id);
    set((s) => ({ messages: { ...s.messages, [id]: list }, chats: patchChat(s.chats, id, (c) => ({ ...c, unread: 0 })) }));
    void services.chat.markRead(id);
  },
  closeChat() { set({ activeChatId: null }); },

  async send(chatId, text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const replyToId = get().replyTo[chatId]?.id;
    const tempId = uid('tmp');
    const temp: Message = {
      id: tempId, chatId, senderId: 'me', text: trimmed, replyToId, status: 'pending', createdAt: new Date().toISOString(),
    };
    set((s) => ({
      messages: { ...s.messages, [chatId]: [...(s.messages[chatId] ?? []), temp] },
      replyTo: { ...s.replyTo, [chatId]: null },
      chats: patchChat(s.chats, chatId, (c) => ({ ...c, lastMessage: temp })),
    }));
    try {
      const real = await services.chat.sendMessage(chatId, trimmed, replyToId);
      set((s) => ({
        messages: { ...s.messages, [chatId]: s.messages[chatId].map((m) => (m.id === tempId ? real : m)) },
        chats: patchChat(s.chats, chatId, (c) => ({ ...c, lastMessage: real })),
      }));
    } catch {
      set((s) => ({
        messages: { ...s.messages, [chatId]: s.messages[chatId].map((m) => (m.id === tempId ? { ...m, status: 'failed' } : m)) },
      }));
    }
  },

  async deleteMessage(chatId, messageId) {
    set((s) => ({
      messages: {
        ...s.messages,
        [chatId]: (s.messages[chatId] ?? []).map((m) => (m.id === messageId ? { ...m, deleted: true, text: '' } : m)),
      },
    }));
    await services.chat.deleteMessage(chatId, messageId);
  },

  setReply(chatId, m) { set((s) => ({ replyTo: { ...s.replyTo, [chatId]: m } })); },

  async ensureDirect(userId) {
    const chat = await services.chat.ensureDirectChat(userId);
    set((s) => (s.chats.some((c) => c.id === chat.id) ? s : { chats: [chat, ...s.chats] }));
    return chat.id;
  },

  async togglePin(id) {
    set((s) => ({ chats: patchChat(s.chats, id, (c) => ({ ...c, pinned: !c.pinned })) }));
    await services.chat.togglePin(id);
  },
  async toggleMute(id) {
    set((s) => ({ chats: patchChat(s.chats, id, (c) => ({ ...c, muted: !c.muted })) }));
    await services.chat.toggleMute(id);
  },

  onNew(m) {
    const { activeChatId } = get();
    const isActive = activeChatId === m.chatId;
    set((s) => ({
      messages: { ...s.messages, [m.chatId]: [...(s.messages[m.chatId] ?? []), m] },
      chats: patchChat(s.chats, m.chatId, (c) => ({ ...c, lastMessage: m, unread: isActive ? 0 : c.unread + 1 })),
    }));
    if (isActive) void services.chat.markRead(m.chatId);
  },
  onStatus({ chatId, messageId, status }) {
    set((s) => ({
      messages: { ...s.messages, [chatId]: (s.messages[chatId] ?? []).map((m) => (m.id === messageId ? { ...m, status } : m)) },
    }));
  },
  onTyping({ chatId, typing }) { set((s) => ({ typing: { ...s.typing, [chatId]: typing } })); },
}));

/** Pinned first, then newest activity first. */
export function sortChats(chats: Chat[]): Chat[] {
  return [...chats].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    const ta = a.lastMessage ? Date.parse(a.lastMessage.createdAt) : 0;
    const tb = b.lastMessage ? Date.parse(b.lastMessage.createdAt) : 0;
    return tb - ta;
  });
}
