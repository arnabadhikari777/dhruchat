/* ───────────── Users & privacy ───────────── */
export type AccountType = 'public' | 'private';
export type Audience = 'everyone' | 'contacts' | 'nobody';

export interface User {
  id: string;
  name: string;
  username: string;
  email?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  online: boolean;
  lastSeen?: string; // ISO
  accountType: AccountType;
  isContact?: boolean;
  blocked?: boolean;
  /** Admin-facing moderation state. */
  status?: 'active' | 'restricted' | 'suspended';
  joinedAt?: string;
}

export interface PrivacySettings {
  whoCanContact: Audience;
  whoCanSeeProfile: Audience;
  whoCanSeeLastSeen: Audience;
  readReceipts: boolean;
  accountType: AccountType;
}

/* ───────────── Messages ───────────── */
export type MessageStatus = 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
export type MessageKind = 'text' | 'image' | 'video' | 'document' | 'voice' | 'location' | 'contact' | 'poll';

export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  /** Local object URL in Phase 1; a CDN/storage URL once the backend exists. */
  url: string;
  durationSec?: number;
  /** Upload lifecycle for outgoing attachments. */
  upload?: { state: 'uploading' | 'done' | 'failed'; progress: number };
}

export interface SharedLocation { lat: number; lng: number; label?: string; live?: boolean }
export interface SharedContact { name: string; phone?: string; userId?: string }

export interface PollOption { id: string; text: string; voterIds: string[] }
export interface Poll { question: string; options: PollOption[]; multiple: boolean; closed?: boolean }

export interface Reaction { userId: string; emoji: string }

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  kind: MessageKind;
  text: string;
  createdAt: string; // ISO
  status: MessageStatus;
  replyToId?: string;
  edited?: boolean;
  /** Deleted for everyone: bubble is replaced by a tombstone. */
  deleted?: boolean;
  /** Deleted for me only: hidden locally. */
  hiddenForMe?: boolean;
  forwarded?: boolean;
  pinned?: boolean;
  reactions: Reaction[];
  attachment?: Attachment;
  location?: SharedLocation;
  contact?: SharedContact;
  poll?: Poll;
}

/* ───────────── Chats & groups ───────────── */
export type GroupPolicy = 'everyone' | 'admins';
export interface GroupPermissions {
  whoCanSend: GroupPolicy;
  whoCanEditInfo: GroupPolicy;
  whoCanAddMembers: GroupPolicy;
}

export interface Chat {
  id: string;
  type: 'direct' | 'group';
  title: string;
  description?: string;
  avatarUrl?: string;
  memberIds: string[];
  adminIds?: string[];
  ownerId?: string;
  permissions?: GroupPermissions;
  lastMessage?: Message;
  unread: number;
  pinned: boolean;
  muted: boolean;
  archived?: boolean;
}

export interface MessageRequest {
  id: string;
  fromUserId: string;
  createdAt: string;
  /** Hidden by the UI until the request is accepted. */
  previewText: string;
  status: 'pending' | 'accepted' | 'rejected';
}

/* ───────────── Calls ───────────── */
export type CallType = 'voice' | 'video';
export type CallPhase = 'idle' | 'outgoing' | 'incoming' | 'waiting' | 'active' | 'reconnecting' | 'failed';
export type CallOutcome = 'completed' | 'missed' | 'declined' | 'failed';
export type NetworkQuality = 0 | 1 | 2 | 3 | 4;

export interface CallRecord {
  id: string;
  peerId: string;
  /** Present for group calls. */
  participantIds?: string[];
  groupTitle?: string;
  type: CallType;
  direction: 'incoming' | 'outgoing';
  outcome: CallOutcome;
  startedAt: string;
  durationSec: number;
}

/* ───────────── Stories ───────────── */
export type StoryPrivacy = 'everyone' | 'contacts' | 'selected';
export interface Story {
  id: string;
  userId: string;
  kind: 'photo' | 'video' | 'text';
  mediaUrl?: string;
  text?: string;
  background: string;
  createdAt: string;
  expiresAt: string;
  privacy: StoryPrivacy;
  viewerIds: string[];
  reactions: Reaction[];
}

/* ───────────── Notifications ───────────── */
export type NotificationType = 'message' | 'group' | 'call' | 'missed_call' | 'request' | 'story' | 'system';
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  link?: string;
}
export interface NotificationPrefs {
  message: boolean; group: boolean; call: boolean; missed_call: boolean; request: boolean; story: boolean; system: boolean;
  preview: boolean;
}

export interface Announcement { id: string; title: string; body: string; createdAt: string }

/* ───────────── Auth & devices ───────────── */
export interface DeviceSession {
  id: string;
  label: string;
  platform: string;
  location: string;
  lastActive: string;
  current: boolean;
}
export interface Credentials { identifier: string; password: string }
export interface RegisterInput { name: string; username: string; email: string; password: string }

/* ───────────── Safety & admin ───────────── */
export type ReportReason = 'spam' | 'harassment' | 'impersonation' | 'inappropriate' | 'other';
export interface Report {
  id: string;
  reporterId: string;
  targetUserId: string;
  reason: ReportReason;
  details?: string;
  messageId?: string;
  createdAt: string;
  status: 'open' | 'dismissed' | 'actioned';
}
export interface AdminLogEntry { id: string; admin: string; action: string; target: string; createdAt: string }
export interface FeatureFlags { stories: boolean; groupCalls: boolean; polls: boolean; voiceMessages: boolean; registrations: boolean }
export interface AdminStats {
  totalUsers: number; activeToday: number; messagesToday: number; callsToday: number; openReports: number;
  series: { label: string; users: number; messages: number }[];
}
export interface MediaItem { id: string; ownerId: string; kind: 'image' | 'video' | 'document'; name: string; flagged: boolean; createdAt: string }
export interface StorageSettings { autoDownload: 'wifi' | 'always' | 'never'; imageQuality: 'standard' | 'high'; dataSaver: boolean }
