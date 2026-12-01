import { useEffect, useState } from 'react';
import { Avatar, EmptyState, PageHeader } from '@/components/ui';
import { useSafety } from '@/store/safety';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import l from '@/layout/layout.module.css';

export function BlockedPage() {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const blocked = useSafety((s) => s.blocked);
  const load = useSafety((s) => s.load);
  const unblock = useSafety((s) => s.unblock);
  const [ready, setReady] = useState(false);
  useEffect(() => { void load().finally(() => setReady(true)); }, [load]);
  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('blocked_users')} back="/settings" />
        {ready && blocked.length === 0 && <EmptyState icon="ban" text={t('blocked_empty')} />}
        {blocked.map((u) => (
          <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--surface)', borderBottom: '1px solid var(--line)' }}>
            <Avatar id={u.id} name={u.name} src={u.avatarUrl} />
            <span style={{ flex: 1, display: 'grid' }}><strong>{u.name}</strong><small className="muted">@{u.username}</small></span>
            <button type="button" className="btn ghost" style={{ minHeight: 38 }} onClick={() => { void unblock(u.id); toast(t('unblocked_toast')); }}>{t('unblock')}</button>
          </div>
        ))}
      </div>
    </div>
  );
}
