import { useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/ui';
import { services } from '@/services';
import { useUi } from '@/store/ui';
import { passwordIssue } from '@/lib/validate';
import { useT } from '@/i18n';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

export function PasswordPage() {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const issue = passwordIssue(next);
    if (!cur) { setError(t('current_required')); return; }
    if (issue) { setError(t(issue)); return; }
    if (next !== again) { setError(t('password_mismatch')); return; }
    setBusy(true);
    try { await services.auth.changePassword(cur, next); setCur(''); setNext(''); setAgain(''); toast(t('saved')); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('change_password')} back="/settings" />
        <form className={s.form} onSubmit={submit}>
          <label className="field"><span>{t('current_password')}</span><input className="input" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></label>
          <label className="field"><span>{t('new_password')}</span><input className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /><small className="muted">{t('password_rules')}</small></label>
          <label className="field"><span>{t('confirm_password')}</span><input className="input" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <p className="muted" style={{ fontSize: 13 }}>{t('password_not_stored')}</p>
          <button className="btn" disabled={busy}>{t('save')}</button>
        </form>
      </div>
    </div>
  );
}
