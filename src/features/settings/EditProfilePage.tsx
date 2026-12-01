import { useRef, useState, type FormEvent } from 'react';
import { Avatar, Banner, PageHeader } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/store/auth';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

const MAX = 5 * 1024 * 1024;

export function EditProfilePage() {
  const t = useT();
  const { user, updateProfile } = useAuth();
  const toast = useUi((u) => u.toast);
  const [name, setName] = useState(user?.name ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatar, setAvatar] = useState(user?.avatarUrl);
  const [cover, setCover] = useState(user?.coverUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const avIn = useRef<HTMLInputElement>(null);
  const cvIn = useRef<HTMLInputElement>(null);
  if (!user) return null;

  function pick(f: File | undefined, set: (u: string) => void) {
    if (!f) return;
    if (!f.type.startsWith('image/')) { setError(t('image_only')); return; }
    if (f.size > MAX) { setError(t('image_too_large')); return; }
    setError(''); set(URL.createObjectURL(f));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError(t('name_required')); return; }
    setBusy(true); setError('');
    try { await updateProfile({ name: name.trim(), bio: bio.trim(), avatarUrl: avatar, coverUrl: cover }); toast(t('saved')); }
    catch { setError(t('error_generic')); }
    finally { setBusy(false); }
  }

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('edit_profile')} back="/settings" />
        <Banner info icon="info">{t('photo_session_note')}</Banner>
        <form className={s.form} onSubmit={submit}>
          <div style={{ height: 120, borderRadius: 14, background: cover ? `center / cover url("${cover}")` : 'linear-gradient(135deg, var(--brand), var(--brand-strong))', position: 'relative' }}>
            <button type="button" className="btn ghost" style={{ position: 'absolute', right: 8, bottom: 8, minHeight: 34, padding: '0 12px', fontSize: 13 }} onClick={() => cvIn.current?.click()}><Icon name="camera" size={16} />{t('cover_photo')}</button>
          </div>
          <div style={{ display: 'grid', justifyItems: 'center', gap: 8, marginTop: -56 }}>
            <div style={{ border: '4px solid var(--bg)', borderRadius: '50%' }}><Avatar id={user.id} name={name || user.name} src={avatar} size={96} /></div>
            <button type="button" className="btn ghost" style={{ minHeight: 34, fontSize: 13 }} onClick={() => avIn.current?.click()}><Icon name="camera" size={16} />{t('profile_photo')}</button>
            {avatar && <button type="button" style={{ fontSize: 13, color: 'var(--danger)' }} onClick={() => setAvatar(undefined)}>{t('remove')}</button>}
          </div>
          <input ref={avIn} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0], setAvatar); e.target.value = ''; }} />
          <input ref={cvIn} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0], setCover); e.target.value = ''; }} />
          <label className="field"><span>{t('name')}</span><input className="input" value={name} maxLength={50} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field"><span>{t('username')}</span><input className="input" value={user.username} disabled aria-describedby="un-note" /><small id="un-note" className="muted">{t('username_locked')}</small></label>
          <label className="field"><span>{t('bio')}</span><textarea className="input" rows={3} value={bio} maxLength={120} onChange={(e) => setBio(e.target.value)} /><small className="muted">{bio.length}/120</small></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{t('save')}</button>
        </form>
      </div>
    </div>
  );
}
