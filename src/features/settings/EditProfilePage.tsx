import { useState, type FormEvent } from 'react';
import { Avatar, PageHeader } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

export function EditProfilePage() {
  const t = useT();
  const { user, updateProfile } = useAuth();
  const toast = useUi((u) => u.toast);
  const [name, setName] = useState(user?.name ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    await updateProfile({ name: name.trim() || user!.name, bio });
    setBusy(false);
    toast(t('saved'));
  }

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('edit_profile')} back="/settings" />
        <form className={s.form} onSubmit={submit}>
          <div style={{ display: 'grid', justifyItems: 'center' }}><Avatar id={user.id} name={name || user.name} size={96} /></div>
          <label className="field"><span>{t('name')}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field"><span>{t('bio')}</span><input className="input" value={bio} maxLength={120} onChange={(e) => setBio(e.target.value)} /></label>
          <button className="btn" disabled={busy}>{t('save')}</button>
        </form>
      </div>
    </div>
  );
}
