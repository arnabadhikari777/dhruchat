import { useEffect, useState } from 'react';
import { Avatar, ConfirmDialog, EmptyState, IconButton, NotificationBell, PageHeader, Skeleton, Tabs } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useCalls } from '@/store/calls';
import { usePeople } from '@/store/people';
import { services } from '@/services';
import { env } from '@/config/env';
import { duration, listStamp } from '@/lib/format';
import { useT } from '@/i18n';
import s from './calls.module.css';
import l from '@/layout/layout.module.css';

type Filter = 'all' | 'missed';

export function CallsPage() {
  const t = useT();
  const history = useCalls((c) => c.history);
  const loaded = useCalls((c) => c.historyLoaded);
  const loadHistory = useCalls((c) => c.loadHistory);
  const clearHistory = useCalls((c) => c.clearHistory);
  const start = useCalls((c) => c.start);
  const people = usePeople((p) => p.byId);
  const [filter, setFilter] = useState<Filter>('all');
  const [confirm, setConfirm] = useState(false);

  useEffect(() => { void loadHistory(); }, [loadHistory]);
  const list = history.filter((h) => filter === 'all' || h.outcome === 'missed');

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('calls_title')}>
          {history.length > 0 && <IconButton icon="trash" label={t('calls_clear')} onClick={() => setConfirm(true)} />}
          <NotificationBell />
        </PageHeader>
        <Tabs<Filter> value={filter} onChange={setFilter} options={[{ value: 'all', label: t('calls_filter_all') }, { value: 'missed', label: t('calls_filter_missed') }]} />
        {!loaded && <Skeleton rows={5} />}
        {loaded && list.length === 0 && <EmptyState icon="phone" text={t('calls_empty')} />}
        <ul>
          {list.map((h) => {
            const p = people[h.peerId];
            if (!p) return null;
            const missed = h.outcome === 'missed';
            const label = h.groupTitle ? `${h.groupTitle}` : p.name;
            const outcome = missed ? t('missed') : h.outcome === 'declined' ? t('call_declined') : h.outcome === 'failed' ? t('call_failed_short') : h.direction === 'incoming' ? t('incoming') : t('outgoing');
            return (
              <li key={h.id} className={s.item}>
                <Avatar id={h.groupTitle ?? p.id} name={label} online={!h.groupTitle && p.online} />
                <div className={s.main}>
                  <strong className={missed ? s.missed : undefined}>{label}{h.groupTitle && <> <Icon name="users" size={14} /></>}</strong>
                  <span className={s.sub}>
                    <Icon name={h.direction === 'incoming' ? 'callIn' : 'callOut'} size={14} />
                    {outcome}{' · '}{listStamp(h.startedAt)}
                    {h.durationSec > 0 && ` · ${duration(h.durationSec)}`}
                  </span>
                </div>
                <IconButton
                  icon={h.type === 'video' ? 'video' : 'phone'} label={`${t('call_back')} — ${h.type === 'video' ? t('video_call') : t('voice_call')}`}
                  onClick={() => void start(p.id, h.type, h.participantIds && h.groupTitle ? { title: h.groupTitle, memberIds: h.participantIds } : undefined)}
                />
              </li>
            );
          })}
        </ul>
        {env.useMocks && (
          <div className={s.dev}>
            <button className="btn ghost" onClick={() => services.realtime.emit('call:incoming', { callId: 'dev', peerId: 'u1', type: 'voice', simulated: true })}>
              {t('simulate_incoming')}
            </button>
          </div>
        )}
      </div>
      {confirm && <ConfirmDialog title={t('calls_clear_q')} danger confirmLabel={t('calls_clear')} cancelLabel={t('cancel')} onClose={() => setConfirm(false)} onConfirm={() => void clearHistory()} />}
    </div>
  );
}
