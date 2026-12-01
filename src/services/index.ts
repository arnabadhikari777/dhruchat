import { MockRealtimeClient } from './realtime';
import {
  createMockAdmin, createMockAuth, createMockCalls, createMockChat, createMockNotifications, createMockPeople, createMockPush,
  createMockSafety, createMockStorageSettings, createMockStories, createMockUpdates, createMockUploads,
} from './mock';
import type {
  AdminService, AuthService, CallService, ChatService, NotificationService, PeopleService, PushService, RealtimeClient,
  SafetyService, StorageSettingsService, StoriesService, UpdatesService, UploadService,
} from './types';
import { env } from '@/config/env';

/**
 * Composition root. To go live: build HTTP/WebSocket implementations of the
 * interfaces in ./types and return them here when env.useMocks is false.
 * Nothing else in the app needs to change.
 */
export interface Services {
  auth: AuthService;
  chat: ChatService;
  people: PeopleService;
  safety: SafetyService;
  notifications: NotificationService;
  push: PushService;
  calls: CallService;
  uploads: UploadService;
  stories: StoriesService;
  updates: UpdatesService;
  storage: StorageSettingsService;
  admin: AdminService;
  realtime: RealtimeClient;
}

function build(): Services {
  if (!env.useMocks) {
    // Real implementations are not part of Phase 1. Fail loudly rather than silently falling back to fake data.
    throw new Error('VITE_USE_MOCKS=false but no real services are implemented yet. See docs/API-INTEGRATION.md.');
  }
  const realtime = new MockRealtimeClient();
  return {
    realtime,
    auth: createMockAuth(),
    chat: createMockChat(realtime),
    people: createMockPeople(),
    safety: createMockSafety(realtime),
    notifications: createMockNotifications(),
    push: createMockPush(),
    calls: createMockCalls(),
    uploads: createMockUploads(),
    stories: createMockStories(),
    updates: createMockUpdates(),
    storage: createMockStorageSettings(),
    admin: createMockAdmin(),
  };
}

export const services: Services = build();
