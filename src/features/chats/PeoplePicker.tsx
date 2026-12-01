import { useEffect, useMemo, useState } from 'react';
import { Avatar, ErrorState, Skeleton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { services } from '@/services';
import { useT } from '@/i18n';
import type { User } from '@/types';
import s from './chats.module.css';

/** Reusable searchable list of people. `multi` allows selecting several. */
export function PeoplePicker({ selected, onToggle, exclude = [], multi = true }: {
  selected: string[]; onToggle(u: User): void; exclude?: string[]; multi?: boolean;
}) {
  const t = useT();
  const [users, setUsers] = useState<User[] | null>(null);
  const [err, setErr] = useState(false);
  const [q, setQ] = useState('');
  const load = () => { setErr(false); services.people.directory().then(setUsers).catch(() => setErr(true)); };
  useEffect(load, []);
  const list = useMemo(
    () => (users ?? []).filter((u) => !exclude.includes(u.id) && (u.name.toLowerCase().includes(q.toLowerCase()) || u.username.includes(q.toLowerCase()))),
    [users, q, exclude],
  );
  void multi;
  return (
    <div>
      <div className={s.searchWrap} style={{ top: 0 }}>
        <input className="input" type="search" placeholder={t('people_search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('search')} />
      </div>
      {err && <ErrorState text={t('load_failed')} onRetry={load} />}
      {!users && !err && <Skeleton rows={5} />}
      {users && list.length === 0 && <p className="muted" style={{ padding: 24, textAlign: 'center' }}>{t('no_results')}</p>}
      {list.map((u) => (
        <button key={u.id} type="button" className={s.pickRow} aria-pressed={selected.includes(u.id)} onClick={() => onToggle(u)}>
          <Avatar id={u.id} name={u.name} src={u.avatarUrl} size={40} online={u.online} />
          <span style={{ display: 'grid' }}><strong>{u.name}</strong><small className="muted">@{u.username}</small></span>
          <span className={s.check} data-on={selected.includes(u.id)}><Icon name="check" size={14} /></span>
        </button>
      ))}
    </div>
  );
}
