import { useEffect, useState } from 'react';
import { Dialog, FullSheet, IconButton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { bytes } from '@/lib/format';
import { useT } from '@/i18n';
import { useChat, sortChats } from '@/store/chat';
import { PeoplePicker } from './PeoplePicker';
import type { Poll, SharedContact, SharedLocation, User } from '@/types';
import { Avatar } from '@/components/ui';
import s from './chats.module.css';

/** ───────── File preview before sending (images, video, documents) ───────── */
export function FilePreview({ files, onRemove, onSend, onClose }: { files: File[]; onRemove(i: number): void; onSend(): void; onClose(): void }) {
  const t = useT();
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const u = files.map((f) => URL.createObjectURL(f));
    setUrls(u);
    return () => u.forEach((x) => URL.revokeObjectURL(x));
  }, [files]);
  useEffect(() => { if (files.length === 0) onClose(); }, [files.length, onClose]);
  return (
    <FullSheet
      title={t('attach')} onClose={onClose}
      footer={<><button type="button" className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        <button type="button" className="btn" onClick={onSend}><Icon name="send" size={18} />{t('send_files')} ({files.length})</button></>}
    >
      <p className="muted" style={{ padding: '10px 16px 0', fontSize: 13 }}>{t('upload_sim')}</p>
      <div className={s.previewGrid}>
        {files.map((f, i) => (
          <div key={`${f.name}-${i}`} className={s.previewItem}>
            {f.type.startsWith('image/') && urls[i] && <img src={urls[i]} alt={f.name} />}
            {f.type.startsWith('video/') && urls[i] && <video src={urls[i]} muted />}
            {!f.type.startsWith('image/') && !f.type.startsWith('video/') && <span><Icon name="file" size={30} /><br />{f.name}<br />{bytes(f.size)}</span>}
            <button type="button" aria-label={t('remove')} onClick={() => onRemove(i)}><Icon name="x" size={14} /></button>
          </div>
        ))}
      </div>
    </FullSheet>
  );
}

/** ───────── Poll creation ───────── */
export function PollSheet({ onCreate, onClose }: { onCreate(p: Poll): void; onClose(): void }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [opts, setOpts] = useState(['', '']);
  const [multiple, setMultiple] = useState(false);
  const valid = q.trim() && opts.filter((o) => o.trim()).length >= 2;
  return (
    <FullSheet
      title={t('poll_create')} onClose={onClose}
      footer={<><button type="button" className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        <button type="button" className="btn" disabled={!valid} onClick={() => onCreate({
          question: q.trim(), multiple, options: opts.filter((o) => o.trim()).map((o, i) => ({ id: `o${i + 1}`, text: o.trim(), voterIds: [] })),
        })}>{t('create')}</button></>}
    >
      <div className={s.fieldPad}>
        <label className="field"><span>{t('poll_question')}</span><input className="input" value={q} maxLength={200} onChange={(e) => setQ(e.target.value)} /></label>
        {opts.map((o, i) => (
          <div key={i} className={s.row2}>
            <input className="input" aria-label={`${t('poll_option')} ${i + 1}`} placeholder={`${t('poll_option')} ${i + 1}`} value={o} maxLength={100}
              onChange={(e) => setOpts((x) => x.map((v, j) => (j === i ? e.target.value : v)))} />
            {opts.length > 2 && <IconButton icon="x" label={t('remove')} onClick={() => setOpts((x) => x.filter((_, j) => j !== i))} />}
          </div>
        ))}
        {opts.length < 8 && <button type="button" className="btn ghost" onClick={() => setOpts((x) => [...x, ''])}><Icon name="plus" size={18} />{t('poll_add_option')}</button>}
        <label className={s.row2}><input type="checkbox" checked={multiple} onChange={(e) => setMultiple(e.target.checked)} /> {t('poll_multiple')}</label>
        {!valid && <p className="muted" style={{ fontSize: 13 }}>{t('poll_needs')}</p>}
      </div>
    </FullSheet>
  );
}

