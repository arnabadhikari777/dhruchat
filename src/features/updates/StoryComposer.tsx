import { useEffect, useRef, useState } from 'react';
import { FullSheet, Segmented } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { STORY_BACKGROUNDS } from '@/lib/art';
import { useStories } from '@/store/stories';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import type { StoryPrivacy } from '@/types';
import s from './stories.module.css';

const MAX = 25 * 1024 * 1024;

export function StoryComposer({ onClose }: { onClose(): void }) {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const create = useStories((x) => x.create);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [bg, setBg] = useState(STORY_BACKGROUNDS[0]);
  const [privacy, setPrivacy] = useState<StoryPrivacy>('contacts');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!file) { setUrl(''); return; } const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);

  const kind = file ? (file.type.startsWith('video/') ? 'video' : 'photo') : 'text';
  const valid = !!file || !!text.trim();

  async function post() {
    setBusy(true);
    try {
      // Phase 1: the media URL is a local object URL (valid for this session only). Real impl uploads first via UploadService.
      await create({ kind, mediaUrl: file ? url : undefined, text: text.trim() || undefined, background: bg, privacy });
      toast(t('story_posted')); onClose();
    } catch { toast(t('error_generic')); setBusy(false); }
  }

  return (
    <FullSheet
      title={t('story_create')} onClose={onClose}
      footer={<><button type="button" className="btn ghost" onClick={onClose}>{t('cancel')}</button><button type="button" className="btn" disabled={!valid || busy} onClick={() => void post()}>{t('story_post')}</button></>}
    >
      <div className={s.preview} style={{ background: bg }}>
        {kind === 'photo' && url && <img src={url} alt="" />}
        {kind === 'video' && url && <video src={url} muted playsInline controls />}
        {text && <p>{text}</p>}
        {!file && !text && <p style={{ opacity: .7 }}>{t('story_placeholder')}</p>}
      </div>
      <div style={{ display: 'grid', gap: 14, padding: '0 16px 16px' }}>
        <input ref={input} type="file" accept="image/*,video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f && f.size > MAX) toast(t('file_too_large')); else if (f) setFile(f); e.target.value = ''; }} />
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn ghost" onClick={() => input.current?.click()}><Icon name="image" size={18} />{t('attach_photo')}</button>
          {file && <button type="button" className="btn ghost" onClick={() => setFile(null)}><Icon name="x" size={18} />{t('remove')}</button>}
        </div>
        <label className="field"><span>{t('story_caption')}</span><textarea className="input" rows={2} maxLength={160} value={text} onChange={(e) => setText(e.target.value)} /></label>
        {!file && <div className={s.swatches} style={{ padding: 0 }} role="group" aria-label={t('story_background')}>{STORY_BACKGROUNDS.map((b) => <button key={b} type="button" className={s.sw} style={{ background: b }} aria-label={t('story_background')} aria-pressed={bg === b} onClick={() => setBg(b)} />)}</div>}
        <div className="field"><span>{t('story_privacy')}</span>
          <Segmented<StoryPrivacy> value={privacy} onChange={setPrivacy} options={[{ value: 'everyone', label: t('privacy_everyone') }, { value: 'contacts', label: t('privacy_contacts') }, { value: 'selected', label: t('story_selected') }]} />
          {privacy === 'selected' && <small className="muted">{t('story_selected_hint')}</small>}
        </div>
      </div>
    </FullSheet>
  );
}
