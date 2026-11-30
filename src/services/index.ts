import { MockRealtimeClient } from './realtime';
import {
  createMockAuth, createMockCalls, createMockChat, createMockNotifications, createMockPeople, createMockUpdates,
} from './mock';
import type {
  AuthService, CallService, ChatService, NotificationService, PeopleService, RealtimeClient, UpdatesService,
} from './types';

/**
 * Composition root. To go live: build HTTP/WebSocket implementations of the
 * interfaces in ./types and return them here when env.useMocks is false.
 * Nothing else in the app needs to change.
 */
export interface Services {
  auth: AuthService;
  chat: ChatService;
  people: PeopleService;
  notifications: NotificationService;
  calls: CallService;
  updates: UpdatesService;
  realtime: RealtimeClient;
}

function build(): Services {
  const realtime = new MockRealtimeClient();
  return {
    realtime,
    auth: createMockAuth(),
    chat: createMockChat(realtime),
    people: createMockPeople(),
    notifications: createMockNotifications(),
    calls: createMockCalls(),
    updates: createMockUpdates(),
  };
}

export const services: Services = build();