/** ───────── Location sharing (real geolocation permission flow; no map tiles) ───────── */
const PLACES: SharedLocation[] = [
  { lat: 23.8103, lng: 90.4125, label: 'Dhaka' }, { lat: 22.3569, lng: 91.7832, label: 'Chattogram' },
  { lat: 24.3636, lng: 88.6241, label: 'Rajshahi' }, { lat: 21.4272, lng: 92.0058, label: "Cox's Bazar" },
];
export function LocationSheet({ onShare, onClose }: { onShare(l: SharedLocation): void; onClose(): void }) {
  const t = useT();
  const [state, setState] = useState<'idle' | 'busy' | 'denied' | 'unsupported'>('idle');
  function current() {
    if (!navigator.geolocation) { setState('unsupported'); return; }
    setState('busy');
    navigator.geolocation.getCurrentPosition(
      (p) => onShare({ lat: p.coords.latitude, lng: p.coords.longitude, label: t('location') }),
      () => setState('denied'),
      { timeout: 10_000 },
    );
  }
  return (
    <FullSheet title={t('location_share')} onClose={onClose}>
      <div className={s.fieldPad}>
        <button type="button" className="btn" onClick={current} disabled={state === 'busy'}><Icon name="pinMap" size={18} />{state === 'busy' ? t('location_locating') : t('location_current')}</button>
        {state === 'denied' && <p className="error" role="alert">{t('location_denied')}</p>}
        {state === 'unsupported' && <p className="error" role="alert">{t('location_unsupported')}</p>}
        <p className="muted">{t('location_places')}</p>
      </div>
      {PLACES.map((p) => (
        <button key={p.label} type="button" className={s.pickRow} onClick={() => onShare(p)}>
          <Icon name="pinMap" /><span style={{ display: 'grid' }}><strong>{p.label}</strong><small className="muted">{p.lat.toFixed(3)}, {p.lng.toFixed(3)}</small></span>
        </button>
      ))}
    </FullSheet>
  );
}

/** ───────── Contact sharing ───────── */
export function ContactSheet({ onShare, onClose }: { onShare(c: SharedContact): void; onClose(): void }) {
  const t = useT();
  return (
    <FullSheet title={t('contact_share')} onClose={onClose}>
      <p className="muted" style={{ padding: '12px 16px 0' }}>{t('contact_pick')}</p>
      <PeoplePicker selected={[]} multi={false} onToggle={(u: User) => onShare({ name: u.name, userId: u.id })} />
    </FullSheet>
  );
}

/** ───────── Forward picker ───────── */
export function ForwardSheet({ fromChatId, count, onForward, onClose }: { fromChatId: string; count: number; onForward(chatIds: string[]): void; onClose(): void }) {
  const t = useT();
  const chats = useChat((c) => c.chats);
  const [sel, setSel] = useState<string[]>([]);
  return (
    <FullSheet
      title={`${t('forward_to')} (${count})`} onClose={onClose}
      footer={<><button type="button" className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        <button type="button" className="btn" disabled={!sel.length} onClick={() => onForward(sel)}><Icon name="forward" size={18} />{t('forward')}</button></>}
    >
      {sortChats(chats).filter((c) => c.id !== fromChatId || true).map((c) => (
        <button key={c.id} type="button" className={s.pickRow} aria-pressed={sel.includes(c.id)} onClick={() => setSel((x) => (x.includes(c.id) ? x.filter((i) => i !== c.id) : [...x, c.id]))}>
          <Avatar id={c.id} name={c.title} src={c.avatarUrl} size={40} />
          <strong>{c.title}</strong>
          <span className={s.check} data-on={sel.includes(c.id)}><Icon name="check" size={14} /></span>
        </button>
      ))}
    </FullSheet>
  );
}

export { Dialog };
