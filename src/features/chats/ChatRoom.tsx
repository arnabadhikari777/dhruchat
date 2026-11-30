import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionSheet, Avatar, IconButton } from '@/components/ui';
import { useChat } from '@/store/chat';
import { usePeople } from '@/store/people';
import { useCalls } from '@/store/calls';
import { useUi } from '@/store/ui';
import { dayLabel, timeOf } from '@/lib/format';
import { useT } from '@/i18n';
import type { Message } from '@/types';
import { Composer } from './Composer';
import { Ticks } from './Ticks';
import s from './chats.module.css';

function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const up = () => setOn(true), down = () => setOn(false);
    window.addEventListener('online', up); window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  return on;
}

export function ChatRoom() {
  const { chatId = '' } = useParams();
  const t = useT();
  const nav = useNavigate();
  const online = useOnline();
  const toast = useUi((u) => u.toast);
  const chat = useChat((c) => c.chats.find((x) => x.id === chatId));
  const messages = useChat((c) => c.messages[chatId]);
  const typing = useChat((c) => c.typing[chatId]);
  const { openChat, closeChat, deleteMessage, setReply, togglePin, toggleMute } = useChat.getState();
  const people = usePeople((p) => p.byId);
  const startCall = useCalls((c) => c.start);
  const [selected, setSelected] = useState<Message | null>(null);
  const [menu, setMenu] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void openChat(chatId);
    return () => closeChat();
  }, [chatId, openChat, closeChat]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [messages?.length, typing]);

  const peerId = chat?.type === 'direct' ? chat.memberIds.find((id) => id !== 'me') : undefined;
  const peer = peerId ? people[peerId] : undefined;
  const byId = useMemo(() => new Map((messages ?? []).map((m) => [m.id, m])), [messages]);

  if (!chat) return null;

  const status = typing ? t('typing')
    : chat.type === 'group' ? `${chat.memberIds.length} members`
    : peer?.online ? t('online')
    : peer?.lastSeen ? `${t('last_seen')} ${timeOf(peer.lastSeen)}` : '';

  let lastDay = '';
  return (
    <div className={s.room}>
      <header className={s.roomHead}>
        <span className={s.hideDesktop}><IconButton icon="back" label={t('back')} onClick={() => nav('/chats')} /></span>
        <div className={s.who}>
          <Avatar id={chat.id} name={chat.title} src={chat.avatarUrl} size={40} online={peer?.online} />
          <div>
            <div className={s.name}>{chat.title}</div>
            <div className={s.sub}>{status}</div>
          </div>
        </div>
        {peerId && <IconButton icon="phone" label={t('voice_call')} onClick={() => void startCall(peerId, 'voice')} />}
        {peerId && <IconButton icon="video" label={t('video_call')} onClick={() => void startCall(peerId, 'video')} />}
        <IconButton icon="more" label="Chat options" onClick={() => setMenu(true)} />
      </header>

      <div className={s.scroll}>
        {!online && <div className={s.offline}>{t('offline')}</div>}
        {(messages ?? []).map((m) => {
          const label = dayLabel(m.createdAt);
          const showDay = label !== lastDay; lastDay = label;
          const out = m.senderId === 'me';
          const quoted = m.replyToId ? byId.get(m.replyToId) : undefined;
          return (
            <div key={m.id} style={{ display: 'contents' }}>
              {showDay && <div className={s.day}>{label}</div>}
              <div className={`${s.msg} ${out ? s.out : s.in}`}>
                {!out && chat.type === 'group' && <span className={s.sender}>{people[m.senderId]?.name}</span>}
                <button type="button" className={`${s.bubble} ${m.deleted ? s.gone : ''}`} onClick={() => !m.deleted && setSelected(m)}>
                  {quoted && <div className={s.quote}>{quoted.deleted ? t('deleted_msg') : quoted.text}</div>}
                  {m.deleted ? t('deleted_msg') : m.text}
                  <span className={s.foot}>{timeOf(m.createdAt)}{out && <Ticks status={m.status} />}</span>
                </button>
                {m.status === 'failed' && <span className={s.failed}>Not sent</span>}
              </div>
            </div>
          );
        })}
        {typing && <div className={s.typingDot}>{t('typing')}</div>}
        <div ref={endRef} />
      </div>

      <Composer chatId={chatId} />

      {selected && (
        <ActionSheet
          onClose={() => setSelected(null)}
          actions={[
            { icon: 'reply', label: t('reply'), onClick: () => setReply(chatId, selected) },
            { icon: 'copy', label: t('copy'), onClick: () => { void navigator.clipboard?.writeText(selected.text); toast(t('copy')); } },
            ...(selected.senderId === 'me' ? [{ icon: 'trash' as const, label: t('delete'), danger: true, onClick: () => void deleteMessage(chatId, selected.id) }] : []),
          ]}
        />
      )}
      {menu && (
        <ActionSheet
          onClose={() => setMenu(false)}
          actions={[
            { icon: 'pin', label: chat.pinned ? t('unpin') : t('pin'), onClick: () => void togglePin(chatId) },
            { icon: chat.muted ? 'bell' : 'bellOff', label: chat.muted ? t('unmute') : t('mute'), onClick: () => void toggleMute(chatId) },
          ]}
        />
      )}
    </div>
  );
}
