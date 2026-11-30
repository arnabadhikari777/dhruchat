import type {
  Announcement, AppNotification, CallRecord, CallType, Chat, Credentials, DeviceSession,
  Message, RegisterInput, User,
} from '@/types';

/**
 * Service contracts. The UI and stores depend ONLY on these interfaces.
 * Phase 1 ships mock implementations (services/mock). When the backend exists,
 * add HTTP/WebSocket implementations and switch them in services/index.ts.
 */

export interface AuthService {
  login(c: Credentials): Promise<User>;
  register(input: RegisterInput): Promise<{ pendingEmail: string }>;
  verifyOtp(email: string, code: string): Promise<User>;
  requestPasswordReset(email: string): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;
  updateProfile(patch: Partial<Pick<User, 'name' | 'bio' | 'avatarUrl'>>): Promise<User>;
  logout(): Promise<void>;
  listSessions(): Promise<DeviceSession[]>;
  revokeSession(id: string): Promise<void>;
}

export interface ChatService {
  listChats(): Promise<Chat[]>;
  listMessages(chatId: string): Promise<Message[]>;
  sendMessage(chatId: string, text: string, replyToId?: string): Promise<Message>;
  deleteMessage(chatId: string, messageId: string): Promise<void>;
  markRead(chatId: string): Promise<void>;
  ensureDirectChat(userId: string): Promise<Chat>;
  togglePin(chatId: string): Promise<void>;
  toggleMute(chatId: string): Promise<void>;
}

export interface PeopleService {
  search(query: string): Promise<User[]>;
  get(userId: string): Promise<User | undefined>;
  getMany(ids: string[]): Promise<User[]>;
}

export interface NotificationService {
  list(): Promise<AppNotification[]>;
  /** Future backend: PATCH all notifications as read. */
  markAllRead(): Promise<void>;
  /** Future backend: DELETE all notifications of the current user. */
  clearAll(): Promise<void>;
}

export interface CallService {
  history(): Promise<CallRecord[]>;
  record(entry: Omit<CallRecord, 'id'>): Promise<CallRecord>;
  /** Signaling hooks. Mock resolves immediately; real impl talks to the calling server. */
  place(peerId: string, type: CallType): Promise<{ callId: string }>;
  hangUp(callId: string): Promise<void>;
}

export interface UpdatesService {
  list(): Promise<Announcement[]>;
}

/** Realtime events pushed by the server (mocked in Phase 1). */
export interface RealtimeEvents {
  'message:new': Message;
  'message:status': { chatId: string; messageId: string; status: Message['status'] };
  typing: { chatId: string; userId: string; typing: boolean };
  'presence:update': { userId: string; online: boolean };
  'notification:new': AppNotification;
  'call:incoming': { callId: string; peerId: string; type: CallType };
  'call:accepted': { callId: string };
  'call:ended': { callId: string };
}

export type Unsubscribe = () => void;

export interface RealtimeClient {
  connect(): void;
  disconnect(): void;
  on<K extends keyof RealtimeEvents>(event: K, handler: (payload: RealtimeEvents[K]) => void): Unsubscribe;
  /** Used by the mock layer and by dev tools to simulate server pushes. */
  emit<K extends keyof RealtimeEvents>(event: K, payload: RealtimeEvents[K]): void;
}
