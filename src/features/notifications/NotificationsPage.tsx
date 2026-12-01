import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog, EmptyState, IconButton, PageHeader, Tabs } from '@/components/ui';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useNotifications } from '@/store/notifications';
import { useUi } from '@/store/ui';
import { listStamp } from '@/lib/format';
import { useT, type TKey } from '@/i18n';
import type { NotificationType } from '@/types';
import s from './notifications.module.css';
import l from '@/layout/layout.module.css';

const icons: Record<NotificationType, IconName> = { message: 'chat', group: 'users', call: 'phone', missed_call: 'callIn', request: 'userPlus', story: 'image', system: 'info' };

type Cat = 'all' | 'messages' | 'calls' | 'social' | 'system';
const CATS: { v: Cat; k: TKey; types?: NotificationType[] }[] = [
  { v: 'all', k: 'cat_all' },
  { v: 'messages', k: 'cat_messages', types: ['message', 'group'] },
  { v: 'calls', k: 'cat_calls', types: ['call', 'missed_call'] },
  { v: 'social', k: 'cat_social', types: ['request', 'story'] },
  { v: 'system', k: 'cat_system', types: ['system'] },
];

export function NotificationsPage() {
  const t = useT();
  const nav = useNavigate();
  const items = useNotifications((n) => n.items);
  const freshIds = useNotifications((n) => n.freshIds);
  const { clearAll, remove, markRead } = useNotifications.getState();
  const toast = useUi((u) => u.toast);
  const [cat, setCat] = useState<Cat>('all');
  const [confirm, setConfirm] = useState(false);
  const types = CATS.find((c) => c.v === cat)?.types;
  const list = types ? items.filter((n) => types.includes(n.type)) : items;

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('notifications')} back="/chats">
          <IconButton icon="sliders" label={t('notif_prefs')} onClick={() => nav('/settings/notifications')} />
          {items.length > 0 && (
            <button className="btn ghost" style={{ minHeight: 36, padding: '0 14px', fontSize: 14 }} onClick={() => setConfirm(true)}>
              {t('clear_notifications')}
            </button>
          )}
        </PageHeader>
        <Tabs<Cat> value={cat} onChange={setCat} options={CATS.map((c) => ({ value: c.v, label: t(c.k) }))} />
        {list.length === 0 && <EmptyState icon="bell" text={t('notif_empty')} />}
        <ul>
          {list.map((n) => (
            <li key={n.id} style={{ display: 'flex', alignItems: 'center', background: 'var(--surface)', borderBottom: '1px solid var(--line)' }}>
              <button type="button" className={`${s.item} ${freshIds.includes(n.id) ? s.fresh : ''}`} style={{ flex: 1, borderBottom: 0 }}
                onClick={() => { markRead(n.id); if (n.link) nav(n.link); }}>
                <span className={s.icon}><Icon name={icons[n.type]} size={20} /></span>
                <span className={s.body}>
                  <strong>{n.title}</strong>
                  <span>{n.body}</span>
                </span>
                <span className={s.time}>{listStamp(n.createdAt)}</span>
              </button>
              <IconButton icon="x" label={t('notif_dismiss')} onClick={() => remove(n.id)} />
            </li>
          ))}
        </ul>
      </div>
      {confirm && <ConfirmDialog title={t('clear_notifications')} body={t('notif_clear_body')} danger confirmLabel={t('clear_notifications')} cancelLabel={t('cancel')} onClose={() => setConfirm(false)} onConfirm={() => { clearAll(); toast(t('notif_cleared')); }} />}
    </div>
  );
}
