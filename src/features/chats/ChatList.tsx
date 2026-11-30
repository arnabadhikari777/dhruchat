import { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ActionSheet, Avatar, Badge, EmptyState, IconButton, NotificationBell, PageHeader } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { sortChats, useChat } from '@/store/chat';
import { usePeople } from '@/store/people';
import { listStamp } from '@/lib/format';
import { useT } from '@/i18n';
import type { Chat } from '@/types';
import s from './chats.module.css';

export function ChatList() {
  const t = useT();
  const chats = useChat((c) => c.chats);
  const loaded = useChat((c) => c.loaded);
  const { togglePin, toggleMute } = useChat.getState();
  const people = usePeople((p) => p.byId);
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState<Chat | null>(null);

  const list = useMemo(
    () => sortChats(chats).filter((c) => c.title.toLowerCase().includes(q.trim().toLowerCase())),
    [chats, q],
  );

  return (
    <>
      <PageHeader title={t('chats_title')}><NotificationBell /></PageHeader>
      <div className={s.searchWrap}>
        <input className="input" type="search" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('search')} />
      </div>
      {loaded && list.length === 0 ? <EmptyState icon="chat" text={t('chats_empty')} /> : null}
      <ul>
        {list.map((c) => {
          const peerId = c.type === 'direct' ? c.memberIds.find((id) => id !== 'me') : undefined;
          const last = c.lastMessage;
          const preview = !last ? '' : last.deleted ? t('deleted_msg') : `${last.senderId === 'me' ? 'You: ' : ''}${last.text}`;
          return (
            <li key={c.id} style={{ display: 'flex', alignItems: 'center' }}>
              <NavLink to={`/chats/${c.id}`} className={s.row} style={{ flex: 1, minWidth: 0 }}>
                <Avatar id={c.id} name={c.title} src={c.avatarUrl} online={peerId ? people[peerId]?.online : false} />
                <span className={s.rowMain}>
                  <span className={s.rowTop}>
                    <span className={s.rowTitle}>{c.title}</span>
                    {last && <span className={s.stamp}>{listStamp(last.createdAt)}</span>}
                  </span>
                  <span className={s.rowBottom}>
                    <span className={s.preview}>{preview}</span>
                    <span className={s.meta}>
                      {c.pinned && <Icon name="pin" size={14} />}
                      {c.muted && <Icon name="bellOff" size={14} />}
                      <Badge count={c.unread} />
                    </span>
                  </span>
                </span>
              </NavLink>
              <IconButton icon="more" label="Chat options" onClick={() => setMenu(c)} />
            </li>
          );
        })}
      </ul>
      {menu && (
        <ActionSheet
          onClose={() => setMenu(null)}
          actions={[
            { icon: 'pin', label: menu.pinned ? t('unpin') : t('pin'), onClick: () => void togglePin(menu.id) },
            { icon: menu.muted ? 'bell' : 'bellOff', label: menu.muted ? t('unmute') : t('mute'), onClick: () => void toggleMute(menu.id) },
          ]}
        />
      )}
    </>
  );
}
