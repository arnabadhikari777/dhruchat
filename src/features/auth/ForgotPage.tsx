import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { services } from '@/services';
import { useT } from '@/i18n';
import s from './auth.module.css';

export function ForgotPage() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    await services.auth.requestPasswordReset(email);
    setSent(true);
  }

  return (
    <AuthLayout title={t('forgot_title')}>
      {sent ? <p>{t('forgot_sent')}</p> : (
        <form className={s.form} onSubmit={submit}>
          <label className="field"><span>{t('email')}</span>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <button className="btn block">{t('forgot_cta')}</button>
        </form>
      )}
      <div className={s.links}><Link to="/login">{t('login_cta')}</Link></div>
    </AuthLayout>
  );
}
