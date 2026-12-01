import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionSheet, Avatar, Banner, ConfirmDialog, Dialog, EmptyState, ErrorState, IconButton, Skeleton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useChat, previewOf } from '@/store/chat';
import { usePeople } from '@/store/people';
import { useCalls } from '@/store/calls';
import { useSafety } from '@/store/safety';
import { useUi } from '@/store/ui';
import { dayLabel, relTime } from '@/lib/format';
import { useOnline } from '@/lib/useOnline';
import { useT } from '@/i18n';
import type { Message } from '@/types';
import { Composer } from './Composer';
import { BubbleFooter, MessageBody } from './MessageBubble';
import { ForwardSheet } from './Sheets';
import { services } from '@/services';
import s from './chats.module.css';

const QUICK = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

export function ChatRoom() {
  const { chatId = '' } = useParams();
  const t = useT();
  const nav = useNavigate();
  const online = useOnline();
  const toast = useUi((u) => u.toast);
  const chat = useChat((c) => c.chats.find((x) => x.id === chatId));
  const loaded = useChat((c) => c.loaded);
  const messages = useChat((c) => c.messages[chatId]);
  const typing = useChat((c) => c.typing[chatId]);
  const store = useChat.getState();
  const people = usePeople((p) => p.byId);
  const privacy = useSafety((p) => p.privacy);
  const startCall = useCalls((c) => c.start);
  const [menuMsg, setMenuMsg] = useState<Message | null>(null);
  const [menu, setMenu] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [confirmDel, setConfirmDel] = useState<string[] | null>(null);
  const [forwardIds, setForwardIds] = useState<string[] | null>(null);
  const [search, setSearch] = useState<null | string>(null);
  const [hits, setHits] = useState<Message[]>([]);
  const [failed, setFailed] = useState(false);
  const [reportMsg, setReportMsg] = useState<Message | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const load = () => { setFailed(false); store.openChat(chatId).catch(() => setFailed(true)); };
  useEffect(() => { load(); return () => store.closeChat(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [chatId]);
  useEffect(() => { setSelecting(false); setSel([]); setSearch(null); }, [chatId]);
  useEffect(() => { if (search === null) endRef.current?.scrollIntoView({ block: 'end' }); }, [messages?.length, typing, search]);
  useEffect(() => {
    if (search === null || !search.trim()) { setHits([]); return; }
    const h = setTimeout(() => { void services.chat.searchMessages(search, chatId).then(setHits); }, 150);
    return () => clearTimeout(h);
  }, [search, chatId]);

  const peerId = chat?.type === 'direct' ? chat.memberIds.find((id) => id !== 'me') : undefined;
  const peer = peerId ? people[peerId] : undefined;
  const byId = useMemo(() => new Map((messages ?? []).map((m) => [m.id, m])), [messages]);
  const pinned = useMemo(() => (messages ?? []).filter((m) => m.pinned && !m.deleted), [messages]);

  if (!chat) return loaded ? <EmptyState icon="chat" text={t('not_found')} /> : <Skeleton rows={4} />;

  const isAdmin = !!chat.adminIds?.includes('me');
  const canSend = chat.type === 'direct' || chat.permissions?.whoCanSend !== 'admins' || isAdmin;
  const hideSeen = privacy?.whoCanSeeLastSeen === 'nobody';
  const status = typing ? t('typing')
    : chat.type === 'group' ? `${chat.memberIds.length} ${t('group_members_n')}`
    : peer?.online ? t('online')
    : peer?.lastSeen && !hideSeen ? `${t('last_seen')} ${relTime(peer.lastSeen)}` : '';
  const visible = (messages ?? []).filter((m) => !m.hiddenForMe);
  const jump = (id: string) => { document.getElementById(`msg-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const toggleSel = (id: string) => setSel((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x, id]));
  const exitSel = () => { setSelecting(false); setSel([]); };
  const selMsgs = sel.map((id) => byId.get(id)).filter(Boolean) as Message[];
  const allMine = (list: Message[]) => list.length > 0 && list.every((m) => m.senderId === 'me' || (chat.type === 'group' && isAdmin));

  const startGroupCall = (type: 'voice' | 'video') => {
    const others = chat.memberIds.filter((id) => id !== 'me');
    void startCall(others[0], type, { title: chat.title, memberIds: others });
  };

  let lastDay = '';
  return (
    <div className={s.room}>
      {selecting ? (
        <header className={s.selBar}>
          <IconButton icon="x" label={t('cancel')} onClick={exitSel} />
          <strong>{sel.length} {t('selected_n')}</strong>
          <IconButton icon="copy" label={t('copy')} onClick={() => { void navigator.clipboard?.writeText(selMsgs.map((m) => m.text).filter(Boolean).join('\n')); toast(t('copied')); }} />
          <IconButton icon="forward" label={t('forward')} onClick={() => sel.length && setForwardIds(sel)} />
          <IconButton icon="trash" label={t('delete')} onClick={() => sel.length && setConfirmDel(sel)} />
        </header>
      ) : (
        <header className={s.roomHead}>
          <span className={s.hideDesktop}><IconButton icon="back" label={t('back')} onClick={() => nav('/chats')} /></span>
          <button type="button" className={s.headBtn} onClick={() => nav(chat.type === 'group' ? `/chats/${chat.id}/info` : `/people/${peerId}`)} aria-label={chat.type === 'group' ? t('group_info') : t('view_profile')}>
            <Avatar id={chat.id} name={chat.title} src={chat.avatarUrl} size={40} online={peer?.online} />
            <div style={{ minWidth: 0 }}>
              <div className={s.name}>{chat.title}</div>
              <div className={s.sub}>{status}</div>
            </div>
          </button>
          <span className={s.hideNarrow}><IconButton icon="search" label={t('search_in_chat')} onClick={() => setSearch('')} /></span>
          <IconButton icon="phone" label={chat.type === 'group' ? t('group_call') : t('voice_call')} onClick={() => (peerId ? void startCall(peerId, 'voice') : startGroupCall('voice'))} />
          <IconButton icon="video" label={t('video_call')} onClick={() => (peerId ? void startCall(peerId, 'video') : startGroupCall('video'))} />
          <IconButton icon="more" label={t('chat_options')} onClick={() => setMenu(true)} />
        </header>
      )}

      {search !== null && (
        <div className={s.searchBar}>
          <Icon name="search" size={18} />
          <input className="input" autoFocus value={search} placeholder={t('search_in_chat')} aria-label={t('search_in_chat')} onChange={(e) => setSearch(e.target.value)} />
          <IconButton icon="x" label={t('close')} onClick={() => setSearch(null)} />
        </div>
      )}

      <div className={s.scroll}>
        {!online && <Banner icon="wifiOff">{t('offline')}</Banner>}
        {pinned.length > 0 && search === null && (
          <button type="button" className={s.pinnedBar} onClick={() => jump(pinned[pinned.length - 1].id)}>
            <Icon name="pin" size={15} /><span><strong>{t('pinned_message')}: </strong>{previewOf(pinned[pinned.length - 1])}</span>
          </button>
        )}
        {search !== null ? (
          <div style={{ margin: '-12px -12px 0' }}>
            {search.trim() && hits.length === 0 && <p className="muted" style={{ padding: 24, textAlign: 'center' }}>{t('no_messages_found')}</p>}
            {hits.map((m) => (
              <button key={m.id} type="button" className={s.hit} onClick={() => { setSearch(null); setTimeout(() => jump(m.id), 80); }}>
                <small>{dayLabel(m.createdAt)}</small><div>{highlight(m.text || m.attachment?.name || '', search)}</div>
              </button>
            ))}
          </div>
        ) : failed ? <ErrorState text={t('load_failed')} onRetry={load} />
        : !messages ? <Skeleton rows={5} />
        : visible.length === 0 ? <EmptyState icon="chat" text={t('no_messages_yet')} />
        : visible.map((m) => {
          const label = dayLabel(m.createdAt);
          const showDay = label !== lastDay; lastDay = label;
          const out = m.senderId === 'me';
          const quoted = m.replyToId ? byId.get(m.replyToId) : undefined;
          const grouped = m.reactions.reduce<Record<string, number>>((a, r) => ({ ...a, [r.emoji]: (a[r.emoji] ?? 0) + 1 }), {});
          const open = () => { if (m.deleted && !selecting) return; if (selecting) toggleSel(m.id); else setMenuMsg(m); };
          return (
            <div key={m.id} id={`msg-${m.id}`} style={{ display: 'contents' }}>
              {showDay && <div className={s.day}>{label}</div>}
              <div className={`${s.selRow} ${out ? s.out : ''}`} onClick={selecting ? open : undefined}>
                {selecting && <span className={s.check} data-on={sel.includes(m.id)}><Icon name="check" size={14} /></span>}
                <div className={`${s.msg} ${out ? s.out : s.in} ${sel.includes(m.id) ? s.isSel : ''}`} style={{ marginLeft: out ? 'auto' : undefined }}>
                  {!out && chat.type === 'group' && <span className={s.sender}>{people[m.senderId]?.name}</span>}
                  {/* A div (not a button): bubbles contain their own buttons (poll options, play, contact). */}
                  <div
                    className={`${s.bubble} ${m.deleted ? s.gone : ''}`} role="group" aria-label={m.deleted ? t('deleted_msg') : previewOf(m)}
                    tabIndex={selecting || m.deleted ? undefined : 0}
                    onClick={selecting ? undefined : open}
                    onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } }}
                  >
                    <MessageBody m={m} out={out} quoted={quoted} onOpenContact={(uid) => uid && nav(`/people/${uid}`)} />
                    <BubbleFooter m={m} out={out} />
                  </div>
                  {Object.keys(grouped).length > 0 && !m.deleted && (
                    <div className={s.reacts}>
                      {Object.entries(grouped).map(([e, n]) => (
                        <button key={e} type="button" className={s.react} aria-pressed={m.reactions.some((r) => r.userId === 'me' && r.emoji === e)} onClick={() => void store.react(chatId, m.id, e)}>{e}{n > 1 && <small>{n}</small>}</button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {typing && <div className={s.typingDot}>{t('typing')}</div>}
        <div ref={endRef} />
      </div>

      {peer?.blocked ? (
        <div className={s.composerWrap} style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
          <span className="muted">{t('blocked_banner')}</span>
          <button type="button" className="btn ghost" onClick={() => void useSafety.getState().unblock(peer.id)}>{t('unblock')}</button>
        </div>
      ) : <Composer chat={chat} canSend={canSend} />}

      {menuMsg && (
        <ActionSheet
          onClose={() => setMenuMsg(null)}
          header={
            <div className={s.reactRow}>
              {QUICK.map((e) => <button key={e} type="button" aria-label={`${t('react')} ${e}`} aria-pressed={menuMsg.reactions.some((r) => r.userId === 'me' && r.emoji === e)} onClick={() => { void store.react(chatId, menuMsg.id, e); setMenuMsg(null); }}>{e}</button>)}
            </div>
          }
          actions={[
            { icon: 'reply', label: t('reply'), onClick: () => store.setReply(chatId, menuMsg) },
            { icon: 'forward', label: t('forward'), onClick: () => setForwardIds([menuMsg.id]) },
            ...(menuMsg.text ? [{ icon: 'copy' as const, label: t('copy'), onClick: () => { void navigator.clipboard?.writeText(menuMsg.text); toast(t('copied')); } }] : []),
            ...(menuMsg.senderId === 'me' && menuMsg.kind === 'text' && menuMsg.status !== 'pending' ? [{ icon: 'edit' as const, label: t('edit_message'), onClick: () => store.setEditing(chatId, menuMsg) }] : []),
            { icon: 'pin', label: menuMsg.pinned ? t('unpin_message') : t('pin_message'), onClick: () => void store.pinMessage(chatId, menuMsg.id) },
            { icon: 'checkSquare', label: t('select'), onClick: () => { setSelecting(true); setSel([menuMsg.id]); } },
            ...(menuMsg.senderId !== 'me' ? [{ icon: 'flag' as const, label: t('report'), onClick: () => setReportMsg(menuMsg) }] : []),
            { icon: 'trash', label: t('delete'), danger: true, onClick: () => setConfirmDel([menuMsg.id]) },
          ]}
        />
      )}
      {menu && (
        <ActionSheet
          onClose={() => setMenu(false)}
          actions={[
            { icon: 'search', label: t('search_in_chat'), onClick: () => setSearch('') },
            { icon: 'checkSquare', label: t('select'), onClick: () => setSelecting(true) },
            { icon: 'pin', label: chat.pinned ? t('unpin') : t('pin'), onClick: () => void store.togglePin(chatId) },
            { icon: chat.muted ? 'bell' : 'bellOff', label: chat.muted ? t('unmute') : t('mute'), onClick: () => void store.toggleMute(chatId) },
            { icon: 'archive', label: chat.archived ? t('unarchive') : t('archive'), onClick: () => { void store.toggleArchive(chatId); nav('/chats'); } },
            { icon: 'info', label: chat.type === 'group' ? t('group_info') : t('view_profile'), onClick: () => nav(chat.type === 'group' ? `/chats/${chat.id}/info` : `/people/${peerId}`) },
          ]}
        />
      )}

      {confirmDel && (
        <Dialog
          title={t('delete_msgs_title')} onClose={() => setConfirmDel(null)}
          actions={<>
            <button type="button" className="btn ghost" onClick={() => setConfirmDel(null)}>{t('cancel')}</button>
            <button type="button" className="btn ghost" onClick={() => { void store.deleteForMe(chatId, confirmDel); exitSel(); setConfirmDel(null); toast(t('msg_deleted_me')); }}>{t('delete_for_me')}</button>
            {allMine(confirmDel.map((id) => byId.get(id)!).filter(Boolean)) && (
              <button type="button" className="btn danger" onClick={() => { void store.deleteForEveryone(chatId, confirmDel); exitSel(); setConfirmDel(null); toast(t('msg_deleted_all')); }}>{t('delete_for_all')}</button>
            )}
          </>}
        ><p className="muted">{t('delete_msgs_body')}</p></Dialog>
      )}
      {forwardIds && (
        <ForwardSheet
          fromChatId={chatId} count={forwardIds.length} onClose={() => setForwardIds(null)}
          onForward={(to) => { void store.forward(forwardIds, chatId, to).then(() => toast(t('forwarded_toast'))); setForwardIds(null); exitSel(); }}
        />
      )}
      {reportMsg && <ReportDialog userId={reportMsg.senderId} messageId={reportMsg.id} onClose={() => setReportMsg(null)} />}
    </div>
  );
}

function highlight(text: string, q: string) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0 || !q) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

import { ReportDialog } from '../people/ReportDialog';
void ConfirmDialog;
