import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, EmptyState, NotificationBell, PageHeader } from '@/components/ui';
import { services } from '@/services';
import { usePeople } from '@/store/people';
import { useT } from '@/i18n';
import type { User } from '@/types';
import l from '@/layout/layout.module.css';
import s from '@/features/calls/calls.module.css';

export function PeoplePage() {
  const t = useT();
  const [q, setQ] = useState('');
  const [list, setList] = useState<User[]>([]);
  const setUser = usePeople((p) => p.set);

  useEffect(() => {
    let live = true;
    const id = setTimeout(async () => {
      const res = await services.people.search(q);
      if (live) { setList(res); res.forEach(setUser); }
    }, 200);
    return () => { live = false; clearTimeout(id); };
  }, [q, setUser]);

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('people_title')}><NotificationBell /></PageHeader>
        <div style={{ padding: 14 }}>
          <input className="input" type="search" placeholder={t('people_search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('people_search')} />
        </div>
        {list.length === 0 && <EmptyState icon="users" text={t('no_results')} />}
        <ul>
          {list.map((u) => (
            <li key={u.id}>
              <Link to={`/people/${u.id}`} className={s.item} style={{ color: 'inherit' }}>
                <Avatar id={u.id} name={u.name} src={u.avatarUrl} online={u.online} />
                <span className={s.main}><strong>{u.name}</strong><span className={s.sub}>@{u.username}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
