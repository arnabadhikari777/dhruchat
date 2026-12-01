import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Avatar, Chip, ConfirmDialog, EmptyState, ErrorState, Skeleton, Switch, Tabs } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { services } from '@/services';
import { useUi } from '@/store/ui';
import { listStamp } from '@/lib/format';
import { useT } from '@/i18n';
import type { AdminLogEntry, AdminStats, Announcement, FeatureFlags, MediaItem, Report, User } from '@/types';
import s from './admin.module.css';

/** Small hook: load data from a service with loading/error/retry. */
function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState(false);
  const run = useCallback(() => { setErr(false); fn().then(setData).catch(() => setErr(true)); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(run, [run]);
  return { data, err, reload: run, set: setData };
}

function State({ err, retry, loading }: { err: boolean; retry(): void; loading: boolean }) {
  const t = useT();
  if (err) return <ErrorState text={t('load_failed')} onRetry={retry} />;
  return loading ? <Skeleton rows={4} /> : null;
}

/* ───── Overview + basic analytics ───── */
export function AdminOverview() {
  const t = useT();
  const { data, err, reload } = useLoad<AdminStats>(() => services.admin.stats());
  if (!data) return <State err={err} retry={reload} loading />;
  const max = Math.max(...data.series.map((x) => x.messages));
  const cards: [string, number][] = [[t('adm_total_users'), data.totalUsers], [t('adm_active_today'), data.activeToday], [t('adm_messages_today'), data.messagesToday], [t('adm_calls_today'), data.callsToday], [t('adm_open_reports'), data.openReports]];
  return (
    <>
      <div className={s.stats}>{cards.map(([l, v]) => <div key={l} className={s.stat}><b>{v.toLocaleString()}</b><span>{l}</span></div>)}</div>
      <section className="card">
        <h2 style={{ fontSize: 16 }}>{t('adm_messages_week')}</h2>
        <div className={s.chart} role="img" aria-label={t('adm_messages_week')}>
          {data.series.map((p) => <div key={p.label} className={s.col}><small>{(p.messages / 1000).toFixed(1)}k</small><i style={{ height: Math.max(4, Math.round((p.messages / max) * 104)) }} /><span>{p.label}</span></div>)}
        </div>
        <p className="muted" style={{ fontSize: 12 }}>{t('adm_mock_numbers')}</p>
      </section>
    </>
  );
}

/* ───── Users ───── */
const statusTone = (st?: string) => (st === 'active' ? 'ok' : st ? 'bad' : undefined) as 'ok' | 'bad' | undefined;
export function AdminUsers() {
  const t = useT();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const { data, err, reload } = useLoad(() => services.admin.users(q), [q]);
  return (
    <>
      <input className="input" type="search" placeholder={t('people_search')} aria-label={t('people_search')} value={q} onChange={(e) => setQ(e.target.value)} />
      {!data ? <State err={err} retry={reload} loading /> : data.length === 0 ? <EmptyState icon="users" text={t('no_results')} /> : (
        <div className={s.table}>
          {data.map((u) => (
            <button key={u.id} type="button" className={s.trow} style={{ width: '100%', textAlign: 'left' }} onClick={() => nav(`/admin/users/${u.id}`)}>
              <Avatar id={u.id} name={u.name} size={38} />
              <span className="grow"><strong>{u.name}</strong><small className="muted">@{u.username} · {u.accountType}</small></span>
              <Chip tone={statusTone(u.status)}>{t(`st_${u.status ?? 'active'}` as 'st_active')}</Chip>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function AdminUserDetail() {
  const { userId = '' } = useParams();
  const t = useT();
  const toast = useUi((u) => u.toast);
  const { data, err, reload } = useLoad(() => services.admin.users(), []);
  const [confirm, setConfirm] = useState<null | NonNullable<User['status']>>(null);
  const [reports, setReports] = useState<Report[]>([]);
  useEffect(() => { void services.admin.reports().then((r) => setReports(r.filter((x) => x.targetUserId === userId))); }, [userId]);
  const user = data?.find((u) => u.id === userId);
  if (!data) return <State err={err} retry={reload} loading />;
  if (!user) return <EmptyState icon="user" text={t('user_not_found')} />;
  const set = async (st: NonNullable<User['status']>) => { await services.admin.setUserStatus(user.id, st); toast(t('adm_updated')); reload(); };
  return (
    <>
      <Link to="/admin/users" className="muted">← {t('adm_users')}</Link>
      <section className="card" style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}><Avatar id={user.id} name={user.name} size={64} />
          <div><h2>{user.name}</h2><span className="muted">@{user.username}</span><div><Chip tone={statusTone(user.status)}>{t(`st_${user.status ?? 'active'}` as 'st_active')}</Chip></div></div></div>
        <p className="muted">{t('adm_joined')}: {user.joinedAt ? listStamp(user.joinedAt) : '—'} · {user.accountType}</p>
        <div className={s.actions}>
          {user.status !== 'active' && <button type="button" className="btn" onClick={() => void set('active')}>{t('adm_restore')}</button>}
          {user.status !== 'restricted' && <button type="button" className="btn ghost" onClick={() => setConfirm('restricted')}>{t('adm_restrict')}</button>}
          {user.status !== 'suspended' && <button type="button" className="btn danger" onClick={() => setConfirm('suspended')}>{t('adm_suspend')}</button>}
        </div>
        <p className="muted" style={{ fontSize: 13 }}>{t('adm_restrict_hint')}</p>
      </section>
      <h3>{t('adm_reports')} ({reports.length})</h3>
      {reports.length === 0 ? <p className="muted">{t('adm_no_reports')}</p> : <div className={s.table}>{reports.map((r) => <div key={r.id} className={s.trow}><span className="grow"><strong>{r.reason}</strong><small className="muted">{r.details}</small></span><Chip>{r.status}</Chip></div>)}</div>}
      {confirm && <ConfirmDialog title={`${confirm === 'suspended' ? t('adm_suspend') : t('adm_restrict')}: ${user.name}`} danger confirmLabel={t('confirm')} cancelLabel={t('cancel')} onClose={() => setConfirm(null)} onConfirm={() => void set(confirm)} />}
    </>
  );
}

/* ───── Reports ───── */
export function AdminReports() {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const [tab, setTab] = useState<'open' | 'all'>('open');
  const { data, err, reload } = useLoad<Report[]>(() => services.admin.reports());
  const users = useLoad<User[]>(() => services.admin.users());
  if (!data || !users.data) return <State err={err} retry={reload} loading />;
  const name = (id: string) => users.data?.find((u) => u.id === id)?.name ?? (id === 'me' ? t('you') : id);
  const list = data.filter((r) => tab === 'all' || r.status === 'open');
  const act = async (id: string, st: 'dismissed' | 'actioned') => { await services.admin.resolveReport(id, st); toast(t('adm_updated')); reload(); };
  return (
    <>
      <Tabs<'open' | 'all'> value={tab} onChange={setTab} options={[{ value: 'open', label: t('adm_open') }, { value: 'all', label: t('calls_filter_all') }]} />
      {list.length === 0 ? <EmptyState icon="flag" text={t('adm_no_reports')} /> : (
        <div className={s.table}>
          {list.map((r) => (
            <div key={r.id} className={s.trow}>
              <span className="grow"><strong>{name(r.targetUserId)} — {r.reason}</strong><small className="muted">{t('adm_reported_by')} {name(r.reporterId)} · {listStamp(r.createdAt)}</small>{r.details && <small>{r.details}</small>}</span>
              {r.status === 'open' ? (
                <span className={s.actions}>
                  <button type="button" className="btn ghost" onClick={() => void act(r.id, 'dismissed')}>{t('adm_dismiss')}</button>
                  <button type="button" className="btn danger" onClick={() => void act(r.id, 'actioned')}>{t('adm_take_action')}</button>
                </span>
              ) : <Chip tone={r.status === 'actioned' ? 'bad' : undefined}>{r.status}</Chip>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/* ───── Content moderation ───── */
export function AdminModeration() {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const { data, err, reload } = useLoad<MediaItem[]>(() => services.admin.media());
  const [del, setDel] = useState<MediaItem | null>(null);
  if (!data) return <State err={err} retry={reload} loading />;
  return (
    <>
      <p className="muted">{t('adm_mod_hint')}</p>
      {data.length === 0 ? <EmptyState icon="shield" text={t('adm_mod_empty')} /> : (
        <div className={s.table}>
          {data.map((m) => (
            <div key={m.id} className={s.trow}>
              <Icon name={m.kind === 'image' ? 'image' : m.kind === 'video' ? 'video' : 'file'} />
              <span className="grow"><strong>{m.name}</strong><small className="muted">{m.ownerId} · {listStamp(m.createdAt)}</small></span>
              {m.flagged && <Chip tone="bad">{t('adm_flagged')}</Chip>}
              <button type="button" className="btn danger" style={{ minHeight: 36 }} onClick={() => setDel(m)}>{t('remove')}</button>
            </div>
          ))}
        </div>
      )}
      {del && <ConfirmDialog title={t('remove')} body={del.name} danger confirmLabel={t('remove')} cancelLabel={t('cancel')} onClose={() => setDel(null)} onConfirm={() => void services.admin.removeMedia(del.id).then(() => { toast(t('adm_updated')); reload(); })} />}
    </>
  );
}

/* ───── App settings + feature configuration ───── */
export function AdminSettings() {
  const t = useT();
  const { data, err, reload, set } = useLoad<FeatureFlags>(() => services.admin.flags());
  if (!data) return <State err={err} retry={reload} loading />;
  const rows: [keyof FeatureFlags, string, string][] = [
    ['registrations', t('ff_registrations'), t('ff_registrations_d')], ['stories', t('stories'), t('ff_stories_d')], ['groupCalls', t('group_call'), t('ff_groupcalls_d')],
    ['polls', t('poll'), t('ff_polls_d')], ['voiceMessages', t('voice_message'), t('ff_voice_d')],
  ];
  return (
    <>
      <p className="muted">{t('adm_flags_hint')}</p>
      <div className={s.table}>
        {rows.map(([k, title, d]) => (
          <div key={k} className={s.switchRow}><span className="grow"><strong>{title}</strong><small className="muted">{d}</small></span>
            <Switch checked={data[k]} label={title} onChange={(v) => { set({ ...data, [k]: v }); void services.admin.setFlags({ [k]: v }); }} /></div>
        ))}
      </div>
    </>
  );
}

/* ───── Notification management (announcements) ───── */
export function AdminNotifications() {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const { data, err, reload } = useLoad<Announcement[]>(() => services.admin.broadcasts());
  async function send() {
    await services.admin.broadcast(title.trim(), body.trim());
    setTitle(''); setBody(''); toast(t('adm_sent')); reload();
  }
  return (
    <>
      <section className="card" style={{ display: 'grid', gap: 10 }}>
        <h2 style={{ fontSize: 16 }}>{t('adm_new_announcement')}</h2>
        <input className="input" placeholder={t('adm_ann_title')} aria-label={t('adm_ann_title')} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="input" rows={3} placeholder={t('adm_ann_body')} aria-label={t('adm_ann_body')} value={body} maxLength={300} onChange={(e) => setBody(e.target.value)} />
        <button type="button" className="btn" disabled={!title.trim() || !body.trim()} onClick={() => void send()}><Icon name="megaphone" size={18} />{t('send')}</button>
        <small className="muted">{t('adm_ann_note')}</small>
      </section>
      {!data ? <State err={err} retry={reload} loading /> : <div className={s.table}>{data.map((a) => <div key={a.id} className={s.trow}><span className="grow"><strong>{a.title}</strong><small>{a.body}</small><small className="muted">{listStamp(a.createdAt)}</small></span></div>)}</div>}
    </>
  );
}

/* ───── Activity log ───── */
export function AdminLog() {
  const t = useT();
  const { data, err, reload } = useLoad<AdminLogEntry[]>(() => services.admin.log());
  if (!data) return <State err={err} retry={reload} loading />;
  return data.length === 0 ? <EmptyState icon="list" text={t('notif_empty')} /> : (
    <div className={s.table}>{data.map((l) => <div key={l.id} className={s.trow}><span className="grow"><strong>{l.action}</strong><small className="muted">{l.target} · {l.admin}</small></span><small className="muted">{listStamp(l.createdAt)}</small></div>)}</div>
  );
}
