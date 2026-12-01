import { useEffect, useState } from 'react';
import { useCalls } from '@/store/calls';
import { usePeople } from '@/store/people';
import { Avatar, ConfirmDialog, Dialog } from '@/components/ui';
import { Icon, type IconName } from '@/components/ui/Icon';
import { duration } from '@/lib/format';
import { useLocalMedia } from '@/lib/useLocalMedia';
import { env } from '@/config/env';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import s from './calls.module.css';

function Ctl({ icon, label, onClick, pressed, kind, disabled }: { icon: IconName; label: string; onClick(): void; pressed?: boolean; kind?: 'end' | 'accept' | 'decline'; disabled?: boolean }) {
  return (
    <div className={s.ctl}>
      <button type="button" className={`${s.round} ${kind ? s[kind] : ''}`} aria-pressed={pressed} aria-label={label} disabled={disabled} onClick={onClick}>
        <Icon name={icon} size={26} />
      </button>
      {label}
    </div>
  );
}

function Quality({ level }: { level: number }) {
  const t = useT();
  return (
    <span className={s.quality} title={t('call_quality')} role="img" aria-label={`${t('call_quality')} ${level}/4`}>
      {[1, 2, 3, 4].map((n) => <i key={n} style={{ height: 4 + n * 2.5, opacity: n <= level ? 1 : 0.3 }} />)}
    </span>
  );
}

/** Audio output choices. Real device labels need mic permission; fall back to generic names. */
function SpeakerDialog({ onClose }: { onClose(): void }) {
  const t = useT();
  const speakerId = useCalls((c) => c.speakerId);
  const setSpeakerId = useCalls((c) => c.setSpeakerId);
  const [devices, setDevices] = useState<{ id: string; label: string }[]>([]);
  useEffect(() => {
    navigator.mediaDevices?.enumerateDevices?.().then((d) => setDevices(d.filter((x) => x.kind === 'audiooutput').map((x, i) => ({ id: x.deviceId, label: x.label || `${t('speaker')} ${i + 1}` })))).catch(() => undefined);
  }, [t]);
  const options = [{ id: 'default', label: t('speaker_default') }, { id: 'speakerphone', label: t('speaker_loud') }, ...devices.filter((d) => d.id !== 'default')];
  return (
    <Dialog title={t('speaker_select')} onClose={onClose} actions={<button type="button" className="btn" onClick={onClose}>{t('done')}</button>}>
      <div className={s.devList}>
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={speakerId === o.id} onClick={() => setSpeakerId(o.id)}><Icon name="speaker" />{o.label}{speakerId === o.id && <Icon name="check" size={18} />}</button>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 13 }}>{t('speaker_note')}</p>
    </Dialog>
  );
}

