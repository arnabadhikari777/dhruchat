import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Attachment, Chat, Message } from '@/types';
import type { SendInput } from '@/services/types';
import { services } from '@/services';
import { usePeople } from './people';
import { uid } from '@/lib/format';

/** Drafts survive refresh. They are plain text the user typed — never credentials. */
export const useDrafts = create<{ drafts: Record<string, string>; set(chatId: string, text: string): void }>()(
  persist(
    (set) => ({
      drafts: {},
      set: (chatId, text) => set((s) => {
        const drafts = { ...s.drafts };
        if (text) drafts[chatId] = text; else delete drafts[chatId];
        return { drafts };
      }),
    }),
    { name: 'dhru-drafts' },
  ),
);

interface ChatState {
  chats: Chat[];
  loaded: boolean;
  loadError: string | null;
  messages: Record<string, Message[]>;
  typing: Record<string, boolean>;
  replyTo: Record<string, Message | null>;
  editing: Record<string, Message | null>;
  activeChatId: string | null;
  /** Upload cancel handles by temp message id (not persisted). */
  loadChats(): Promise<void>;
  openChat(id: string): Promise<void>;
  closeChat(): void;
  send(chatId: string, input: SendInput | string): Promise<void>;
  sendFile(chatId: string, file: File | Blob, name: string, opts?: { voiceSec?: number }): Promise<void>;
  retry(chatId: string, messageId: string): Promise<void>;
  cancelUpload(chatId: string, messageId: string): void;
  editMessage(chatId: string, messageId: string, text: string): Promise<void>;
  deleteForMe(chatId: string, ids: string[]): Promise<void>;
  deleteForEveryone(chatId: string, ids: string[]): Promise<void>;
  react(chatId: string, messageId: string, emoji: string): Promise<void>;
  pinMessage(chatId: string, messageId: string): Promise<void>;
  vote(chatId: string, messageId: string, optionId: string): Promise<void>;
  forward(ids: string[], fromChatId: string, toChatIds: string[]): Promise<void>;
  setReply(chatId: string, m: Message | null): void;
  setEditing(chatId: string, m: Message | null): void;
  ensureDirect(userId: string): Promise<string>;
  togglePin(chatId: string): Promise<void>;
  toggleMute(chatId: string): Promise<void>;
  toggleArchive(chatId: string): Promise<void>;
  createGroup(input: { title: string; memberIds: string[]; description?: string }): Promise<string>;
  patchChat(chat: Chat): void;
  removeChat(chatId: string): void;
  // realtime handlers
  onNew(m: Message): void;
  onUpdate(m: Message): void;
  onStatus(p: { chatId: string; messageId: string; status: Message['status'] }): void;
  onTyping(p: { chatId: string; typing: boolean }): void;
}

const patchChats = (chats: Chat[], id: string, f: (c: Chat) => Chat) => chats.map((c) => (c.id === id ? f(c) : c));
const mapMsg = (list: Message[] | undefined, id: string, f: (m: Message) => Message) => (list ?? []).map((m) => (m.id === id ? f(m) : m));
const lastVisible = (list: Message[]) => [...list].reverse().find((m) => !m.hiddenForMe);
const cancelers = new Map<string, () => void>();

