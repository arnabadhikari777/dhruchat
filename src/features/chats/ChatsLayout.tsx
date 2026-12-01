import { Outlet, useMatch } from 'react-router-dom';
import { ChatList } from './ChatList';
import { EmptyState } from '@/components/ui';
import { useT } from '@/i18n';
import s from '@/layout/layout.module.css';

export function ChatsLayout() {
  const open = !!useMatch({ path: '/chats/:chatId', end: false });
  return (
    <div className={s.split} data-open={open}>
      <section className={s.list}><ChatList /></section>
      <section className={s.pane}><Outlet /></section>
    </div>
  );
}

export function ChatsIndex() {
  const t = useT();
  return <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}><EmptyState icon="chat" text={t('select_chat')} /></div>;
}
