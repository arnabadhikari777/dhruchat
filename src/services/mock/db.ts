import type {
  AdminLogEntry, Announcement, AppNotification, CallRecord, Chat, DeviceSession, FeatureFlags, MediaItem, Message,
  MessageRequest, NotificationPrefs, PrivacySettings, Report, StorageSettings, Story, User,
} from '@/types';
import { daysAgo, hoursFromNow, minutesAgo } from '@/lib/format';
import { STORY_BACKGROUNDS, artUri } from '@/lib/art';

/**
 * In-memory mock "database". Resets on page refresh by design (Phase 1).
 * Every value here is demo data — nothing is a real account.
 */
export const ME: User = {
  id: 'me', name: 'You', username: 'you', email: 'you@example.com', bio: 'Using Dhru', online: true,
  accountType: 'public', status: 'active', joinedAt: daysAgo(120), coverUrl: artUri('me-cover', '', 900, 300),
};

export const users: User[] = [
  { id: 'u1', name: 'Ayesha Rahman', username: 'ayesha', bio: 'Design, coffee, long walks.', online: true, accountType: 'public', isContact: true, status: 'active', joinedAt: daysAgo(300), coverUrl: artUri('u1', '', 900, 300) },
  { id: 'u2', name: 'Imran Hossain', username: 'imran', bio: 'Shipping things.', online: false, lastSeen: minutesAgo(42), accountType: 'public', isContact: true, status: 'active', joinedAt: daysAgo(250) },
  { id: 'u3', name: 'Tania Akter', username: 'tania', bio: 'Always planning a trip.', online: true, accountType: 'public', isContact: true, status: 'active', joinedAt: daysAgo(210) },
  { id: 'u4', name: 'Rafi Chowdhury', username: 'rafi', bio: 'Photographer', online: false, lastSeen: minutesAgo(300), accountType: 'public', isContact: true, status: 'active', joinedAt: daysAgo(190) },
  { id: 'u5', name: 'Nusrat Jahan', username: 'nusrat', online: false, lastSeen: minutesAgo(1500), accountType: 'public', isContact: true, status: 'active', joinedAt: daysAgo(150) },
  { id: 'u6', name: 'Sabbir Ahmed', username: 'sabbir', bio: 'Private account — request to message.', online: false, lastSeen: minutesAgo(90), accountType: 'private', status: 'active', joinedAt: daysAgo(80) },
  { id: 'u7', name: 'Mehnaz Karim', username: 'mehnaz', bio: 'Books and tea.', online: true, accountType: 'public', status: 'active', joinedAt: daysAgo(60) },
  { id: 'u8', name: 'Farhan Sheikh', username: 'farhan', online: false, lastSeen: minutesAgo(5000), accountType: 'private', status: 'active', joinedAt: daysAgo(40) },
  { id: 'u9', name: 'Lamia Islam', username: 'lamia', bio: 'Public figure account.', online: true, accountType: 'public', status: 'active', joinedAt: daysAgo(30) },
  { id: 'u10', name: 'Zubair Alam', username: 'zubair', online: false, lastSeen: minutesAgo(9000), accountType: 'public', blocked: true, status: 'active', joinedAt: daysAgo(20) },
  { id: 'u11', name: 'Spam Bot 77', username: 'bot77', bio: 'Buy followers now', online: false, accountType: 'public', status: 'restricted', joinedAt: daysAgo(3) },
];

let n = 0;
const base = { reactions: [] as Message['reactions'] };
const m = (chatId: string, senderId: string, text: string, ago: number, status: Message['status'] = 'read', extra: Partial<Message> = {}): Message => ({
  id: `m${++n}`, chatId, senderId, kind: 'text', text, createdAt: minutesAgo(ago), status, ...base, reactions: [], ...extra,
});

