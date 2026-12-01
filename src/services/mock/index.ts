import type {
  AdminService, AuthService, CallService, ChatService, NotificationService, PeopleService, PushService, RealtimeClient,
  SafetyService, StorageSettingsService, StoriesService, UpdatesService, UploadService,
} from '../types';
import type { Attachment, Chat, Message, Story, User } from '@/types';
import {
  ME, adminLog, announcements, broadcasts, calls, chats, flags, mediaItems, messages, notificationPrefs, notifications,
  privacy, reports, requests, sessions, stories, storage, users,
} from './db';
import { uid } from '@/lib/format';

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(v: T): T => structuredClone(v);
const chatOf = (id: string) => { const c = chats.find((x) => x.id === id); if (!c) throw new Error('Chat not found'); return c; };
const msgOf = (chatId: string, id: string) => { const x = messages[chatId]?.find((y) => y.id === id); if (!x) throw new Error('Message not found'); return x; };
const refreshLast = (c: Chat) => { c.lastMessage = [...(messages[c.id] ?? [])].reverse().find((x) => !x.hiddenForMe); };

/* ───────────── Auth (mock: no real credentials are checked or stored) ───────────── */
export function createMockAuth(): AuthService {
  let me: User = { ...ME };
  return {
    async login({ identifier, password }) {
      await wait();
      if (!identifier.trim() || password.length < 6) throw new Error('Enter your username or email and a password of at least 6 characters.');
      me = { ...me, name: identifier.includes('@') ? identifier.split('@')[0] : identifier, username: identifier.split('@')[0] };
      return clone(me);
    },
    async register(input) {
      await wait();
      if (!flags.registrations) throw new Error('Registrations are currently closed.');
      me = { ...me, name: input.name, username: input.username, email: input.email };
      return { pendingEmail: input.email };
    },
    async verifyOtp(_email, code) {
      await wait();
      if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code.');
      return clone(me);
    },
    async resendOtp() { await wait(); },
    async requestPasswordReset() { await wait(); },
    async resetPassword(_t, next) { await wait(); if (next.length < 6) throw new Error('Password needs at least 6 characters.'); },
    async changePassword(current, next) {
      await wait();
      if (current.length < 6 || next.length < 6) throw new Error('Passwords need at least 6 characters.');
    },
    async updateProfile(patch) { await wait(); me = { ...me, ...patch }; return clone(me); },
    async logout() { await wait(100); },
    async logoutAll() { await wait(); sessions.splice(0, sessions.length, ...sessions.filter((s) => s.current)); },
    async listSessions() { await wait(); return clone(sessions); },
    async revokeSession(id) {
      await wait();
      const i = sessions.findIndex((s) => s.id === id && !s.current);
      if (i >= 0) sessions.splice(i, 1);
    },
    async deleteAccount(password) { await wait(); if (password.length < 6) throw new Error('Enter your password to confirm.'); },
  };
}

/* ───────────── People ───────────── */
export function createMockPeople(): PeopleService {
  const visible = () => users.filter((u) => !u.blocked && u.status !== 'suspended');
  return {
    async search(q) {
      await wait(150);
      const s = q.trim().toLowerCase();
      return clone(visible().filter((u) => !s || u.name.toLowerCase().includes(s) || u.username.includes(s)));
    },
    async directory() { await wait(150); return clone(visible()); },
    async discover() { await wait(200); return clone(visible().filter((u) => !u.isContact)); },
    async get(id) { await wait(100); return clone(users.find((u) => u.id === id)); },
    async getMany(ids) { return clone(users.filter((u) => ids.includes(u.id))); },
    async addContact(id, on) { const u = users.find((x) => x.id === id); if (u) u.isContact = on; },
  };
}

