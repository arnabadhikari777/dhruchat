// Logic smoke test for stores (run: npx vite-node scripts/smoke.ts)
import { useNotifications } from '../src/store/notifications';
import { useCalls } from '../src/store/calls';
import { useChat } from '../src/store/chat';
import { startRealtime } from '../src/store/realtime';

const ok = (c: boolean, m: string) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) process.exitCode = 1; };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

await useNotifications.getState().load();
ok(useNotifications.getState().unread === 3, 'initial unread badge = 3');
useNotifications.getState().markAllRead();
ok(useNotifications.getState().unread === 0, 'bell press -> badge 0 immediately');
ok(useNotifications.getState().items.length === 3 && useNotifications.getState().items.every((n) => n.read), 'items kept, all read');
useNotifications.getState().clearAll();
ok(useNotifications.getState().items.length === 0, 'clear -> list empty');
await useNotifications.getState().load();
ok(useNotifications.getState().items.length === 0, 'clear persisted in service');

const stop = startRealtime();
await useChat.getState().loadChats();
await useChat.getState().openChat('c2');
await useChat.getState().send('c2', 'hello');
const m = useChat.getState().messages['c2'].at(-1)!;
ok(m.text === 'hello' && m.status !== 'pending', 'message sent');
await wait(1700);
ok(useChat.getState().messages['c2'].find((x) => x.text === 'hello')!.status === 'read', 'ticks reach read');
await wait(2200);
ok(useChat.getState().messages['c2'].some((x) => x.senderId !== 'me' && x.text.includes('simulated')), 'simulated reply arrives');
useChat.getState().closeChat();
await useChat.getState().send('c1', 'ping');
await wait(4000);
ok(useNotifications.getState().unread >= 1, 'incoming msg in closed chat raises badge');

await useCalls.getState().start('u1', 'voice');
ok(useCalls.getState().phase === 'outgoing', 'call outgoing');
await wait(2700);
ok(useCalls.getState().phase === 'active', 'call active after pickup');
useCalls.getState().end();
await wait(50);
ok(useCalls.getState().phase === 'idle' && useCalls.getState().history[0].outcome === 'completed', 'call ended and recorded');
await useCalls.getState().receive('u2', 'video');
useCalls.getState().decline();
await wait(50);
ok(useCalls.getState().history[0].outcome === 'declined', 'declined call recorded');
stop();
process.exit(process.exitCode ?? 0);
