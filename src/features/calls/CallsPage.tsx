import { useEffect } from 'react';
import { Avatar, EmptyState, IconButton, NotificationBell, PageHeader } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useCalls } from '@/store/calls';
import { usePeople } from '@/store/people';
import { services } from '@/services';
import { duration, listStamp } from '@/lib/format';
import { useT } from '@/i18n';
import s from './calls.module.css';
import l from '@/layout/layout.module.css';

export function CallsPage() {
  const t = useT();
  const history = useCalls((c) => c.history);
  const loadHistory = useCalls((c) => c.loadHistory);
  const start = useCalls((c) => c.start);
  const people = usePeople((p) => p.byId);

  useEffect(() => { void loadHistory(); }, [loadHistory]);

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('calls_title')}><NotificationBell /></PageHeader>
        {history.length === 0 && <EmptyState icon="phone" text={t('calls_empty')} />}
        <ul>
          {history.map((h) => {
            const p = people[h.peerId];
            if (!p) return null;
            const missed = h.outcome === 'missed';
            return (
              <li key={h.id} className={s.item}>
                <Avatar id={p.id} name={p.name} online={p.online} />
                <div className={s.main}>
                  <strong className={missed ? s.missed : undefined}>{p.name}</strong>
                  <span className={s.sub}>
                    <Icon name={h.direction === 'incoming' ? 'callIn' : 'callOut'} size={14} />
                    {missed ? t('missed') : h.direction === 'incoming' ? t('incoming') : t('outgoing')}
                    {' · '}{listStamp(h.startedAt)}
                    {h.durationSec > 0 && ` · ${duration(h.durationSec)}`}
                  </span>
                </div>
                <IconButton icon={h.type === 'video' ? 'video' : 'phone'} label={h.type === 'video' ? t('video_call') : t('voice_call')} onClick={() => void start(p.id, h.type)} />
              </li>
            );
          })}
        </ul>
        {import.meta.env.DEV && (
          <div className={s.dev}>
            <button className="btn ghost" onClick={() => services.realtime.emit('call:incoming', { callId: 'dev', peerId: 'u1', type: 'voice' })}>
              {t('simulate_incoming')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