/* ───────────── Chat ───────────── */
export function createMockChat(rt: RealtimeClient): ChatService {
  /** Simulates the server: ack, delivery, read receipt, typing and a reply. Demo only. */
  function simulateRemote(msg: Message, chat: Chat) {
    const peer = chat.type === 'direct' ? chat.memberIds.find((id) => id !== 'me') ?? 'u1' : chat.memberIds.find((id) => id !== 'me') ?? 'u3';
    const set = (status: Message['status'], ms: number) =>
      setTimeout(() => { msg.status = status; rt.emit('message:status', { chatId: chat.id, messageId: msg.id, status }); }, ms);
    set('delivered', 700);
    if (privacy.readReceipts) set('read', 1500);
    setTimeout(() => rt.emit('typing', { chatId: chat.id, userId: peer, typing: true }), 1800);
    setTimeout(() => {
      rt.emit('typing', { chatId: chat.id, userId: peer, typing: false });
      const reply: Message = {
        id: uid('m'), chatId: chat.id, senderId: peer, kind: 'text', status: 'delivered', reactions: [],
        text: 'Got it 👍 (simulated reply)', createdAt: new Date().toISOString(),
      };
      (messages[chat.id] ??= []).push(reply);
      chat.lastMessage = reply;
      rt.emit('message:new', clone(reply));
    }, 3600);
  }

  const touch = (chatId: string) => { refreshLast(chatOf(chatId)); };

  return {
    async listChats() { await wait(); return clone(chats.filter((c) => !c.memberIds.some((id) => users.find((u) => u.id === id)?.blocked && c.type === 'direct'))); },
    async listMessages(id) { await wait(150); return clone((messages[id] ?? []).filter((x) => !x.hiddenForMe)); },
    async sendMessage(chatId, input) {
      const chat = chatOf(chatId);
      if (chat.type === 'group' && chat.permissions?.whoCanSend === 'admins' && !chat.adminIds?.includes('me')) {
        throw new Error('Only admins can send messages in this group.');
      }
      const msg: Message = {
        id: uid('m'), chatId, senderId: 'me', kind: input.kind, text: input.text ?? '', replyToId: input.replyToId,
        status: 'sent', createdAt: new Date().toISOString(), reactions: [], attachment: input.attachment && { ...input.attachment, upload: undefined },
        location: input.location, contact: input.contact, poll: input.poll, forwarded: input.forwarded,
      };
      (messages[chatId] ??= []).push(msg);
      chat.lastMessage = msg;
      simulateRemote(msg, chat);
      return clone(msg);
    },
    async editMessage(chatId, id, text) { const x = msgOf(chatId, id); x.text = text; x.edited = true; touch(chatId); return clone(x); },
    async deleteForMe(chatId, ids) { ids.forEach((id) => { msgOf(chatId, id).hiddenForMe = true; }); touch(chatId); },
    async deleteForEveryone(chatId, ids) {
      ids.forEach((id) => { const x = msgOf(chatId, id); x.deleted = true; x.text = ''; x.attachment = undefined; x.poll = undefined; x.location = undefined; x.contact = undefined; x.pinned = false; });
      touch(chatId);
    },
    async react(chatId, id, emoji) {
      const x = msgOf(chatId, id);
      x.reactions = x.reactions.filter((r) => r.userId !== 'me');
      if (emoji) x.reactions.push({ userId: 'me', emoji });
    },
    async pinMessage(chatId, id, pinned) { msgOf(chatId, id).pinned = pinned; },
    async vote(chatId, id, optionId) {
      const x = msgOf(chatId, id);
      if (!x.poll || x.poll.closed) throw new Error('This poll is closed.');
      const had = x.poll.options.find((o) => o.id === optionId)?.voterIds.includes('me');
      if (!x.poll.multiple) x.poll.options.forEach((o) => { o.voterIds = o.voterIds.filter((v) => v !== 'me'); });
      const opt = x.poll.options.find((o) => o.id === optionId);
      if (opt) opt.voterIds = had ? opt.voterIds.filter((v) => v !== 'me') : [...new Set([...opt.voterIds, 'me'])];
      return clone(x);
    },
    async forward(ids, fromChatId, toChatIds) {
      for (const to of toChatIds) {
        const chat = chatOf(to);
        for (const id of ids) {
          const src = msgOf(fromChatId, id);
          const copy: Message = { ...clone(src), id: uid('m'), chatId: to, senderId: 'me', forwarded: true, status: 'sent', pinned: false, reactions: [], replyToId: undefined, createdAt: new Date().toISOString() };
          (messages[to] ??= []).push(copy);
          chat.lastMessage = copy;
        }
      }
    },
    async markRead(chatId) { const c = chats.find((x) => x.id === chatId); if (c) c.unread = 0; },
    async ensureDirectChat(userId) {
      let c = chats.find((x) => x.type === 'direct' && x.memberIds.includes(userId));
      if (!c) {
        const u = users.find((x) => x.id === userId);
        if (!u) throw new Error('User not found');
        if (u.accountType === 'private' && !u.isContact) throw new Error('This account is private. Send a message request instead.');
        c = { id: uid('c'), type: 'direct', title: u.name, memberIds: ['me', userId], unread: 0, pinned: false, muted: false };
        chats.unshift(c);
        messages[c.id] = [];
      }
      return clone(c);
    },
    async togglePin(id) { const c = chatOf(id); c.pinned = !c.pinned; },
    async toggleMute(id) { const c = chatOf(id); c.muted = !c.muted; },
    async toggleArchive(id) { const c = chatOf(id); c.archived = !c.archived; },
    async searchMessages(q, chatId) {
      await wait(150);
      const s = q.trim().toLowerCase();
      if (!s) return [];
      const pool = chatId ? messages[chatId] ?? [] : Object.values(messages).flat();
      return clone(pool.filter((x) => !x.deleted && !x.hiddenForMe && (x.text.toLowerCase().includes(s) || x.attachment?.name.toLowerCase().includes(s))));
    },
    async createGroup({ title, memberIds, description }) {
      await wait();
      if (!title.trim()) throw new Error('Give the group a name.');
      if (memberIds.length < 1) throw new Error('Add at least one member.');
      const c: Chat = {
        id: uid('c'), type: 'group', title: title.trim(), description, memberIds: ['me', ...memberIds], adminIds: ['me'], ownerId: 'me',
        permissions: { whoCanSend: 'everyone', whoCanEditInfo: 'admins', whoCanAddMembers: 'admins' }, unread: 0, pinned: false, muted: false,
      };
      chats.unshift(c); messages[c.id] = [];
      return clone(c);
    },
    async updateGroup(id, patch) {
      const c = chatOf(id);
      if (c.permissions?.whoCanEditInfo === 'admins' && !c.adminIds?.includes('me')) throw new Error('Only admins can edit group info.');
      Object.assign(c, patch); return clone(c);
    },
    async addMembers(id, userIds) {
      const c = chatOf(id);
      if (c.permissions?.whoCanAddMembers === 'admins' && !c.adminIds?.includes('me')) throw new Error('Only admins can add members.');
      c.memberIds = [...new Set([...c.memberIds, ...userIds])]; return clone(c);
    },
    async removeMember(id, userId) {
      const c = chatOf(id);
      if (!c.adminIds?.includes('me')) throw new Error('Only admins can remove members.');
      if (userId === c.ownerId) throw new Error('The group owner cannot be removed.');
      c.memberIds = c.memberIds.filter((x) => x !== userId); c.adminIds = (c.adminIds ?? []).filter((x) => x !== userId); return clone(c);
    },
    async setAdmin(id, userId, admin) {
      const c = chatOf(id);
      if (!c.adminIds?.includes('me')) throw new Error('Only admins can change admins.');
      const s = new Set(c.adminIds ?? []); if (admin) s.add(userId); else s.delete(userId);
      if (userId === c.ownerId) s.add(userId);
      c.adminIds = [...s]; return clone(c);
    },
    async leaveGroup(id) {
      const i = chats.findIndex((c) => c.id === id);
      if (i >= 0) chats.splice(i, 1);
    },
  };
}

