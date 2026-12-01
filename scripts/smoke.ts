// Logic smoke test for stores + mock services (run: npm run smoke). No browser needed.
const mem = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
(globalThis as Record<string, unknown>).__ringMs = 400;

const { useNotifications } = await import('../src/store/notifications');
const { useCalls } = await import('../src/store/calls');
const { useChat, useDrafts } = await import('../src/store/chat');
const { useSafety } = await import('../src/store/safety');
const { useStories } = await import('../src/store/stories');
const { startRealtime } = await import('../src/store/realtime');
const { services } = await import('../src/services');

let fails = 0;
const ok = (c: boolean, m: string) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) { fails++; process.exitCode = 1; } };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const chat = () => useChat.getState();
const msgs = (id: string) => chat().messages[id] ?? [];

/* ── notifications ── */
await useNotifications.getState().load();
const total = useNotifications.getState().items.length;
ok(useNotifications.getState().unread === total && total > 0, 'initial unread badge equals unread items');
useNotifications.getState().markAllRead();
ok(useNotifications.getState().unread === 0, 'bell press -> badge 0 immediately');
ok(useNotifications.getState().items.length === total && useNotifications.getState().items.every((n) => n.read), 'items kept, all read');
const firstId = useNotifications.getState().items[0].id;
useNotifications.getState().remove(firstId);
ok(useNotifications.getState().items.length === total - 1, 'clear individual notification');
await useNotifications.getState().setPrefs({ story: false });
useNotifications.getState().push({ id: 'x1', type: 'story', title: 't', body: 'b', createdAt: new Date().toISOString(), read: false });
ok(useNotifications.getState().items.every((n) => n.id !== 'x1'), 'disabled category is not delivered');
await useNotifications.getState().setPrefs({ story: true });
useNotifications.getState().clearAll();
await useNotifications.getState().load();
ok(useNotifications.getState().items.length === 0, 'clear all persisted in service');

/* ── chat basics ── */
const stop = startRealtime();
await chat().loadChats();
await chat().openChat('c2');
await chat().send('c2', 'hello');
ok(msgs('c2').at(-1)!.text === 'hello' && msgs('c2').at(-1)!.status !== 'pending', 'message sent');
await wait(1700);
ok(msgs('c2').find((x) => x.text === 'hello')!.status === 'read', 'ticks reach read');
await wait(2200);
ok(msgs('c2').some((x) => x.senderId !== 'me' && x.text.includes('simulated')), 'simulated reply arrives');
chat().closeChat();
const unreadBefore = useNotifications.getState().unread;
await chat().send('c1', 'ping');
await wait(4000);
ok(useNotifications.getState().unread > unreadBefore, 'incoming msg in closed chat raises badge');

/* ── edit / delete / react / pin / reply ── */
await chat().openChat('c1');
const mine = msgs('c1').find((m) => m.text === 'ping')!;
await chat().editMessage('c1', mine.id, 'ping edited');
ok(msgs('c1').find((m) => m.id === mine.id)!.edited === true, 'edit marks message edited');
const other = msgs('c1').find((m) => m.senderId === 'u1')!;
chat().setReply('c1', other);
await chat().send('c1', 'reply text');
ok(msgs('c1').at(-1)!.replyToId === other.id, 'reply links to original');
await chat().react('c1', other.id, '🔥');
ok(msgs('c1').find((m) => m.id === other.id)!.reactions.some((r) => r.userId === 'me' && r.emoji === '🔥'), 'reaction added');
await chat().react('c1', other.id, '🔥');
ok(!msgs('c1').find((m) => m.id === other.id)!.reactions.some((r) => r.userId === 'me'), 'same reaction toggles off');
await chat().pinMessage('c1', other.id);
ok(msgs('c1').find((m) => m.id === other.id)!.pinned === true, 'pin');
await chat().deleteForMe('c1', [other.id]);
ok(msgs('c1').find((m) => m.id === other.id)!.hiddenForMe === true, 'delete for me hides locally');
await chat().deleteForEveryone('c1', [mine.id]);
const gone = msgs('c1').find((m) => m.id === mine.id)!;
ok(gone.deleted === true && gone.text === '', 'delete for everyone tombstones message');
useDrafts.getState().set('c1', 'unsent');
ok(useDrafts.getState().drafts['c1'] === 'unsent', 'draft saved');
await chat().send('c1', 'sent now');
ok(!useDrafts.getState().drafts['c1'], 'draft cleared after send');

