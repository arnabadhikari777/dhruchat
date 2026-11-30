export interface User {
  id: string;
  name: string;
  username: string;
  bio?: string;
  avatarUrl?: string;
  online: boolean;
  lastSeen?: string; // ISO
}

export type MessageStatus = 'pending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: string; // ISO
  status: MessageStatus;
  replyToId?: string;
  edited?: boolean;
  deleted?: boolean;
}

export interface Chat {
  id: string;
  type: 'direct' | 'group';
  title: string;
  avatarUrl?: string;
  memberIds: string[];
  lastMessage?: Message;
  unread: number;
  pinned: boolean;
  muted: boolean;
}

export type CallType = 'voice' | 'video';
export type CallPhase = 'idle' | 'outgoing' | 'incoming' | 'active';
export type CallOutcome = 'completed' | 'missed' | 'declined';

export interface CallRecord {
  id: string;
  peerId: string;
  type: CallType;
  direction: 'incoming' | 'outgoing';
  outcome: CallOutcome;
  startedAt: string;
  durationSec: number;
}

export type NotificationType = 'message' | 'call' | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  link?: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface DeviceSession {
  id: string;
  label: string;
  lastActive: string;
  current: boolean;
}

export interface Credentials {
  identifier: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  username: string;
  email: string;
  password: string;
}
