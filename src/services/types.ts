import type {
  Announcement, AdminLogEntry, AdminStats, AppNotification, Attachment, CallRecord, CallType, Chat, Credentials,
  DeviceSession, FeatureFlags, GroupPermissions, MediaItem, Message, MessageRequest, NotificationPrefs, Poll,
  PrivacySettings, RegisterInput, Report, ReportReason, SharedContact, SharedLocation, StorageSettings, Story,
  StoryPrivacy, User,
} from '@/types';

/**
 * Service contracts. The UI and stores depend ONLY on these interfaces.
 * Phase 1 ships mock implementations (services/mock). When the backend exists,
 * add HTTP/WebSocket implementations and switch them in services/index.ts.
 *
 * Rule: a method that needs a server must reject (throw) when the server is
 * unreachable — never resolve with a fake success.
 */

export interface AuthService {
  login(c: Credentials): Promise<User>;
  register(input: RegisterInput): Promise<{ pendingEmail: string }>;
  verifyOtp(email: string, code: string): Promise<User>;
  resendOtp(email: string): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(token: string, next: string): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;
  updateProfile(patch: Partial<Pick<User, 'name' | 'bio' | 'avatarUrl' | 'coverUrl'>>): Promise<User>;
  logout(): Promise<void>;
  logoutAll(): Promise<void>;
  listSessions(): Promise<DeviceSession[]>;
  revokeSession(id: string): Promise<void>;
  deleteAccount(password: string): Promise<void>;
}

export interface SendInput {
  kind: Message['kind'];
  text?: string;
  replyToId?: string;
  attachment?: Attachment;
  location?: SharedLocation;
  contact?: SharedContact;
  poll?: Poll;
  forwarded?: boolean;
}

export interface ChatService {
  listChats(): Promise<Chat[]>;
  listMessages(chatId: string): Promise<Message[]>;
  sendMessage(chatId: string, input: SendInput): Promise<Message>;
  editMessage(chatId: string, messageId: string, text: string): Promise<Message>;
  deleteForMe(chatId: string, messageIds: string[]): Promise<void>;
  deleteForEveryone(chatId: string, messageIds: string[]): Promise<void>;
  react(chatId: string, messageId: string, emoji: string | null): Promise<void>;
  pinMessage(chatId: string, messageId: string, pinned: boolean): Promise<void>;
  vote(chatId: string, messageId: string, optionId: string): Promise<Message>;
  forward(messageIds: string[], fromChatId: string, toChatIds: string[]): Promise<void>;
  markRead(chatId: string): Promise<void>;
  ensureDirectChat(userId: string): Promise<Chat>;
  togglePin(chatId: string): Promise<void>;
  toggleMute(chatId: string): Promise<void>;
  toggleArchive(chatId: string): Promise<void>;
  searchMessages(query: string, chatId?: string): Promise<Message[]>;
  /** Groups */
  createGroup(input: { title: string; memberIds: string[]; description?: string }): Promise<Chat>;
  updateGroup(chatId: string, patch: Partial<Pick<Chat, 'title' | 'description' | 'avatarUrl' | 'permissions'>>): Promise<Chat>;
  addMembers(chatId: string, userIds: string[]): Promise<Chat>;
  removeMember(chatId: string, userId: string): Promise<Chat>;
  setAdmin(chatId: string, userId: string, admin: boolean): Promise<Chat>;
  leaveGroup(chatId: string): Promise<void>;
}

export interface PeopleService {
  search(query: string): Promise<User[]>;
  directory(): Promise<User[]>;
  discover(): Promise<User[]>;
  get(userId: string): Promise<User | undefined>;
  getMany(ids: string[]): Promise<User[]>;
  addContact(userId: string, on: boolean): Promise<void>;
}

export interface SafetyService {
  block(userId: string): Promise<void>;
  unblock(userId: string): Promise<void>;
  listBlocked(): Promise<User[]>;
  report(userId: string, reason: ReportReason, details?: string, messageId?: string): Promise<void>;
  listRequests(): Promise<MessageRequest[]>;
  respondRequest(id: string, accept: boolean): Promise<void>;
  /** Ask a private account for permission to message. Stays pending until the other side accepts (server-side). */
  sendRequest(userId: string, text: string): Promise<void>;
  listSent(): Promise<string[]>;
  getPrivacy(): Promise<PrivacySettings>;
  setPrivacy(patch: Partial<PrivacySettings>): Promise<PrivacySettings>;
}

