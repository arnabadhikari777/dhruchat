import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { useAuth } from '@/store/auth';
import { useT } from '@/i18n';
import s from './auth.module.css';

export function RegisterPage() {
  const t = useT();
  const nav = useNavigate();
  const register = useAuth((a) => a.register);
  const [f, setF] = useState({ name: '', username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!f.name.trim() || !/^[a-z0-9_]{3,20}$/i.test(f.username) || !/.+@.+\..+/.test(f.email) || f.password.length < 6) {
      setError('Check your details: username needs 3–20 letters, numbers or underscores; password needs 6+ characters.');
      return;
    }
    setBusy(true); setError('');
    try { await register(f); nav('/verify'); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <AuthLayout title={t('register_title')}>
      <form className={s.form} onSubmit={submit}>
        <label className="field"><span>{t('name')}</span><input className="input" value={f.name} onChange={set('name')} autoComplete="name" /></label>
        <label className="field"><span>{t('username')}</span><input className="input" value={f.username} onChange={set('username')} autoComplete="username" /></label>
        <label className="field"><span>{t('email')}</span><input className="input" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label className="field"><span>{t('password')}</span><input className="input" type="password" value={f.password} onChange={set('password')} autoComplete="new-password" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn block" disabled={busy}>{t('register_cta')}</button>
      </form>
      <div className={s.links}><Link to="/login">{t('have_account')}</Link></div>
    </AuthLayout>
  );
}