export const messages: Record<string, Message[]> = {
  c1: [
    m('c1', 'u1', 'Did you see the new layout?', 190),
    m('c1', 'me', 'Yes, the spacing looks much cleaner now.', 185, 'read', { reactions: [{ userId: 'u1', emoji: '👍' }] }),
    m('c1', 'u1', '', 150, 'read', { kind: 'image', attachment: { id: 'a1', name: 'layout-v3.png', mime: 'image/png', size: 183_000, url: artUri('layout', 'layout-v3.png') } }),
    m('c1', 'u1', 'Great. I will send the final files tonight.', 12, 'delivered'),
  ],
  c2: [
    m('c2', 'me', 'Can we move the call to 5?', 400, 'read'),
    m('c2', 'u2', 'Works for me.', 380, 'read', { pinned: true }),
    m('c2', 'u2', '', 370, 'read', { kind: 'document', attachment: { id: 'a2', name: 'agenda.pdf', mime: 'application/pdf', size: 482_000, url: '#' } }),
  ],
  c3: [
    m('c3', 'u3', 'Group trip plan is ready 🎉', 1700),
    m('c3', 'u4', 'Finally! Sending my part.', 1690),
    m('c3', 'u3', '', 1000, 'read', { kind: 'location', location: { lat: 21.4272, lng: 92.0058, label: "Cox's Bazar" } }),
    m('c3', 'u3', 'Which dates work?', 30, 'read', {
      kind: 'poll', poll: { question: 'Which dates work?', multiple: false, options: [
        { id: 'o1', text: 'Dec 12–14', voterIds: ['u3', 'u4'] }, { id: 'o2', text: 'Dec 19–21', voterIds: ['u5'] }, { id: 'o3', text: 'Jan 2–4', voterIds: [] },
      ] },
    }),
    m('c3', 'u3', 'Please vote on dates.', 25),
  ],
  c4: [
    m('c4', 'u7', 'Shared a contact with you.', 3000, 'read', { kind: 'contact', contact: { name: 'Dr. Salma Begum', phone: '+880 1700 000000' } }),
    m('c4', 'me', 'Thank you!', 2990),
  ],
};

export const chats: Chat[] = [
  { id: 'c1', type: 'direct', title: 'Ayesha Rahman', memberIds: ['me', 'u1'], unread: 1, pinned: true, muted: false },
  { id: 'c2', type: 'direct', title: 'Imran Hossain', memberIds: ['me', 'u2'], unread: 0, pinned: false, muted: false },
  {
    id: 'c3', type: 'group', title: 'Weekend Trip', description: 'Planning the December trip.', memberIds: ['me', 'u3', 'u4', 'u5'],
    adminIds: ['u3', 'me'], ownerId: 'u3', permissions: { whoCanSend: 'everyone', whoCanEditInfo: 'admins', whoCanAddMembers: 'admins' },
    unread: 2, pinned: false, muted: true,
  },
  { id: 'c4', type: 'direct', title: 'Mehnaz Karim', memberIds: ['me', 'u7'], unread: 0, pinned: false, muted: false },
];
chats.forEach((c) => { c.lastMessage = messages[c.id][messages[c.id].length - 1]; });

export const requests: MessageRequest[] = [
  { id: 'r1', fromUserId: 'u6', createdAt: minutesAgo(35), previewText: 'Hi, I saw your design work — can we talk?', status: 'pending' },
  { id: 'r2', fromUserId: 'u8', createdAt: minutesAgo(600), previewText: 'Hello!', status: 'pending' },
];

export const stories: Story[] = [
  { id: 'st1', userId: 'u1', kind: 'photo', mediaUrl: artUri('st1', 'Morning light', 720, 1280), background: STORY_BACKGROUNDS[0], createdAt: minutesAgo(120), expiresAt: hoursFromNow(22), privacy: 'contacts', viewerIds: [], reactions: [] },
  { id: 'st2', userId: 'u1', kind: 'text', text: 'Coffee first, decisions later ☕', background: STORY_BACKGROUNDS[1], createdAt: minutesAgo(60), expiresAt: hoursFromNow(23), privacy: 'contacts', viewerIds: [], reactions: [] },
  { id: 'st3', userId: 'u3', kind: 'photo', mediaUrl: artUri('st3', 'Beach plan', 720, 1280), background: STORY_BACKGROUNDS[2], createdAt: minutesAgo(300), expiresAt: hoursFromNow(19), privacy: 'everyone', viewerIds: [], reactions: [] },
  { id: 'st4', userId: 'u9', kind: 'text', text: 'New announcement soon.', background: STORY_BACKGROUNDS[3], createdAt: minutesAgo(30), expiresAt: hoursFromNow(23), privacy: 'everyone', viewerIds: [], reactions: [] },
];

