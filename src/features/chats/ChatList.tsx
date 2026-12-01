import { useEffect, useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ActionSheet, Avatar, Badge, EmptyState, ErrorState, FullSheet, IconButton, NotificationBell, PageHeader, Skeleton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { previewOf, sortChats, useChat, useDrafts } from '@/store/chat';
import { usePeople } from '@/store/people';
import { useSafety } from '@/store/safety';
import { useUi } from '@/store/ui';
import { listStamp } from '@/lib/format';
import { services } from '@/services';
import { useT } from '@/i18n';
import type { Chat, Message } from '@/types';
import { PeoplePicker } from './PeoplePicker';
import { NewGroupSheet } from './NewGroupSheet';
import s from './chats.module.css';

export function ChatList() {
  const t = useT();
  const nav = useNavigate();
  const toast = useUi((u) => u.toast);
  const chats = useChat((c) => c.chats);
  const loaded = useChat((c) => c.loaded);
  const loadError = useChat((c) => c.loadError);
  const { togglePin, toggleMute, toggleArchive, loadChats, ensureDirect } = useChat.getState();
  const drafts = useDrafts((d) => d.drafts);
  const requests = useSafety((r) => r.requests);
  const loadSafety = useSafety((r) => r.load);
  const people = usePeople((p) => p.byId);
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState<Chat | null>(null);
  const [create, setCreate] = useState(false);
  const [sheet, setSheet] = useState<null | 'chat' | 'group'>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [hits, setHits] = useState<Message[]>([]);

  useEffect(() => { void loadSafety(); }, [loadSafety]);
  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    const h = setTimeout(() => { void services.chat.searchMessages(q).then(setHits); }, 200);
    return () => clearTimeout(h);
  }, [q]);

  const list = useMemo(
    () => sortChats(chats).filter((c) => !!c.archived === showArchived && c.title.toLowerCase().includes(q.trim().toLowerCase())),
    [chats, q, showArchived],
  );
  const archivedCount = chats.filter((c) => c.archived).length;
  const titleOf = (id: string) => chats.find((c) => c.id === id)?.title ?? '';

  async function startChat(userId: string) {
    try { const id = await ensureDirect(userId); setSheet(null); nav(`/chats/${id}`); }
    catch (e) { toast(e instanceof Error ? e.message : t('error_generic')); }
  }

  return (
    <>
      <PageHeader title={showArchived ? t('archived_chats') : t('chats_title')}>
        {!showArchived && <IconButton icon="plus" label={t('new_chat')} onClick={() => setCreate(true)} />}
        {showArchived ? <IconButton icon="x" label={t('close')} onClick={() => setShowArchived(false)} /> : <NotificationBell />}
      </PageHeader>
      <div className={s.searchWrap}>
        <input className="input" type="search" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('search')} />
      </div>

      {!showArchived && !q && requests.length > 0 && (
        <NavLink to="/people/requests" className={s.row}>
          <span style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--surface-2)', display: 'grid', placeItems: 'center' }}><Icon name="userPlus" /></span>
          <span className={s.rowMain}><span className={s.rowTitle}>{t('message_requests')}</span></span>
          <Badge count={requests.length} />
        </NavLink>
      )}
      {!showArchived && !q && archivedCount > 0 && (
        <button type="button" className={s.row} style={{ width: '100%' }} onClick={() => setShowArchived(true)}>
          <span style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--surface-2)', display: 'grid', placeItems: 'center' }}><Icon name="archive" /></span>
          <span className={s.rowMain}><span className={s.rowTitle}>{t('show_archived')}</span></span><span className="muted">{archivedCount}</span>
        </button>
      )}

      {!loaded && <Skeleton rows={7} />}
      {loaded && loadError && <ErrorState text={t('load_failed')} onRetry={() => void loadChats()} />}
      {loaded && !loadError && list.length === 0 && hits.length === 0 ? <EmptyState icon="chat" text={q ? t('no_results') : t('chats_empty')} /> : null}

      <ul>
        {list.map((c) => {
          const peerId = c.type === 'direct' ? c.memberIds.find((id) => id !== 'me') : undefined;
          const last = c.lastMessage;
          const draft = drafts[c.id];
          const preview = !last ? '' : `${last.senderId === 'me' ? `${t('you')}: ` : c.type === 'group' ? `${people[last.senderId]?.name?.split(' ')[0] ?? ''}: ` : ''}${previewOf(last)}`;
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
                    <span className={s.preview}>{draft ? <><span className={s.draftTag}>{t('draft')}: </span>{draft}</> : preview}</span>
                    <span className={s.meta}>
                      {c.pinned && <Icon name="pin" size={14} />}
                      {c.muted && <Icon name="bellOff" size={14} />}
                      <Badge count={c.unread} />
                    </span>
                  </span>
                </span>
              </NavLink>
              <IconButton icon="more" label={t('chat_options')} onClick={() => setMenu(c)} />
            </li>
          );
        })}
      </ul>

      {hits.length > 0 && (
        <>
          <div style={{ padding: '12px 14px 4px', fontWeight: 700 }}>{t('search_messages')}</div>
          {hits.map((m) => (
            <button key={m.id} type="button" className={s.hit} onClick={() => nav(`/chats/${m.chatId}`)}>
              <small>{titleOf(m.chatId)} · {listStamp(m.createdAt)}</small>
              <div>{m.text || m.attachment?.name}</div>
            </button>
          ))}
        </>
      )}

      {menu && (
        <ActionSheet
          onClose={() => setMenu(null)}
          actions={[
            { icon: 'pin', label: menu.pinned ? t('unpin') : t('pin'), onClick: () => void togglePin(menu.id) },
            { icon: menu.muted ? 'bell' : 'bellOff', label: menu.muted ? t('unmute') : t('mute'), onClick: () => void toggleMute(menu.id) },
            { icon: 'archive', label: menu.archived ? t('unarchive') : t('archive'), onClick: () => void toggleArchive(menu.id) },
          ]}
        />
      )}
      {create && (
        <ActionSheet
          onClose={() => setCreate(false)}
          actions={[
            { icon: 'chat', label: t('new_chat'), onClick: () => setSheet('chat') },
            { icon: 'users', label: t('new_group'), onClick: () => setSheet('group') },
          ]}
        />
      )}
      {sheet === 'chat' && (
        <FullSheet title={t('new_chat')} onClose={() => setSheet(null)}>
          <PeoplePicker selected={[]} multi={false} onToggle={(u) => void startChat(u.id)} />
        </FullSheet>
      )}
      {sheet === 'group' && <NewGroupSheet onClose={() => setSheet(null)} />}
    </>
  );
}
