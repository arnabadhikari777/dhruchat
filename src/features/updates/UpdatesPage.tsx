import { useEffect, useState } from 'react';
import { EmptyState, PageHeader } from '@/components/ui';
import { services } from '@/services';
import { listStamp } from '@/lib/format';
import { useT } from '@/i18n';
import type { Announcement } from '@/types';
import l from '@/layout/layout.module.css';

export function UpdatesPage() {
  const t = useT();
  const [list, setList] = useState<Announcement[]>([]);
  useEffect(() => { void services.updates.list().then(setList); }, []);
  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('whats_new')} back="/settings" />
        {list.length === 0 && <EmptyState icon="info" text={t('notif_empty')} />}
        {list.map((a) => (
          <article key={a.id} style={{ margin: 12, padding: 16, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-md)' }}>
            <h2 style={{ fontSize: 18 }}>{a.title}</h2>
            <p className="muted" style={{ fontSize: 13, margin: '2px 0 8px' }}>{listStamp(a.createdAt)}</p>
            <p>{a.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