/* ───────────── Safety & privacy ───────────── */
const sent: string[] = [];
export function createMockSafety(rt: RealtimeClient): SafetyService {
  void rt;
  return {
    async block(id) { const u = users.find((x) => x.id === id); if (u) u.blocked = true; },
    async unblock(id) { const u = users.find((x) => x.id === id); if (u) u.blocked = false; },
    async listBlocked() { await wait(150); return clone(users.filter((u) => u.blocked)); },
    async report(userId, reason, details, messageId) {
      await wait();
      reports.unshift({ id: uid('rp'), reporterId: 'me', targetUserId: userId, reason, details, messageId, createdAt: new Date().toISOString(), status: 'open' });
    },
    async listRequests() { await wait(150); return clone(requests.filter((r) => r.status === 'pending' && !users.find((u) => u.id === r.fromUserId)?.blocked)); },
    async respondRequest(id, accept) {
      const r = requests.find((x) => x.id === id);
      if (!r) return;
      r.status = accept ? 'accepted' : 'rejected';
      if (accept) {
        const u = users.find((x) => x.id === r.fromUserId)!;
        if (!chats.some((c) => c.type === 'direct' && c.memberIds.includes(u.id))) {
          const c: Chat = { id: uid('c'), type: 'direct', title: u.name, memberIds: ['me', u.id], unread: 1, pinned: false, muted: false };
          const first: Message = { id: uid('m'), chatId: c.id, senderId: u.id, kind: 'text', text: r.previewText, createdAt: r.createdAt, status: 'delivered', reactions: [] };
          messages[c.id] = [first]; c.lastMessage = first; chats.unshift(c);
        }
      }
    },
    async sendRequest(userId, text) {
      await wait();
      if (!text.trim()) throw new Error('Write a short first message.');
      if (!sent.includes(userId)) sent.push(userId);
    },
    async listSent() { return [...sent]; },
    async getPrivacy() { return clone(privacy); },
    async setPrivacy(patch) { Object.assign(privacy, patch); return clone(privacy); },
  };
}