export interface NotificationService {
  list(): Promise<AppNotification[]>;
  /** Future backend: PATCH all notifications as read. */
  markAllRead(): Promise<void>;
  markRead(id: string): Promise<void>;
  /** Future backend: DELETE one notification. */
  remove(id: string): Promise<void>;
  /** Future backend: DELETE all notifications of the current user. */
  clearAll(): Promise<void>;
  getPrefs(): Promise<NotificationPrefs>;
  setPrefs(patch: Partial<NotificationPrefs>): Promise<NotificationPrefs>;
}

/** Browser push contract. Real delivery needs a push server + VAPID keys (public key only in the frontend). */
export interface PushService {
  supported(): boolean;
  permission(): NotificationPermission | 'unsupported';
  requestPermission(): Promise<NotificationPermission | 'unsupported'>;
  /** Phase 1: always rejects with 'backend-required' — no subscription is sent anywhere. */
  subscribe(): Promise<void>;
  unsubscribe(): Promise<void>;
}

export interface CallService {
  history(): Promise<CallRecord[]>;
  record(entry: Omit<CallRecord, 'id'>): Promise<CallRecord>;
  /** Signaling. Real impl talks to the calling server; mock only returns an id and is flagged as simulated. */
  place(peerId: string, type: CallType, groupChatId?: string): Promise<{ callId: string; simulated: boolean }>;
  hangUp(callId: string): Promise<void>;
  clearHistory(): Promise<void>;
}

/** Media engine contract (WebRTC later). Phase 1 only uses local devices for self-preview. */
export interface MediaDevicesLite { id: string; label: string; kind: 'audioinput' | 'audiooutput' | 'videoinput' }

export interface UploadHandle { id: string; cancel(): void; done: Promise<Attachment> }
export interface UploadService {
  /** Mock simulates progress locally and keeps the file as an object URL. Real impl uploads to object storage. */
  upload(file: File | Blob, name: string, onProgress: (p: number) => void, opts?: { durationSec?: number }): UploadHandle;
}

export interface StoriesService {
  list(): Promise<Story[]>;
  create(input: { kind: Story['kind']; mediaUrl?: string; text?: string; background: string; privacy: StoryPrivacy }): Promise<Story>;
  markViewed(id: string): Promise<void>;
  react(id: string, emoji: string): Promise<void>;
  reply(id: string, text: string): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface UpdatesService { list(): Promise<Announcement[]> }

export interface StorageSettingsService {
  get(): Promise<StorageSettings>;
  set(patch: Partial<StorageSettings>): Promise<StorageSettings>;
}

/** Admin API. Authorization is enforced by the future server; Phase 1 has NO real admin auth. */
export interface AdminService {
  stats(): Promise<AdminStats>;
  users(query?: string): Promise<User[]>;
  setUserStatus(userId: string, status: NonNullable<User['status']>): Promise<void>;
  reports(): Promise<Report[]>;
  resolveReport(id: string, status: 'dismissed' | 'actioned'): Promise<void>;
  media(): Promise<MediaItem[]>;
  removeMedia(id: string): Promise<void>;
  flags(): Promise<FeatureFlags>;
  setFlags(patch: Partial<FeatureFlags>): Promise<FeatureFlags>;
  broadcast(title: string, body: string): Promise<Announcement>;
  broadcasts(): Promise<Announcement[]>;
  log(): Promise<AdminLogEntry[]>;
}

/* ───────────── Realtime event contract (future WebSocket) ───────────── */
export interface RealtimeEvents {
  'message:new': Message;
  'message:update': Message;
  'message:status': { chatId: string; messageId: string; status: Message['status'] };
  'message:deleted': { chatId: string; messageIds: string[] };
  'message:reaction': { chatId: string; messageId: string; userId: string; emoji: string | null };
  typing: { chatId: string; userId: string; typing: boolean };
  'presence:update': { userId: string; online: boolean; lastSeen?: string };
  'chat:update': Chat;
  'request:new': MessageRequest;
  'notification:new': AppNotification;
  'story:new': Story;
  'call:incoming': { callId: string; peerId: string; type: CallType; simulated?: boolean };
  'call:accepted': { callId: string };
  'call:ended': { callId: string };
  'call:quality': { callId: string; quality: 0 | 1 | 2 | 3 | 4 };
}

export type Unsubscribe = () => void;

export interface RealtimeClient {
  connect(): void;
  disconnect(): void;
  on<K extends keyof RealtimeEvents>(event: K, handler: (payload: RealtimeEvents[K]) => void): Unsubscribe;
  /** Used by the mock layer and by dev tools to simulate server pushes. */
  emit<K extends keyof RealtimeEvents>(event: K, payload: RealtimeEvents[K]): void;
}
