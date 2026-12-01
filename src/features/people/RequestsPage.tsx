import { useEffect } from 'react';
import { Avatar, EmptyState, PageHeader } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useSafety } from '@/store/safety';
import { usePeople } from '@/store/people';
import { useNavigate } from 'react-router-dom';
import { listStamp } from '@/lib/format';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import l from '@/layout/layout.module.css';

/** Privacy rule: the request text is NEVER rendered here. It only becomes a message after Accept. */
export function RequestsPage() {
  const t = useT();
  const nav = useNavigate();
  const toast = useUi((u) => u.toast);
  const requests = useSafety((s) => s.requests);
  const respond = useSafety((s) => s.respond);
  const load = useSafety((s) => s.load);
  const people = usePeople((p) => p.byId);
  useEffect(() => { void load(); }, [load]);
  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('message_requests')} back="/people" />
        <p className="muted" style={{ padding: '10px 16px', fontSize: 13 }}><Icon name="lock" size={13} /> {t('request_preview_hidden')}</p>
        {requests.length === 0 && <EmptyState icon="userPlus" text={t('requests_empty')} />}
        {requests.map((r) => {
          const u = people[r.fromUserId];
          if (!u) return null;
          return (
            <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--surface)', borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => nav(`/people/${u.id}`)} aria-label={u.name}><Avatar id={u.id} name={u.name} src={u.avatarUrl} /></button>
              <span style={{ flex: 1, display: 'grid', minWidth: 120 }}><strong>{u.name}</strong><small className="muted">{u.accountType === 'private' ? t('account_private') : t('account_public')} · {listStamp(r.createdAt)}</small></span>
              <button type="button" className="btn ghost" style={{ minHeight: 38 }} onClick={() => { void respond(r.id, false); toast(t('request_rejected')); }}>{t('reject')}</button>
              <button type="button" className="btn" style={{ minHeight: 38 }} onClick={() => { void respond(r.id, true).then(() => nav('/chats')); toast(t('request_accepted')); }}>{t('accept')}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
