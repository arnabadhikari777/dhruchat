import { useCalls } from '@/store/calls';
import { usePeople } from '@/store/people';
import { Avatar } from '@/components/ui';
import { Icon, type IconName } from '@/components/ui/Icon';
import { duration } from '@/lib/format';
import { useT } from '@/i18n';
import s from './calls.module.css';

function Ctl({ icon, label, onClick, pressed, kind }: { icon: IconName; label: string; onClick(): void; pressed?: boolean; kind?: 'end' | 'accept' | 'decline' }) {
  return (
    <div className={s.ctl}>
      <button type="button" className={`${s.round} ${kind ? s[kind] : ''}`} aria-pressed={pressed} aria-label={label} onClick={onClick}>
        <Icon name={icon} size={26} />
      </button>
      {label}
    </div>
  );
}

/** Network quality bars. Real value arrives from the call engine later; static for now. */
function Quality({ level = 3 }: { level?: number }) {
  return (
    <span className={s.quality} title="Network quality" aria-label={`Network quality ${level} of 4`}>
      {[1, 2, 3, 4].map((n) => <i key={n} style={{ height: 4 + n * 2.5, opacity: n <= level ? 1 : 0.3 }} />)}
    </span>
  );
}

export function CallOverlay() {
  const t = useT();
  const c = useCalls();
  const peer = usePeople((p) => (c.peerId ? p.byId[c.peerId] : undefined));
  if (c.phase === 'idle' || !peer) return null;

  const isVideo = c.type === 'video';
  const status = c.phase === 'outgoing' ? t('calling')
    : c.phase === 'incoming' ? (isVideo ? t('incoming_video') : t('incoming_voice'))
    : duration(c.seconds);

  return (
    <div className={s.overlay} role="dialog" aria-modal="true" aria-label={peer.name}>
      <div className={s.top}>
        <div className={s.name}>{peer.name}</div>
        <div className={s.status}>{status}</div>
        {c.phase === 'active' && <Quality />}
      </div>

      <div className={s.stage}>
        {c.phase === 'active' && isVideo ? (
          <div className={s.video}>
            <Avatar id={peer.id} name={peer.name} size={96} />
            <div className={s.self}>{c.cameraOff ? t('camera_off') : 'You'}</div>
          </div>
        ) : (
          <span className={c.phase !== 'active' ? s.pulse : undefined} style={{ borderRadius: '50%' }}>
            <Avatar id={peer.id} name={peer.name} size={140} />
          </span>
        )}
      </div>

      {c.phase === 'incoming' ? (
        <div className={s.incomingRow}>
          <Ctl icon="phoneDown" label={t('decline')} kind="decline" onClick={c.decline} />
          <Ctl icon={isVideo ? 'video' : 'phone'} label={t('accept')} kind="accept" onClick={c.accept} />
        </div>
      ) : (
        <div className={s.controls}>
          <Ctl icon={c.muted ? 'micOff' : 'mic'} label={c.muted ? t('call_unmute') : t('call_mute')} pressed={c.muted} onClick={c.toggleMute} />
          {isVideo && <Ctl icon={c.cameraOff ? 'cameraOff' : 'camera'} label={c.cameraOff ? t('camera_on') : t('camera_off')} pressed={c.cameraOff} onClick={c.toggleCamera} />}
          {isVideo && <Ctl icon="flip" label={t('flip')} onClick={() => undefined} />}
          <Ctl icon="speaker" label={t('speaker')} pressed={c.speaker} onClick={c.toggleSpeaker} />
          <Ctl icon="phoneDown" label={t('end_call')} kind="end" onClick={c.end} />
        </div>
      )}
    </div>
  );
}