/* ── upload with progress, poll, forward, search ── */
let sawProgress = false;
const unsub = useChat.subscribe((s) => { if (s.messages['c1']?.some((m) => m.attachment?.upload && m.attachment.upload.progress > 0 && m.attachment.upload.progress < 100)) sawProgress = true; });
await chat().sendFile('c1', new File(['abc'], 'note.txt', { type: 'text/plain' }), 'note.txt');
await wait(2500);
unsub();
const doc = msgs('c1').find((m) => m.attachment?.name === 'note.txt')!;
ok(sawProgress && doc.kind === 'document' && !doc.attachment?.upload, 'upload shows progress then completes');
await chat().send('c1', { kind: 'poll', text: 'Q', poll: { question: 'Q', multiple: false, options: [{ id: 'o1', text: 'A', voterIds: [] }, { id: 'o2', text: 'B', voterIds: [] }] } });
await wait(10);
const poll = msgs('c1').filter((m) => m.kind === 'poll').at(-1)!;
await chat().vote('c1', poll.id, 'o1');
await chat().vote('c1', poll.id, 'o2');
const pv = msgs('c1').find((m) => m.id === poll.id)!.poll!;
ok(pv.options[0].voterIds.length === 0 && pv.options[1].voterIds.includes('me'), 'single-choice poll moves vote');
await chat().forward([doc.id], 'c1', ['c2']);
ok(msgs('c2').some((m) => m.forwarded && m.attachment?.name === 'note.txt'), 'forward copies message flagged forwarded');
ok((await services.chat.searchMessages('sent now')).length >= 1, 'message search finds text');

/* ── groups ── */
const gid = await chat().createGroup({ title: 'Test Group', memberIds: ['u1', 'u2'] });
let g = chat().chats.find((c) => c.id === gid)!;
ok(g.adminIds?.includes('me') === true && g.memberIds.length === 3, 'group created, creator is admin');
await services.chat.addMembers(gid, ['u3']);
g = await services.chat.setAdmin(gid, 'u1', true);
ok(g.memberIds.includes('u3') && g.adminIds!.includes('u1'), 'add member + promote admin');
g = await services.chat.removeMember(gid, 'u3');
ok(!g.memberIds.includes('u3'), 'remove member');
await services.chat.updateGroup(gid, { permissions: { whoCanSend: 'admins', whoCanEditInfo: 'admins', whoCanAddMembers: 'admins' } });
await services.chat.setAdmin(gid, 'me', false).catch(() => undefined);
const adminSend = await services.chat.sendMessage(gid, { kind: 'text', text: 'x' }).then(() => true).catch(() => false);
ok(adminSend, 'admin (owner) can send in an admins-only group');

/* ── privacy, requests, block, report ── */
await useSafety.getState().load();
const req = useSafety.getState().requests[0];
ok(!!req, 'message request listed');
await useSafety.getState().respond(req.id, true);
ok(chat().chats.some((c) => c.memberIds.includes(req.fromUserId)), 'accepting a request opens a chat');
let privateBlocked = false;
await services.chat.ensureDirectChat('u8').catch(() => { privateBlocked = true; });
ok(privateBlocked, 'cannot open chat with a private non-contact without a request');
await useSafety.getState().sendRequest('u8', 'hi');
ok(useSafety.getState().sent.includes('u8'), 'outgoing request recorded');
await useSafety.getState().block('u2');
ok(!chat().chats.some((c) => c.type === 'direct' && c.memberIds.includes('u2')), 'blocking hides the direct chat');
ok(useSafety.getState().blocked.some((u) => u.id === 'u2'), 'blocked list shows user');
await useSafety.getState().unblock('u2');
ok(chat().chats.some((c) => c.type === 'direct' && c.memberIds.includes('u2')), 'unblock restores chat');
await useSafety.getState().report('u7', 'spam', 'test');
ok((await services.admin.reports()).some((r) => r.targetUserId === 'u7'), 'report reaches admin queue');
await useSafety.getState().setPrivacy({ whoCanSeeLastSeen: 'nobody' });
ok(useSafety.getState().privacy?.whoCanSeeLastSeen === 'nobody', 'privacy setting saved');

