import { useNavigate } from 'react-router-dom';
import { EmptyState, PageHeader } from '@/components/ui';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useNotifications } from '@/store/notifications';
import { useUi } from '@/store/ui';
import { listStamp } from '@/lib/format';
import { useT } from '@/i18n';
import type { NotificationType } from '@/types';
import s from './notifications.module.css';
import l from '@/layout/layout.module.css';

const icons: Record<NotificationType, IconName> = { message: 'chat', call: 'phone', system: 'info' };

export function NotificationsPage() {
  const t = useT();
  const nav = useNavigate();
  const items = useNotifications((n) => n.items);
  const freshIds = useNotifications((n) => n.freshIds);
  const clearAll = useNotifications((n) => n.clearAll);
  const toast = useUi((u) => u.toast);

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('notifications')} back="/chats">
          {items.length > 0 && (
            <button className="btn ghost" style={{ minHeight: 36, padding: '0 14px', fontSize: 14 }}
              onClick={() => { clearAll(); toast(t('notif_cleared')); }}>
              {t('clear_notifications')}
            </button>
          )}
        </PageHeader>
        {items.length === 0 && <EmptyState icon="bell" text={t('notif_empty')} />}
        <ul>
          {items.map((n) => (
            <li key={n.id}>
              <button type="button" className={`${s.item} ${freshIds.includes(n.id) ? s.fresh : ''}`} onClick={() => n.link && nav(n.link)}>
                <span className={s.icon}><Icon name={icons[n.type]} size={20} /></span>
                <span className={s.body}>
                  <strong>{n.title}</strong>
                  <span>{n.body}</span>
                </span>
                <span className={s.time}>{listStamp(n.createdAt)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
