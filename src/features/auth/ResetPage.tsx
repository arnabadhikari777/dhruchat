import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { PasswordField } from './PasswordField';
import { services } from '@/services';
import { useUi } from '@/store/ui';
import { passwordIssue } from '@/lib/validate';
import { useT } from '@/i18n';
import s from './auth.module.css';

export function ResetPage() {
  const t = useT();
  const nav = useNavigate();
  const toast = useUi((u) => u.toast);
  const token = useSearchParams()[0].get('token');
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!token) return <AuthLayout title={t('reset_title')}><p className="error">{t('reset_invalid')}</p><div className={s.links}><Link to="/forgot">{t('forgot_cta')}</Link></div></AuthLayout>;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const issue = passwordIssue(pw);
    if (issue) { setError(t(issue)); return; }
    if (pw !== again) { setError(t('password_mismatch')); return; }
    setBusy(true); setError('');
    try { await services.auth.resetPassword(token!, pw); toast(t('reset_done')); nav('/login', { replace: true }); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <AuthLayout title={t('reset_title')}>
      <form className={s.form} onSubmit={submit}>
        <PasswordField value={pw} onChange={setPw} label={t('new_password')} auto="new-password" showStrength />
        <PasswordField value={again} onChange={setAgain} label={t('confirm_password')} auto="new-password" />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn block" disabled={busy}>{t('reset_cta')}</button>
      </form>
    </AuthLayout>
  );
}