/* ───────────── Notifications & push ───────────── */
export function createMockNotifications(): NotificationService {
  return {
    async list() { await wait(150); return clone(notifications); },
    async markAllRead() { notifications.forEach((n) => (n.read = true)); },
    async markRead(id) { const n = notifications.find((x) => x.id === id); if (n) n.read = true; },
    async remove(id) { const i = notifications.findIndex((x) => x.id === id); if (i >= 0) notifications.splice(i, 1); },
    async clearAll() { notifications.length = 0; },
    async getPrefs() { return clone(notificationPrefs); },
    async setPrefs(patch) { Object.assign(notificationPrefs, patch); return clone(notificationPrefs); },
  };
}

export function createMockPush(): PushService {
  const supported = () => typeof Notification !== 'undefined' && 'serviceWorker' in navigator;
  return {
    supported,
    permission: () => (supported() ? Notification.permission : 'unsupported'),
    async requestPermission() { return supported() ? Notification.requestPermission() : 'unsupported'; },
    async subscribe() { throw new Error('backend-required'); },
    async unsubscribe() {},
  };
}

/* ───────────── Calls ───────────── */
export function createMockCalls(): CallService {
  return {
    async history() { await wait(150); return clone(calls); },
    async record(entry) { const rec = { ...entry, id: uid('k') }; calls.unshift(rec); return clone(rec); },
    async place() { return { callId: uid('call'), simulated: true }; },
    async hangUp() {},
    async clearHistory() { calls.length = 0; },
  };
}

