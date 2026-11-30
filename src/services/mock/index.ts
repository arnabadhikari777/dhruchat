import type {
  AuthService, CallService, ChatService, NotificationService, PeopleService, RealtimeClient, UpdatesService,
} from '../types';
import type { Chat, Message, User } from '@/types';
import { ME, announcements, calls, chats, messages, notifications, sessions, users } from './db';
import { uid } from '@/lib/format';

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(v: T): T => structuredClone(v);

export function createMockAuth(): AuthService {
  let me: User = { ...ME };
  return {
    async login({ identifier, password }) {
      await wait();
      if (!identifier.trim() || password.length < 6) throw new Error('Enter your username or email and a password of at least 6 characters.');
      me = { ...me, name: identifier.includes('@') ? identifier.split('@')[0] : identifier, username: identifier };
      return clone(me);
    },
    async register(input) {
      await wait();
      me = { ...me, name: input.name, username: input.username };
      return { pendingEmail: input.email };
    },
    async verifyOtp(_email, code) {
      await wait();
      if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code.');
      return clone(me);
    },
    async requestPasswordReset() { await wait(); },
    async changePassword(current, next) {
      await wait();
      if (current.length < 6 || next.length < 6) throw new Error('Passwords need at least 6 characters.');
    },
    async updateProfile(patch) { await wait(); me = { ...me, ...patch }; return clone(me); },
    async logout() { await wait(100); },
    async listSessions() { await wait(); return clone(sessions); },
    async revokeSession(id) {
      await wait();
      const i = sessions.findIndex((s) => s.id === id && !s.current);
      if (i >= 0) sessions.splice(i, 1);
    },
  };
}

export function createMockPeople(): PeopleService {
  return {
    async search(q) {
      await wait(150);
      const s = q.trim().toLowerCase();
      return clone(users.filter((u) => !s || u.name.toLowerCase().includes(s) || u.username.includes(s)));
    },
    async get(id) { await wait(100); return clone(users.find((u) => u.id === id)); },
    async getMany(ids) { return clone(users.filter((u) => ids.includes(u.id))); },
  };
}

export function createMockChat(rt: RealtimeClient): ChatService {
  /** Simulates the server: ack, delivery, read receipt, typing and a reply. */
  function simulateRemote(msg: Message, chat: Chat) {
    const peer = chat.memberIds.find((id) => id !== 'me') ?? 'u1';
    const set = (status: Message['status'], ms: number) =>
      setTimeout(() => {
        msg.status = status;
        rt.emit('message:status', { chatId: chat.id, messageId: msg.id, status });
      }, ms);
    set('delivered', 700);
    set('read', 1500);
    setTimeout(() => rt.emit('typing', { chatId: chat.id, userId: peer, typing: true }), 1800);
    setTimeout(() => {
      rt.emit('typing', { chatId: chat.id, userId: peer, typing: false });
      const reply: Message = {
        id: uid('m'), chatId: chat.id, senderId: peer, status: 'delivered',
        text: 'Got it 👍 (simulated reply)', createdAt: new Date().toISOString(),
      };
      messages[chat.id].push(reply);
      chat.lastMessage = reply;
      rt.emit('message:new', clone(reply));
    }, 3600);
  }

  return {
    async listChats() { await wait(); return clone(chats); },
    async listMessages(id) { await wait(150); return clone(messages[id] ?? []); },
    async sendMessage(chatId, text, replyToId) {
      const chat = chats.find((c) => c.id === chatId)!;
      const msg: Message = {
        id: uid('m'), chatId, senderId: 'me', text, replyToId, status: 'sent', createdAt: new Date().toISOString(),
      };
      (messages[chatId] ??= []).push(msg);
      chat.lastMessage = msg;
      simulateRemote(msg, chat);
      return clone(msg);
    },
    async deleteMessage(chatId, messageId) {
      const msg = messages[chatId]?.find((x) => x.id === messageId);
      if (msg) { msg.deleted = true; msg.text = ''; }
    },
    async markRead(chatId) {
      const c = chats.find((x) => x.id === chatId);
      if (c) c.unread = 0;
    },
    async ensureDirectChat(userId) {
      let c = chats.find((x) => x.type === 'direct' && x.memberIds.includes(userId));
      if (!c) {
        const u = users.find((x) => x.id === userId)!;
        c = { id: uid('c'), type: 'direct', title: u.name, memberIds: ['me', userId], unread: 0, pinned: false, muted: false };
        chats.unshift(c);
        messages[c.id] = [];
      }
      return clone(c);
    },
    async togglePin(id) { const c = chats.find((x) => x.id === id); if (c) c.pinned = !c.pinned; },
    async toggleMute(id) { const c = chats.find((x) => x.id === id); if (c) c.muted = !c.muted; },
  };
}

export function createMockNotifications(): NotificationService {
  return {
    async list() { await wait(150); return clone(notifications); },
    async markAllRead() { notifications.forEach((n) => (n.read = true)); },
    async clearAll() { notifications.length = 0; },
  };
}

export function createMockCalls(): CallService {
  return {
    async history() { await wait(150); return clone(calls); },
    async record(entry) {
      const rec = { ...entry, id: uid('k') };
      calls.unshift(rec);
      return clone(rec);
    },
    async place() { return { callId: uid('call') }; },
    async hangUp() {},
  };
}

export function createMockUpdates(): UpdatesService {
  return { async list() { await wait(150); return clone(announcements); } };
}
