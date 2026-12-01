import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Chip, EmptyState, ErrorState, NotificationBell, PageHeader, Row, Skeleton, Tabs } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { services } from '@/services';
import { useSafety } from '@/store/safety';
import { useT } from '@/i18n';
import type { User } from '@/types';
import l from '@/layout/layout.module.css';

type Tab = 'all' | 'discover';

export function PeoplePage() {
  const t = useT();
  const nav = useNavigate();
  const requests = useSafety((r) => r.requests);
  const loadSafety = useSafety((r) => r.load);
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [list, setList] = useState<User[] | null>(null);
  const [err, setErr] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => { void loadSafety(); }, [loadSafety]);
  useEffect(() => {
    let live = true;
    setErr(false); setList(null);
    const h = setTimeout(() => {
      const p = tab === 'discover' ? services.people.discover() : services.people.search(q);
      p.then((r) => { if (live) setList(tab === 'discover' ? r.filter((u) => !q || u.name.toLowerCase().includes(q.toLowerCase()) || u.username.includes(q.toLowerCase())) : r); })
        .catch(() => live && setErr(true));
    }, 180);
    return () => { live = false; clearTimeout(h); };
  }, [q, tab, tick]);

  async function toggleContact(u: User) {
    await services.people.addContact(u.id, !u.isContact);
    setTick((x) => x + 1);
  }

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('people_title')}><NotificationBell /></PageHeader>
        <Tabs<Tab> value={tab} onChange={setTab} options={[{ value: 'all', label: t('people_directory') }, { value: 'discover', label: t('people_discover') }]} />
        <div style={{ padding: '10px 14px', background: 'var(--surface)' }}>
          <input className="input" type="search" placeholder={t('people_search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('people_search')} />
        </div>
        <Row icon="userPlus" title={t('message_requests')} right={requests.length ? <Chip>{requests.length}</Chip> : undefined} onClick={() => nav('/people/requests')} />
        {tab === 'discover' && <p className="muted" style={{ padding: '10px 16px', fontSize: 13 }}>{t('people_discover_hint')}</p>}
        {err && <ErrorState text={t('load_failed')} onRetry={() => setTick((x) => x + 1)} />}
        {!list && !err && <Skeleton rows={6} />}
        {list && list.length === 0 && <EmptyState icon="users" text={t('no_results')} />}
        <ul>
          {list?.map((u) => (
            <li key={u.id} style={{ display: 'flex', alignItems: 'center', background: 'var(--surface)', borderBottom: '1px solid var(--line)' }}>
              <button type="button" style={{ flex: 1, minWidth: 0, display: 'flex', gap: 12, alignItems: 'center', padding: '12px 14px', textAlign: 'left' }} onClick={() => nav(`/people/${u.id}`)}>
                <Avatar id={u.id} name={u.name} src={u.avatarUrl} online={u.online} />
                <span style={{ display: 'grid', minWidth: 0 }}>
                  <strong>{u.name} {u.accountType === 'private' && <Icon name="lock" size={14} />}</strong>
                  <small className="muted">@{u.username}</small>
                </span>
              </button>
              <button type="button" className="btn ghost" style={{ marginRight: 12, minHeight: 38, padding: '0 14px' }} onClick={() => void toggleContact(u)}>
                {u.isContact ? t('contact_remove') : t('contact_add')}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
