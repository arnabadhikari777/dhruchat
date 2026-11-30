import type { AppNotification, CallRecord, Chat, DeviceSession, Message, User, Announcement } from '@/types';
import { minutesAgo } from '@/lib/format';

export const ME: User = {
  id: 'me', name: 'You', username: 'you', bio: 'Using Dhru', online: true,
};

export const users: User[] = [
  { id: 'u1', name: 'Ayesha Rahman', username: 'ayesha', bio: 'Design, coffee, long walks.', online: true },
  { id: 'u2', name: 'Imran Hossain', username: 'imran', bio: 'Shipping things.', online: false, lastSeen: minutesAgo(42) },
  { id: 'u3', name: 'Tania Akter', username: 'tania', online: true },
  { id: 'u4', name: 'Rafi Chowdhury', username: 'rafi', bio: 'Photographer', online: false, lastSeen: minutesAgo(300) },
  { id: 'u5', name: 'Nusrat Jahan', username: 'nusrat', online: false, lastSeen: minutesAgo(1500) },
];

let n = 0;
const m = (chatId: string, senderId: string, text: string, ago: number, status: Message['status'] = 'read'): Message => ({
  id: `m${++n}`, chatId, senderId, text, createdAt: minutesAgo(ago), status,
});

export const messages: Record<string, Message[]> = {
  c1: [
    m('c1', 'u1', 'Did you see the new layout?', 190),
    m('c1', 'me', 'Yes, the spacing looks much cleaner now.', 185),
    m('c1', 'u1', 'Great. I will send the final files tonight.', 12, 'delivered'),
  ],
  c2: [
    m('c2', 'me', 'Can we move the call to 5?', 400, 'read'),
    m('c2', 'u2', 'Works for me.', 380),
  ],
  c3: [
    m('c3', 'u3', 'Group trip plan is ready 🎉', 1700),
    m('c3', 'u4', 'Finally! Sending my part.', 1690),
    m('c3', 'u3', 'Please vote on dates.', 25),
  ],
};

export const chats: Chat[] = [
  { id: 'c1', type: 'direct', title: 'Ayesha Rahman', memberIds: ['me', 'u1'], unread: 1, pinned: true, muted: false },
  { id: 'c2', type: 'direct', title: 'Imran Hossain', memberIds: ['me', 'u2'], unread: 0, pinned: false, muted: false },
  { id: 'c3', type: 'group', title: 'Weekend Trip', memberIds: ['me', 'u3', 'u4', 'u5'], unread: 2, pinned: false, muted: true },
];
chats.forEach((c) => { c.lastMessage = messages[c.id][messages[c.id].length - 1]; });

export const notifications: AppNotification[] = [
  { id: 'n1', type: 'message', title: 'Ayesha Rahman', body: 'Great. I will send the final files tonight.', createdAt: minutesAgo(12), read: false, link: '/chats/c1' },
  { id: 'n2', type: 'call', title: 'Missed voice call', body: 'Tania Akter called you', createdAt: minutesAgo(90), read: false, link: '/calls' },
  { id: 'n3', type: 'system', title: 'Welcome to Dhru', body: 'Your account is ready.', createdAt: minutesAgo(2000), read: false },
];

export const calls: CallRecord[] = [
  { id: 'k1', peerId: 'u3', type: 'voice', direction: 'incoming', outcome: 'missed', startedAt: minutesAgo(90), durationSec: 0 },
  { id: 'k2', peerId: 'u1', type: 'video', direction: 'outgoing', outcome: 'completed', startedAt: minutesAgo(1500), durationSec: 754 },
  { id: 'k3', peerId: 'u2', type: 'voice', direction: 'incoming', outcome: 'completed', startedAt: minutesAgo(3000), durationSec: 128 },
];

export const sessions: DeviceSession[] = [
  { id: 's1', label: 'This browser', lastActive: minutesAgo(0), current: true },
  { id: 's2', label: 'Android phone', lastActive: minutesAgo(600), current: false },
];

export const announcements: Announcement[] = [
  { id: 'a1', title: 'Dhru is in early preview', body: 'You are looking at the first interface build. Messages and calls are simulated until the server is connected.', createdAt: minutesAgo(60) },
];
