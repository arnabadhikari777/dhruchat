import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { Banner } from '@/components/ui';
import { services } from '@/services';
import { useAuth } from '@/store/auth';
import { useT } from '@/i18n';
import s from './auth.module.css';

const LEN = 6;

export function VerifyPage() {
  const t = useT();
  const nav = useNavigate();
  const { pendingEmail, verify } = useAuth();
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(30);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { if (cooldown <= 0) return; const h = setTimeout(() => setCooldown((c) => c - 1), 1000); return () => clearTimeout(h); }, [cooldown]);

  if (!pendingEmail) return <Navigate to="/register" replace />;

  function change(i: number, v: string) {
    const d = v.replace(/\D/g, '').slice(-1);
    const next = [...digits]; next[i] = d; setDigits(next);
    if (d && i < LEN - 1) refs.current[i + 1]?.focus();
  }
  function paste(e: React.ClipboardEvent) {
    const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, LEN);
    if (!p) return;
    e.preventDefault();
    setDigits(Array.from({ length: LEN }, (_, i) => p[i] ?? ''));
    refs.current[Math.min(p.length, LEN - 1)]?.focus();
  }
  async function resend() {
    await services.auth.resendOtp(pendingEmail ?? '');
    setCooldown(30); setDigits(Array(LEN).fill('')); refs.current[0]?.focus();
  }
  async function submit() {
    setBusy(true); setError('');
    try { await verify(digits.join('')); nav('/chats', { replace: true }); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <AuthLayout title={t('verify_title')}>
      <Banner info icon="info">{t('otp_demo_note')}</Banner>
      <p className="muted">{t('verify_hint')} <strong>{pendingEmail}</strong></p>
      <div className={s.otp} onPaste={paste}>
        {digits.map((d, i) => (
          <input
            key={i} ref={(el) => { refs.current[i] = el; }} value={d} inputMode="numeric" maxLength={1} aria-label={`Digit ${i + 1}`}
            onChange={(e) => change(i, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus(); }}
          />
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn block" onClick={submit} disabled={busy || digits.some((x) => !x)}>{t('verify_cta')}</button>
      <div className={s.links}>
        <button type="button" onClick={() => void resend()} disabled={cooldown > 0} style={{ color: cooldown > 0 ? 'var(--ink-3)' : 'var(--brand)' }}>{cooldown > 0 ? `${t('otp_resend')} (${cooldown}s)` : t('otp_resend')}</button>
        <button type="button" onClick={() => nav('/register')} style={{ color: 'var(--brand)' }}>{t('otp_change_email')}</button>
      </div>
    </AuthLayout>
  );
}
