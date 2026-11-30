import { useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/ui';
import { services } from '@/services';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

export function PasswordPage() {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try { await services.auth.changePassword(cur, next); setCur(''); setNext(''); toast(t('saved')); }
    catch (err) { setError((err as Error).message); }
  }

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('change_password')} back="/settings" />
        <form className={s.form} onSubmit={submit}>
          <label className="field"><span>{t('current_password')}</span><input className="input" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></label>
          <label className="field"><span>{t('new_password')}</span><input className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn">{t('save')}</button>
        </form>
      </div>
    </div>
  );
}