export const notifications: AppNotification[] = [
  { id: 'n1', type: 'message', title: 'Ayesha Rahman', body: 'Great. I will send the final files tonight.', createdAt: minutesAgo(12), read: false, link: '/chats/c1' },
  { id: 'n2', type: 'missed_call', title: 'Missed voice call', body: 'Tania Akter called you', createdAt: minutesAgo(90), read: false, link: '/calls' },
  { id: 'n3', type: 'system', title: 'Welcome to Dhru', body: 'Your account is ready.', createdAt: minutesAgo(2000), read: false },
  { id: 'n4', type: 'request', title: 'Message request', body: 'Sabbir Ahmed wants to message you', createdAt: minutesAgo(35), read: false, link: '/people/requests' },
  { id: 'n5', type: 'group', title: 'Weekend Trip', body: 'Tania Akter: Please vote on dates.', createdAt: minutesAgo(25), read: false, link: '/chats/c3' },
  { id: 'n6', type: 'story', title: 'New story', body: 'Ayesha Rahman posted a story', createdAt: minutesAgo(120), read: false, link: '/updates' },
];

export const notificationPrefs: NotificationPrefs = {
  message: true, group: true, call: true, missed_call: true, request: true, story: true, system: true, preview: true,
};

export const calls: CallRecord[] = [
  { id: 'k1', peerId: 'u3', type: 'voice', direction: 'incoming', outcome: 'missed', startedAt: minutesAgo(90), durationSec: 0 },
  { id: 'k2', peerId: 'u1', type: 'video', direction: 'outgoing', outcome: 'completed', startedAt: minutesAgo(1500), durationSec: 754 },
  { id: 'k3', peerId: 'u2', type: 'voice', direction: 'incoming', outcome: 'completed', startedAt: minutesAgo(3000), durationSec: 128 },
  { id: 'k4', peerId: 'u3', participantIds: ['u3', 'u4', 'u5'], groupTitle: 'Weekend Trip', type: 'video', direction: 'outgoing', outcome: 'completed', startedAt: minutesAgo(4000), durationSec: 1210 },
  { id: 'k5', peerId: 'u4', type: 'voice', direction: 'outgoing', outcome: 'declined', startedAt: minutesAgo(5200), durationSec: 0 },
];

export const sessions: DeviceSession[] = [
  { id: 's1', label: 'This browser', platform: 'Web', location: 'Dhaka, BD (mock)', lastActive: minutesAgo(0), current: true },
  { id: 's2', label: 'Android phone', platform: 'Android', location: 'Dhaka, BD (mock)', lastActive: minutesAgo(600), current: false },
  { id: 's3', label: 'Windows laptop', platform: 'Windows', location: 'Chattogram, BD (mock)', lastActive: minutesAgo(4300), current: false },
];

export const announcements: Announcement[] = [
  { id: 'a1', title: 'Dhru is in early preview', body: 'You are looking at the frontend build. Messages and calls are simulated until the server is connected.', createdAt: minutesAgo(60) },
];

export const privacy: PrivacySettings = {
  whoCanContact: 'everyone', whoCanSeeProfile: 'everyone', whoCanSeeLastSeen: 'contacts', readReceipts: true, accountType: 'public',
};

export const storage: StorageSettings = { autoDownload: 'wifi', imageQuality: 'standard', dataSaver: false };

export const reports: Report[] = [
  { id: 'rp1', reporterId: 'u1', targetUserId: 'u11', reason: 'spam', details: 'Sends the same link to everyone.', createdAt: minutesAgo(240), status: 'open' },
  { id: 'rp2', reporterId: 'u3', targetUserId: 'u10', reason: 'harassment', details: 'Repeated unwanted messages.', createdAt: minutesAgo(1300), status: 'open' },
  { id: 'rp3', reporterId: 'u4', targetUserId: 'u8', reason: 'impersonation', createdAt: minutesAgo(5000), status: 'dismissed' },
];

export const mediaItems: MediaItem[] = [
  { id: 'md1', ownerId: 'u11', kind: 'image', name: 'promo-banner.png', flagged: true, createdAt: minutesAgo(200) },
  { id: 'md2', ownerId: 'u1', kind: 'image', name: 'layout-v3.png', flagged: false, createdAt: minutesAgo(150) },
  { id: 'md3', ownerId: 'u10', kind: 'video', name: 'clip-0192.mp4', flagged: true, createdAt: minutesAgo(1200) },
];

export const flags: FeatureFlags = { stories: true, groupCalls: true, polls: true, voiceMessages: true, registrations: true };

export const adminLog: AdminLogEntry[] = [
  { id: 'l1', admin: 'admin (mock)', action: 'Restricted user', target: '@bot77', createdAt: minutesAgo(180) },
  { id: 'l2', admin: 'admin (mock)', action: 'Dismissed report', target: 'rp3', createdAt: minutesAgo(4000) },
];

export const broadcasts: Announcement[] = [...announcements];