/* ── stories ── */
await useStories.getState().load();
const before = useStories.getState().stories.length;
await useStories.getState().create({ kind: 'text', text: 'hi', background: 'x', privacy: 'contacts' });
ok(useStories.getState().stories.length === before + 1 && useStories.getState().stories[0].userId === 'me', 'story created');
const st = useStories.getState().stories.find((s) => s.userId === 'u1')!;
useStories.getState().view(st.id);
await useStories.getState().react(st.id, '❤️');
const st2 = useStories.getState().stories.find((s) => s.id === st.id)!;
ok(st2.viewerIds.includes('me') && st2.reactions.some((r) => r.emoji === '❤️'), 'story viewed + reacted');

/* ── calls ── */
const C = () => useCalls.getState();
await C().start('u1', 'voice');
ok(C().phase === 'outgoing' && C().simulated, 'call outgoing and flagged simulated');
await wait(2700);
ok(C().phase === 'active', 'call active after simulated pickup');
await C().receive('u3', 'voice');
ok(C().waiting?.peerId === 'u3', 'second call goes to call waiting');
C().declineWaiting();
ok(C().waiting === null, 'waiting call declined');
C().simulateReconnect();
ok(C().phase === 'reconnecting', 'reconnecting state');
await wait(4200);
ok(C().phase === 'active', 'recovers from reconnecting');
C().simulateFailure();
ok(C().phase === 'failed' && !!C().error, 'failure state with error');
C().dismiss();
ok(C().phase === 'idle', 'failed call can be dismissed');
await C().start('u1', 'voice');
await wait(2700);
C().end();
await wait(50);
ok(C().phase === 'idle' && C().history[0].outcome === 'completed', 'call ended and recorded');
await C().receive('u2', 'video');
C().decline();
await wait(50);
ok(C().history[0].outcome === 'declined', 'declined call recorded');
await C().receive('u4', 'voice');
await wait(700);
ok(C().phase === 'idle' && C().history[0].outcome === 'missed', 'unanswered call becomes missed');
ok(useNotifications.getState().items.some((n) => n.type === 'missed_call' && n.body.includes('Rafi')), 'missed call notification created');
await C().start('u3', 'video', { title: 'Weekend Trip', memberIds: ['u3', 'u4', 'u5'] });
await wait(2700);
ok(C().participantIds.length === 3, 'group call carries participants');
C().end();
await wait(50);
ok(C().history[0].groupTitle === 'Weekend Trip', 'group call recorded with title');

/* ── admin ── */
await services.admin.setUserStatus('u7', 'restricted');
ok((await services.admin.users()).find((u) => u.id === 'u7')!.status === 'restricted', 'admin restricts user');
const rep = (await services.admin.reports()).find((r) => r.status === 'open')!;
await services.admin.resolveReport(rep.id, 'actioned');
ok((await services.admin.reports()).find((r) => r.id === rep.id)!.status === 'actioned', 'admin resolves report');
await services.admin.setFlags({ registrations: false });
let regBlocked = false;
await services.auth.register({ name: 'a', username: 'abc', email: 'a@b.co', password: 'abcdefg1' }).catch(() => { regBlocked = true; });
ok(regBlocked, 'feature flag closes registration');
await services.admin.setFlags({ registrations: true });
ok((await services.admin.log()).length >= 3, 'admin actions are logged');
ok((await services.push.subscribe().then(() => false).catch((e: Error) => e.message === 'backend-required')), 'push subscribe is not faked without backend');

stop();
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
