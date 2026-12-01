import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { Progress } from '@/components/ui';
import { Ticks } from './Ticks';
import { bytes, duration, timeOf } from '@/lib/format';
import { useT } from '@/i18n';
import { useChat } from '@/store/chat';
import type { Message } from '@/types';
import s from './chats.module.css';

function VoicePlayer({ att, out }: { att: NonNullable<Message['attachment']>; out: boolean }) {
  const t = useT();
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  useEffect(() => () => audio.current?.pause(), []);
  const total = att.durationSec ?? 0;
  return (
    <div className={s.voice} style={out ? undefined : { color: 'var(--ink)' }}>
      <audio
        ref={audio} src={att.url} preload="metadata"
        onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
        onEnded={() => { setPlaying(false); setPos(0); }}
      />
      <button type="button" className={s.playBtn} aria-label={playing ? t('pause') : t('play')} onClick={(e) => {
        e.stopPropagation();
        const a = audio.current; if (!a) return;
        if (playing) { a.pause(); setPlaying(false); } else { void a.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
      }}>
        <Icon name={playing ? 'pause' : 'play'} size={18} />
      </button>
      <div className={s.bar}><i style={{ width: total ? `${Math.min(100, (pos / total) * 100)}%` : '0%' }} /></div>
      <small>{duration(Math.round(playing || pos > 0 ? pos : total))}</small>
    </div>
  );
}

export function MessageBody({ m, out, quoted, onOpenContact }: { m: Message; out: boolean; quoted?: Message; onOpenContact?: (userId?: string) => void }) {
  const t = useT();
  const vote = useChat((c) => c.vote);
  const retry = useChat((c) => c.retry);
  const cancelUpload = useChat((c) => c.cancelUpload);
  const att = m.attachment;
  const up = att?.upload;

  if (m.deleted) return <span>{t('deleted_msg')}</span>;

  return (
    <>
      {m.forwarded && <div className={s.fwd}><Icon name="forward" size={13} />{t('forwarded')}</div>}
      {quoted && <div className={s.quote}>{quoted.deleted ? t('deleted_msg') : quoted.text || quoted.attachment?.name || quoted.kind}</div>}

      {m.kind === 'image' && att && <img className={s.media} src={att.url} alt={att.name} loading="lazy" />}
      {m.kind === 'video' && att && <video className={s.media} src={att.url} controls preload="metadata" onClick={(e) => e.stopPropagation()} />}
      {m.kind === 'document' && att && (
        <div className={s.file}>
          <span className={s.fileIcon}><Icon name="file" /></span>
          <span className={s.meta2}><strong>{att.name}</strong><small>{bytes(att.size)}</small></span>
          {att.url && att.url !== '#' && !up && (
            <a href={att.url} download={att.name} onClick={(e) => e.stopPropagation()} aria-label={t('document')} style={{ color: 'inherit' }}><Icon name="download" size={20} /></a>
          )}
        </div>
      )}
      {m.kind === 'voice' && att && <VoicePlayer att={att} out={out} />}

      {m.kind === 'location' && m.location && (
        <div className={s.locCard}>
          <div className={s.locMap}><Icon name="pinMap" size={30} /></div>
          <strong>{m.location.label ?? t('location')}</strong>
          <small>{m.location.lat.toFixed(4)}, {m.location.lng.toFixed(4)}</small>
          <a href={`https://www.openstreetmap.org/?mlat=${m.location.lat}&mlon=${m.location.lng}#map=15/${m.location.lat}/${m.location.lng}`} target="_blank" rel="noreferrer noopener" onClick={(e) => e.stopPropagation()} style={{ color: 'inherit', textDecoration: 'underline' }}>{t('open_map')}</a>
        </div>
      )}

      {m.kind === 'contact' && m.contact && (
        <button type="button" className={s.contactCard} onClick={(e) => { e.stopPropagation(); onOpenContact?.(m.contact?.userId); }}>
          <Avatar id={m.contact.name} name={m.contact.name} size={40} />
          <span style={{ display: 'grid', textAlign: 'left' }}><strong>{m.contact.name}</strong>{m.contact.phone && <small>{m.contact.phone}</small>}</span>
        </button>
      )}

      {m.kind === 'poll' && m.poll && (() => {
        const total = m.poll.options.reduce((n, o) => n + o.voterIds.length, 0);
        return (
          <div className={s.poll}>
            <strong>{m.poll.question}</strong>
            {m.poll.options.map((o) => (
              <button key={o.id} type="button" className={s.opt} aria-pressed={o.voterIds.includes('me')}
                onClick={(e) => { e.stopPropagation(); void vote(m.chatId, m.id, o.id); }}>
                <i style={{ width: total ? `${(o.voterIds.length / total) * 100}%` : 0 }} />
                <span>{o.text}</span><span>{o.voterIds.length}</span>
              </button>
            ))}
            <small>{total} {t('poll_total')}{m.poll.multiple ? ` · ${t('poll_multiple')}` : ''}</small>
          </div>
        );
      })()}

      {(m.kind === 'text' || m.text) && m.kind !== 'poll' && m.text}

      {up?.state === 'uploading' && (
        <div className={s.upl}>
          <Progress value={up.progress} />
          <span>{t('uploading')} {up.progress}%</span>
          <button type="button" onClick={(e) => { e.stopPropagation(); cancelUpload(m.chatId, m.id); }}>{t('cancel_upload')}</button>
        </div>
      )}
      {m.status === 'failed' && (
        <div className={s.upl}>
          <span>{up?.state === 'failed' ? t('upload_failed') : t('send_failed')}</span>
          <button type="button" onClick={(e) => { e.stopPropagation(); void retry(m.chatId, m.id); }}>{t('retry')}</button>
        </div>
      )}
    </>
  );
}

export function BubbleFooter({ m, out }: { m: Message; out: boolean }) {
  const t = useT();
  return (
    <span className={s.foot}>
      {m.pinned && <span className={s.pinIcon}><Icon name="pin" size={11} /></span>}
      {m.edited && !m.deleted && t('edited')} {timeOf(m.createdAt)}{out && !m.deleted && <Ticks status={m.status} />}
    </span>
  );
}
