import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { PasswordField } from './PasswordField';
import { Banner } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { emailOk, passwordIssue, usernameOk } from '@/lib/validate';
import { useT, type TKey } from '@/i18n';
import s from './auth.module.css';

export function RegisterPage() {
  const t = useT();
  const nav = useNavigate();
  const register = useAuth((a) => a.register);
  const [f, setF] = useState({ name: '', username: '', email: '', password: '' });
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof f | 'terms' | 'form', string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: k === 'username' ? e.target.value.toLowerCase() : e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const er: typeof errors = {};
    const tr = (k: TKey) => t(k);
    if (!f.name.trim()) er.name = tr('name_required');
    if (!usernameOk(f.username)) er.username = tr('username_invalid');
    if (!emailOk(f.email)) er.email = tr('email_invalid');
    const pi = passwordIssue(f.password); if (pi) er.password = tr(pi);
    if (!terms) er.terms = tr('terms_required');
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { await register(f); nav('/verify'); }
    catch (err) { setErrors({ form: (err as Error).message }); }
    finally { setBusy(false); }
  }

  const field = (k: 'name' | 'username' | 'email', label: TKey, type = 'text', auto = '') => (
    <label className="field"><span>{t(label)}</span>
      <input className="input" type={type} value={f[k]} onChange={set(k)} autoComplete={auto} aria-invalid={!!errors[k]} />
      {errors[k] && <small className="error" role="alert">{errors[k]}</small>}
    </label>
  );

  return (
    <AuthLayout title={t('register_title')}>
      <Banner info icon="info">{t('auth_demo_note')}</Banner>
      <form className={s.form} onSubmit={submit} noValidate>
        {field('name', 'name', 'text', 'name')}
        {field('username', 'username', 'text', 'username')}
        {field('email', 'email', 'email', 'email')}
        <PasswordField value={f.password} onChange={(v) => setF({ ...f, password: v })} label={t('password')} auto="new-password" error={errors.password} showStrength />
        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 14 }}>
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} style={{ marginTop: 4 }} /> <span>{t('terms_accept')}</span>
        </label>
        {errors.terms && <small className="error" role="alert">{errors.terms}</small>}
        {errors.form && <p className="error" role="alert">{errors.form}</p>}
        <button className="btn block" disabled={busy}>{t('register_cta')}</button>
      </form>
      <div className={s.links}><Link to="/login">{t('have_account')}</Link></div>
    </AuthLayout>
  );
}
