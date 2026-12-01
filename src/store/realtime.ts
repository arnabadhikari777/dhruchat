import { services } from '@/services';
import { useChat, previewOf } from './chat';
import { useNotifications } from './notifications';
import { useCalls } from './calls';
import { usePeople } from './people';
import { useSafety } from './safety';
import { uid } from '@/lib/format';

/** Wires realtime events to stores. Call once after login; returns a cleanup function. */
export function startRealtime(): () => void {
  const rt = services.realtime;
  rt.connect();
  const off = [
    rt.on('message:new', (m) => {
      const chat = useChat.getState();
      chat.onNew(m);
      const c = chat.chats.find((x) => x.id === m.chatId);
      if (m.senderId !== 'me' && chat.activeChatId !== m.chatId && !c?.muted) {
        const who = usePeople.getState().byId[m.senderId]?.name ?? 'New message';
        const isGroup = c?.type === 'group';
        const prefs = useNotifications.getState().prefs;
        useNotifications.getState().push({
          id: uid('n'), type: isGroup ? 'group' : 'message', title: isGroup ? (c?.title ?? who) : who,
          body: prefs && !prefs.preview ? 'New message' : `${isGroup ? `${who}: ` : ''}${previewOf(m)}`,
          createdAt: m.createdAt, read: false, link: `/chats/${m.chatId}`,
        });
      }
    }),
    rt.on('message:update', (m) => useChat.getState().onUpdate(m)),
    rt.on('message:status', (p) => useChat.getState().onStatus(p)),
    rt.on('typing', (p) => useChat.getState().onTyping(p)),
    rt.on('chat:update', (c) => useChat.getState().patchChat(c)),
    rt.on('request:new', () => void useSafety.getState().load()),
    rt.on('notification:new', (n) => useNotifications.getState().push(n)),
    rt.on('presence:update', (p) => {
      const u = usePeople.getState().byId[p.userId];
      if (u) usePeople.getState().set({ ...u, online: p.online, lastSeen: p.lastSeen ?? u.lastSeen });
    }),
    rt.on('call:incoming', (p) => void useCalls.getState().receive(p.peerId, p.type, p.callId)),
    rt.on('call:quality', (p) => useCalls.getState().setQuality(p.quality)),
  ];
  return () => { off.forEach((f) => f()); rt.disconnect(); };
}