/* ───────────── Uploads (simulated progress; file stays local as an object URL) ───────────── */
export function createMockUploads(): UploadService {
  return {
    upload(file, name, onProgress, opts) {
      const id = uid('up');
      let cancelled = false;
      let timer: ReturnType<typeof setInterval> | undefined;
      const done = new Promise<Attachment>((resolve, reject) => {
        let p = 0;
        timer = setInterval(() => {
          if (cancelled) { clearInterval(timer); reject(new Error('cancelled')); return; }
          p = Math.min(100, p + 8 + Math.random() * 14);
          onProgress(Math.round(p));
          if (p >= 100) {
            clearInterval(timer);
            resolve({ id: uid('a'), name, mime: file.type || 'application/octet-stream', size: file.size, url: URL.createObjectURL(file), durationSec: opts?.durationSec });
          }
        }, 160);
      });
      return { id, cancel() { cancelled = true; }, done };
    },
  };
}

/* ───────────── Stories ───────────── */
export function createMockStories(): StoriesService {
  return {
    async list() { await wait(150); return clone(stories.filter((s) => Date.parse(s.expiresAt) > Date.now() && !users.find((u) => u.id === s.userId)?.blocked)); },
    async create(input) {
      await wait();
      const s: Story = { id: uid('st'), userId: 'me', ...input, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 86_400_000).toISOString(), viewerIds: [], reactions: [] };
      stories.unshift(s);
      return clone(s);
    },
    async markViewed(id) { const s = stories.find((x) => x.id === id); if (s && !s.viewerIds.includes('me')) s.viewerIds.push('me'); },
    async react(id, emoji) { const s = stories.find((x) => x.id === id); if (s) { s.reactions = s.reactions.filter((r) => r.userId !== 'me'); s.reactions.push({ userId: 'me', emoji }); } },
    async reply() { await wait(200); },
    async remove(id) { const i = stories.findIndex((s) => s.id === id); if (i >= 0) stories.splice(i, 1); },
  };
}

export function createMockUpdates(): UpdatesService { return { async list() { await wait(150); return clone(broadcasts); } }; }

export function createMockStorageSettings(): StorageSettingsService {
  return { async get() { return clone(storage); }, async set(p) { Object.assign(storage, p); return clone(storage); } };
}

/* ───────────── Admin (NO real authorization in Phase 1) ───────────── */
export function createMockAdmin(): AdminService {
  const log = (action: string, target: string) => adminLog.unshift({ id: uid('l'), admin: 'admin (mock)', action, target, createdAt: new Date().toISOString() });
  return {
    async stats() {
      await wait(200);
      return {
        totalUsers: users.length + 1280, activeToday: 412, messagesToday: 9_840, callsToday: 233, openReports: reports.filter((r) => r.status === 'open').length,
        series: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({ label, users: 300 + i * 18 + (i % 2) * 24, messages: 7000 + i * 420 + (i % 3) * 300 })),
      };
    },
    async users(q) { await wait(150); const s = (q ?? '').toLowerCase(); return clone(users.filter((u) => !s || u.name.toLowerCase().includes(s) || u.username.includes(s))); },
    async setUserStatus(id, status) { const u = users.find((x) => x.id === id); if (u) { u.status = status; log(`Set user ${status}`, `@${u.username}`); } },
    async reports() { await wait(150); return clone(reports); },
    async resolveReport(id, status) { const r = reports.find((x) => x.id === id); if (r) { r.status = status; log(status === 'actioned' ? 'Actioned report' : 'Dismissed report', id); } },
    async media() { await wait(150); return clone(mediaItems); },
    async removeMedia(id) { const i = mediaItems.findIndex((x) => x.id === id); if (i >= 0) { mediaItems.splice(i, 1); log('Removed media', id); } },
    async flags() { return clone(flags); },
    async setFlags(p) { Object.assign(flags, p); log('Changed feature flags', Object.keys(p).join(', ')); return clone(flags); },
    async broadcast(title, body) {
      const a = { id: uid('a'), title, body, createdAt: new Date().toISOString() };
      broadcasts.unshift(a); log('Sent announcement', title); return clone(a);
    },
    async broadcasts() { return clone(broadcasts); },
    async log() { await wait(100); return clone(adminLog); },
  };
}
export { announcements };