export const useChat = create<ChatState>((set, get) => {
  const setMsgs = (chatId: string, f: (l: Message[]) => Message[]) =>
    set((s) => {
      const list = f(s.messages[chatId] ?? []);
      return { messages: { ...s.messages, [chatId]: list }, chats: patchChats(s.chats, chatId, (c) => ({ ...c, lastMessage: lastVisible(list) ?? c.lastMessage })) };
    });

  async function deliver(chatId: string, tempId: string, input: SendInput) {
    try {
      const real = await services.chat.sendMessage(chatId, input);
      setMsgs(chatId, (l) => l.map((m) => (m.id === tempId ? real : m)));
    } catch (e) {
      setMsgs(chatId, (l) => mapMsg(l, tempId, (m) => ({ ...m, status: 'failed' })));
      throw e;
    }
  }

  const tempFrom = (chatId: string, input: SendInput, id: string): Message => ({
    id, chatId, senderId: 'me', kind: input.kind, text: input.text ?? '', replyToId: input.replyToId, status: 'pending',
    createdAt: new Date().toISOString(), reactions: [], attachment: input.attachment, location: input.location, contact: input.contact,
    poll: input.poll, forwarded: input.forwarded,
  });

  return {
    chats: [], loaded: false, loadError: null, messages: {}, typing: {}, replyTo: {}, editing: {}, activeChatId: null,

    async loadChats() {
      try {
        const chats = await services.chat.listChats();
        await usePeople.getState().ensure(chats.flatMap((c) => c.memberIds));
        set({ chats, loaded: true, loadError: null });
      } catch (e) {
        set({ loaded: true, loadError: e instanceof Error ? e.message : 'Could not load chats' });
      }
    },

    async openChat(id) {
      set({ activeChatId: id });
      const list = await services.chat.listMessages(id);
      await usePeople.getState().ensure(list.map((m) => m.senderId));
      set((s) => ({ messages: { ...s.messages, [id]: list }, chats: patchChats(s.chats, id, (c) => ({ ...c, unread: 0 })) }));
      void services.chat.markRead(id);
    },
    closeChat() { set({ activeChatId: null }); },

    async send(chatId, raw) {
      const input: SendInput = typeof raw === 'string' ? { kind: 'text', text: raw.trim() } : raw;
      if (input.kind === 'text' && !input.text) return;
      const replyToId = input.replyToId ?? get().replyTo[chatId]?.id;
      const full = { ...input, replyToId };
      const tempId = uid('tmp');
      setMsgs(chatId, (l) => [...l, tempFrom(chatId, full, tempId)]);
      set((s) => ({ replyTo: { ...s.replyTo, [chatId]: null } }));
      useDrafts.getState().set(chatId, '');
      try { await deliver(chatId, tempId, full); } catch { /* message shows as failed with a Retry action */ }
    },

    async sendFile(chatId, file, name, opts) {
      const tempId = uid('tmp');
      const kind: Message['kind'] = opts?.voiceSec != null ? 'voice' : file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'document';
      const local: Attachment = {
        id: uid('a'), name, mime: file.type || 'application/octet-stream', size: file.size, url: URL.createObjectURL(file),
        durationSec: opts?.voiceSec, upload: { state: 'uploading', progress: 0 },
      };
      const replyToId = get().replyTo[chatId]?.id;
      setMsgs(chatId, (l) => [...l, tempFrom(chatId, { kind, attachment: local, replyToId }, tempId)]);
      set((s) => ({ replyTo: { ...s.replyTo, [chatId]: null } }));
      const handle = services.uploads.upload(file, name, (p) =>
        setMsgs(chatId, (l) => mapMsg(l, tempId, (m) => ({ ...m, attachment: m.attachment && { ...m.attachment, upload: { state: 'uploading', progress: p } } }))),
      { durationSec: opts?.voiceSec });
      cancelers.set(tempId, handle.cancel);
      try {
        const att = await handle.done;
        cancelers.delete(tempId);
        await deliver(chatId, tempId, { kind, attachment: att, replyToId });
      } catch {
        cancelers.delete(tempId);
        setMsgs(chatId, (l) => mapMsg(l, tempId, (m) => ({ ...m, status: 'failed', attachment: m.attachment && { ...m.attachment, upload: { state: 'failed', progress: 0 } } })));
      }
    },

    cancelUpload(chatId, id) {
      cancelers.get(id)?.();
      setMsgs(chatId, (l) => l.filter((m) => m.id !== id));
    },

    async retry(chatId, id) {
      const m = get().messages[chatId]?.find((x) => x.id === id);
      if (!m) return;
      setMsgs(chatId, (l) => mapMsg(l, id, (x) => ({ ...x, status: 'pending' })));
      try {
        await deliver(chatId, id, { kind: m.kind, text: m.text, replyToId: m.replyToId, attachment: m.attachment && { ...m.attachment, upload: undefined }, location: m.location, contact: m.contact, poll: m.poll });
      } catch { /* stays failed */ }
    },

    async editMessage(chatId, id, text) {
      const t = text.trim();
      if (!t) return;
      setMsgs(chatId, (l) => mapMsg(l, id, (m) => ({ ...m, text: t, edited: true })));
      set((s) => ({ editing: { ...s.editing, [chatId]: null } }));
      await services.chat.editMessage(chatId, id, t);
    },

    async deleteForMe(chatId, ids) {
      setMsgs(chatId, (l) => l.map((m) => (ids.includes(m.id) ? { ...m, hiddenForMe: true } : m)));
      await services.chat.deleteForMe(chatId, ids);
    },
    async deleteForEveryone(chatId, ids) {
      setMsgs(chatId, (l) => l.map((m) => (ids.includes(m.id) ? { ...m, deleted: true, text: '', attachment: undefined, poll: undefined, location: undefined, contact: undefined, pinned: false } : m)));
      await services.chat.deleteForEveryone(chatId, ids);
    },

    async react(chatId, id, emoji) {
      const cur = get().messages[chatId]?.find((m) => m.id === id)?.reactions.find((r) => r.userId === 'me')?.emoji;
      const next = cur === emoji ? null : emoji;
      setMsgs(chatId, (l) => mapMsg(l, id, (m) => ({ ...m, reactions: [...m.reactions.filter((r) => r.userId !== 'me'), ...(next ? [{ userId: 'me', emoji: next }] : [])] })));
      await services.chat.react(chatId, id, next);
    },

    async pinMessage(chatId, id) {
      const pinned = !get().messages[chatId]?.find((m) => m.id === id)?.pinned;
      setMsgs(chatId, (l) => mapMsg(l, id, (m) => ({ ...m, pinned })));
      await services.chat.pinMessage(chatId, id, pinned);
    },

    async vote(chatId, id, optionId) {
      const updated = await services.chat.vote(chatId, id, optionId);
      setMsgs(chatId, (l) => mapMsg(l, id, () => updated));
    },

    async forward(ids, fromChatId, toChatIds) {
      await services.chat.forward(ids, fromChatId, toChatIds);
      // Refresh previews/unread of target chats (mock service is the source of truth).
      const chats = await services.chat.listChats();
      set({ chats });
      for (const to of toChatIds) {
        if (get().messages[to]) set((s) => ({ messages: { ...s.messages, [to]: s.messages[to] } }));
        const list = await services.chat.listMessages(to);
        set((s) => ({ messages: { ...s.messages, [to]: list } }));
      }
    },

    setReply(chatId, m) { set((s) => ({ replyTo: { ...s.replyTo, [chatId]: m }, editing: { ...s.editing, [chatId]: null } })); },
    setEditing(chatId, m) { set((s) => ({ editing: { ...s.editing, [chatId]: m }, replyTo: { ...s.replyTo, [chatId]: null } })); },

    async ensureDirect(userId) {
      const chat = await services.chat.ensureDirectChat(userId);
      await usePeople.getState().ensure(chat.memberIds);
      set((s) => (s.chats.some((c) => c.id === chat.id) ? s : { chats: [chat, ...s.chats] }));
      return chat.id;
    },

    async togglePin(id) { set((s) => ({ chats: patchChats(s.chats, id, (c) => ({ ...c, pinned: !c.pinned })) })); await services.chat.togglePin(id); },
    async toggleMute(id) { set((s) => ({ chats: patchChats(s.chats, id, (c) => ({ ...c, muted: !c.muted })) })); await services.chat.toggleMute(id); },
    async toggleArchive(id) { set((s) => ({ chats: patchChats(s.chats, id, (c) => ({ ...c, archived: !c.archived })) })); await services.chat.toggleArchive(id); },

    async createGroup(input) {
      const chat = await services.chat.createGroup(input);
      await usePeople.getState().ensure(chat.memberIds);
      set((s) => ({ chats: [chat, ...s.chats], messages: { ...s.messages, [chat.id]: [] } }));
      return chat.id;
    },
    patchChat(chat) { set((s) => ({ chats: s.chats.map((c) => (c.id === chat.id ? { ...c, ...chat, lastMessage: c.lastMessage, unread: c.unread } : c)) })); },
    removeChat(id) { set((s) => ({ chats: s.chats.filter((c) => c.id !== id) })); },

    onNew(m) {
      const { activeChatId } = get();
      const isActive = activeChatId === m.chatId;
      set((s) => ({
        messages: { ...s.messages, [m.chatId]: [...(s.messages[m.chatId] ?? []), m] },
        chats: patchChats(s.chats, m.chatId, (c) => ({ ...c, lastMessage: m, unread: isActive ? 0 : c.unread + 1 })),
      }));
      if (isActive) void services.chat.markRead(m.chatId);
    },
    onUpdate(m) { setMsgs(m.chatId, (l) => mapMsg(l, m.id, () => m)); },
    onStatus({ chatId, messageId, status }) { setMsgs(chatId, (l) => mapMsg(l, messageId, (m) => ({ ...m, status }))); },
    onTyping({ chatId, typing }) { set((s) => ({ typing: { ...s.typing, [chatId]: typing } })); },
  };
});

/** Pinned first, then newest activity first. */
export function sortChats(chats: Chat[]): Chat[] {
  return [...chats].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    const ta = a.lastMessage ? Date.parse(a.lastMessage.createdAt) : 0;
    const tb = b.lastMessage ? Date.parse(b.lastMessage.createdAt) : 0;
    return tb - ta;
  });
}

/** Text shown for a message in chat lists, replies and notifications. */
export function previewOf(m: Message): string {
  if (m.deleted) return 'This message was deleted';
  switch (m.kind) {
    case 'image': return '📷 Photo';
    case 'video': return '🎥 Video';
    case 'document': return `📄 ${m.attachment?.name ?? 'Document'}`;
    case 'voice': return '🎤 Voice message';
    case 'location': return '📍 Location';
    case 'contact': return `👤 ${m.contact?.name ?? 'Contact'}`;
    case 'poll': return `📊 ${m.poll?.question ?? 'Poll'}`;
    default: return m.text;
  }
}
