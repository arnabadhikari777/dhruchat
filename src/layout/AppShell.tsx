import { useEffect } from 'react';
import { NavLink, Outlet, useMatch } from 'react-router-dom';
import { Icon, StarMark, type IconName } from '@/components/ui/Icon';
import { Toasts, Badge } from '@/components/ui';
import { CallOverlay } from '@/features/calls/CallOverlay';
import { startRealtime } from '@/store/realtime';
import { useChat } from '@/store/chat';
import { useNotifications } from '@/store/notifications';
import { useStories } from '@/store/stories';
import { useT, type TKey } from '@/i18n';
import s from './layout.module.css';

const items: { to: string; icon: IconName; label: TKey }[] = [
  { to: '/chats', icon: 'chat', label: 'nav_chats' },
  { to: '/updates', icon: 'image', label: 'nav_updates' },
  { to: '/calls', icon: 'phone', label: 'nav_calls' },
  { to: '/people', icon: 'users', label: 'nav_people' },
  { to: '/settings', icon: 'settings', label: 'nav_settings' },
];

export function AppShell() {
  const t = useT();
  const inRoom = !!useMatch({ path: '/chats/:chatId', end: false });
  const unreadChats = useChat((c) => c.chats.reduce((n, x) => n + (x.muted ? 0 : x.unread), 0));
  const loadChats = useChat((c) => c.loadChats);
  const loadNotifs = useNotifications((n) => n.load);

  useEffect(() => {
    void loadChats();
    void loadNotifs();
    void useStories.getState().load();
    return startRealtime();
  }, [loadChats, loadNotifs]);

  return (
    <div className={`${s.shell} ${inRoom ? s.noNav : ''}`}>
      <main className={s.main}><Outlet /></main>
      <nav className={s.nav} aria-label={t('nav_primary')}>
        <div className={s.brand}><StarMark /></div>
        {items.map((i) => (
          <NavLink key={i.to} to={i.to}>
            <Icon name={i.icon} />
            {t(i.label)}
            {i.to === '/chats' && unreadChats > 0 ? <span style={{ position: 'absolute', top: 6, left: '55%' }}><Badge count={unreadChats} /></span> : null}
          </NavLink>
        ))}
      </nav>
      <CallOverlay />
      <Toasts />
    </div>
  );
}
