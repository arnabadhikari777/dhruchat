import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { PasswordField } from './PasswordField';
import { Banner } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { useT } from '@/i18n';
import s from './auth.module.css';

export function LoginPage() {
  const t = useT();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/chats';
  const login = useAuth((a) => a.login);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try { await login({ identifier, password }); nav(from, { replace: true }); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <AuthLayout title={t('login_title')}>
      <Banner info icon="info">{t('auth_demo_note')}</Banner>
      <form className={s.form} onSubmit={submit}>
        <label className="field"><span>{t('identifier')}</span>
          <input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoFocus placeholder="test login" />
        </label>
        <PasswordField value={password} onChange={setPassword} label={t('password')} auto="current-password" placeholder="test password" />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn block" disabled={busy}>{t('login_cta')}</button>
      </form>
      <div className={s.links}>
        <Link to="/forgot">{t('forgot')}</Link>
        <Link to="/register">{t('no_account')}</Link>
      </div>
    </AuthLayout>
  );
}