export function CallOverlay() {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const c = useCalls();
  const peer = usePeople((p) => (c.peerId ? p.byId[c.peerId] : undefined));
  const waitingPeer = usePeople((p) => (c.waiting ? p.byId[c.waiting.peerId] : undefined));
  const members = usePeople((p) => p.byId);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [speakerOpen, setSpeakerOpen] = useState(false);

  const isVideo = c.type === 'video';
  const live = c.phase === 'active' || c.phase === 'reconnecting';
  const media = useLocalMedia({ camera: live && isVideo && !c.cameraOff, facing: c.facing, share: live && c.sharing });

  // Surface local-media problems as toasts and reset the related toggle so the UI never lies.
  useEffect(() => {
    if (!media.issue) return;
    const msg = media.issue === 'camera-denied' ? t('camera_denied') : media.issue === 'camera-unsupported' ? t('camera_unsupported')
      : media.issue === 'share-denied' ? t('share_denied') : t('share_unsupported');
    toast(msg);
    if (media.issue.startsWith('share')) useCalls.getState().toggleShare();
    media.clearIssue();
  }, [media.issue]); // eslint-disable-line react-hooks/exhaustive-deps

  if (c.phase === 'idle' || (!peer && c.phase !== 'failed')) return null;
  const name = c.groupTitle ?? peer?.name ?? '';

  if (c.minimized && live) {
    return (
      <button type="button" className={s.mini} onClick={() => c.setMinimized(false)} aria-label={t('call_return')}>
        <Icon name={isVideo ? 'video' : 'phone'} size={18} /><strong>{name}</strong><span>{duration(c.seconds)}</span>
      </button>
    );
  }

  const status = c.phase === 'outgoing' ? t('calling')
    : c.phase === 'incoming' ? (isVideo ? t('incoming_video') : t('incoming_voice'))
    : c.phase === 'reconnecting' ? t('call_reconnecting')
    : c.phase === 'failed' ? t('call_failed')
    : duration(c.seconds);
  const group = c.participantIds.length > 1;

  return (
    <div className={s.overlay} role="dialog" aria-modal="true" aria-label={name}>
      {c.simulated && <div className={s.simBanner}>{t('call_sim_banner')}</div>}
      <div className={s.top} style={{ marginTop: 22 }}>
        <div className={s.name}>{name}</div>
        <div className={s.status} aria-live="polite">{status}</div>
        {c.phase === 'active' && <Quality level={c.quality} />}
        {c.phase === 'active' && c.quality <= 1 && <div className={s.netBanner}><Icon name="wifiOff" size={16} />{t('call_poor_network')}</div>}
        {c.phase === 'reconnecting' && <div className={`${s.netBanner} ${s.reconnect}`}><Icon name="refresh" size={16} />{t('call_reconnecting')}</div>}
      </div>

      <div className={s.stage}>
        {c.phase === 'failed' ? (
          <div className={s.errorPane}>
            <Icon name="alert" size={44} />
            <p>{c.error ?? t('error_generic')}</p>
            <div className={s.dialogRow}>
              <button type="button" className="btn" onClick={c.retry}><Icon name="refresh" size={18} />{t('retry')}</button>
              <button type="button" className="btn ghost" onClick={c.dismiss}>{t('close')}</button>
            </div>
          </div>
        ) : live && group ? (
          <div className={s.grid}>
            {c.participantIds.slice(0, 4).map((id) => (
              <div key={id} className={s.tile}><Avatar id={id} name={members[id]?.name ?? id} size={56} /><small>{members[id]?.name}</small></div>
            ))}
          </div>
        ) : live && isVideo ? (
          <div className={s.video}>
            <div className={s.remoteNote}>{t('call_remote_note')}</div>
            <Avatar id={peer!.id} name={peer!.name} size={96} />
            {!c.cameraOff ? <video ref={media.camRef} className={s.selfVideo} autoPlay playsInline muted style={c.facing === 'user' ? { transform: 'scaleX(-1)' } : undefined} /> : <div className={s.self}>{t('camera_off')}</div>}
          </div>
        ) : (
          <span className={c.phase !== 'active' ? s.pulse : undefined} style={{ borderRadius: '50%' }}>
            <Avatar id={peer!.id} name={peer!.name} size={140} />
          </span>
        )}
        {live && c.sharing && <video ref={media.shareRef} className={s.shareVideo} autoPlay playsInline muted aria-label={t('call_sharing')} />}
      </div>

      {c.phase === 'incoming' ? (
        <div className={s.incomingRow}>
          <Ctl icon="phoneDown" label={t('decline')} kind="decline" onClick={c.decline} />
          <Ctl icon={isVideo ? 'video' : 'phone'} label={t('accept')} kind="accept" onClick={c.accept} />
        </div>
      ) : c.phase === 'failed' ? <div /> : (
        <div className={s.controls}>
          <Ctl icon={c.muted ? 'micOff' : 'mic'} label={c.muted ? t('call_unmute') : t('call_mute')} pressed={c.muted} onClick={c.toggleMute} />
          {isVideo && <Ctl icon={c.cameraOff ? 'cameraOff' : 'camera'} label={c.cameraOff ? t('camera_on') : t('camera_off')} pressed={c.cameraOff} onClick={c.toggleCamera} />}
          {isVideo && <Ctl icon="flip" label={t('flip')} disabled={c.cameraOff} onClick={c.flip} />}
          <Ctl icon="speaker" label={t('speaker')} pressed={c.speaker} onClick={() => setSpeakerOpen(true)} />
          {live && <Ctl icon="screen" label={c.sharing ? t('call_stop_share') : t('call_share')} pressed={c.sharing} onClick={c.toggleShare} />}
          {live && <Ctl icon="chevron" label={t('call_minimize')} onClick={() => c.setMinimized(true)} />}
          <Ctl icon="phoneDown" label={t('end_call')} kind="end" onClick={() => (live ? setConfirmEnd(true) : c.end())} />
        </div>
      )}

      {c.waiting && waitingPeer && (
        <div className={s.waiting} role="alertdialog" aria-label={t('call_waiting')}>
          <strong>{waitingPeer.name} — {t('call_waiting')}</strong>
          <div className={s.row}>
            <button type="button" className="btn danger" onClick={c.declineWaiting}>{t('decline')}</button>
            <button type="button" className="btn" onClick={c.acceptWaiting}>{t('call_end_accept')}</button>
          </div>
        </div>
      )}

      {env.useMocks && c.phase !== 'incoming' && c.phase !== 'failed' && (
        <details className={s.demo}>
          <summary>{t('demo_tools')}</summary>
          <div>
            <button type="button" onClick={() => c.setQuality(1)}>{t('demo_poor')}</button>
            <button type="button" onClick={c.simulateReconnect}>{t('demo_reconnect')}</button>
            <button type="button" onClick={c.simulateFailure}>{t('demo_drop')}</button>
            <button type="button" onClick={() => void c.receive('u3', 'voice')}>{t('demo_waiting')}</button>
          </div>
        </details>
      )}

      {confirmEnd && <ConfirmDialog title={t('end_call_q')} danger confirmLabel={t('end_call')} cancelLabel={t('cancel')} onClose={() => setConfirmEnd(false)} onConfirm={c.end} />}
      {speakerOpen && <SpeakerDialog onClose={() => setSpeakerOpen(false)} />}
    </div>
  );
}
