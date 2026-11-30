import { services } from '@/services';
import { useChat } from './chat';
import { useNotifications } from './notifications';
import { useCalls } from './calls';
import { usePeople } from './people';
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
        useNotifications.getState().push({
          id: uid('n'), type: 'message', title: who, body: m.text, createdAt: m.createdAt, read: false, link: `/chats/${m.chatId}`,
        });
      }
    }),
    rt.on('message:status', (p) => useChat.getState().onStatus(p)),
    rt.on('typing', (p) => useChat.getState().onTyping(p)),
    rt.on('notification:new', (n) => useNotifications.getState().push(n)),
    rt.on('call:incoming', (p) => void useCalls.getState().receive(p.peerId, p.type, p.callId)),
  ];
  return () => { off.forEach((f) => f()); rt.disconnect(); };
}
