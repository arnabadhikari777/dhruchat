import { useEffect, useMemo, useState } from 'react';
import { Avatar, EmptyState, ErrorState, IconButton, NotificationBell, PageHeader, SectionTitle, Skeleton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useStories } from '@/store/stories';
import { usePeople } from '@/store/people';
import { services } from '@/services';
import { listStamp } from '@/lib/format';
import { useT } from '@/i18n';
import type { Announcement, Story } from '@/types';
import { StoryViewer } from './StoryViewer';
import { StoryComposer } from './StoryComposer';
import l from '@/layout/layout.module.css';
import s from './stories.module.css';

/** "Updates" tab: stories (ephemeral, 24h) + product announcements. */
export function UpdatesPage() {
  const t = useT();
  const stories = useStories((x) => x.stories);
  const loaded = useStories((x) => x.loaded);
  const load = useStories((x) => x.load);
  const people = usePeople((p) => p.byId);
  const [anns, setAnns] = useState<Announcement[]>([]);
  const [err, setErr] = useState(false);
  const [viewing, setViewing] = useState<{ userId: string } | null>(null);
  const [creating, setCreating] = useState(false);

  const reload = () => { setErr(false); load().catch(() => setErr(true)); };
  useEffect(() => { reload(); void services.updates.list().then(setAnns).catch(() => undefined); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const groups = useMemo(() => {
    const m = new Map<string, Story[]>();
    [...stories].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)).forEach((st) => m.set(st.userId, [...(m.get(st.userId) ?? []), st]));
    return [...m.entries()];
  }, [stories]);
  const mine = groups.find(([id]) => id === 'me')?.[1] ?? [];
  const others = groups.filter(([id]) => id !== 'me');

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('updates_title')}><NotificationBell /></PageHeader>
        {err && <ErrorState text={t('load_failed')} onRetry={reload} />}
        {!loaded && !err && <Skeleton rows={3} />}

        <SectionTitle>{t('stories')}</SectionTitle>
        <div className={s.rail}>
          <button type="button" className={s.item} onClick={() => (mine.length ? setViewing({ userId: 'me' }) : setCreating(true))} aria-label={t('story_my')}>
            <span className={`${s.ring} ${mine.length ? s.ringOn : ''}`}><Avatar id="me" name={t('you')} size={58} /></span>
            <small>{t('story_my')}</small>
          </button>
          <button type="button" className={s.item} onClick={() => setCreating(true)} aria-label={t('story_create')}>
            <span className={s.add}><Icon name="plus" /></span><small>{t('story_create')}</small>
          </button>
          {others.map(([uid, list]) => {
            const u = people[uid];
            const unseen = list.some((x) => !x.viewerIds.includes('me'));
            return (
              <button key={uid} type="button" className={s.item} onClick={() => setViewing({ userId: uid })} aria-label={u?.name}>
                <span className={`${s.ring} ${unseen ? s.ringOn : ''}`}><Avatar id={uid} name={u?.name ?? uid} src={u?.avatarUrl} size={58} /></span>
                <small>{u?.name.split(' ')[0]}</small>
              </button>
            );
          })}
        </div>
        {loaded && others.length === 0 && <p className="muted" style={{ padding: '0 16px 12px' }}>{t('stories_empty')}</p>}

        <SectionTitle>{t('whats_new')}</SectionTitle>
        {anns.length === 0 && <EmptyState icon="info" text={t('notif_empty')} />}
        {anns.map((a) => (
          <article key={a.id} style={{ margin: 12, padding: 16, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-md)' }}>
            <h2 style={{ fontSize: 18 }}>{a.title}</h2>
            <p className="muted" style={{ fontSize: 13, margin: '2px 0 8px' }}>{listStamp(a.createdAt)}</p>
            <p>{a.body}</p>
          </article>
        ))}
      </div>
      <div style={{ position: 'fixed', right: 18, bottom: 'calc(var(--nav-h) + 18px)' }} className={s.fab}>
        <IconButton icon="camera" label={t('story_create')} onClick={() => setCreating(true)} />
      </div>
      {viewing && <StoryViewer userId={viewing.userId} onClose={() => setViewing(null)} />}
      {creating && <StoryComposer onClose={() => setCreating(false)} />}
    </div>
  );
}
