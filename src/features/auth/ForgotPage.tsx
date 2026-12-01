import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { Banner } from '@/components/ui';
import { services } from '@/services';
import { emailOk } from '@/lib/validate';
import { useT } from '@/i18n';
import s from './auth.module.css';

export function ForgotPage() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!emailOk(email)) { setError(t('email_invalid')); return; }
    setBusy(true); setError('');
    try { await services.auth.requestPasswordReset(email); setSent(true); }
    catch { setError(t('error_generic')); }
    finally { setBusy(false); }
  }

  return (
    <AuthLayout title={t('forgot_title')}>
      {sent ? (
        <>
          <p>{t('forgot_sent')}</p>
          <Banner info icon="info">{t('reset_demo_note')}</Banner>
          <Link className="btn ghost block" to="/reset?token=demo">{t('reset_open_demo')}</Link>
        </>
      ) : (
        <form className={s.form} onSubmit={submit} noValidate>
          <label className="field"><span>{t('email')}</span>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn block" disabled={busy}>{t('forgot_cta')}</button>
        </form>
      )}
      <div className={s.links}><Link to="/login">{t('login_cta')}</Link></div>
    </AuthLayout>
  );
}
