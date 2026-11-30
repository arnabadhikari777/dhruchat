import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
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
  const refs = useRef<(HTMLInputElement | null)[]>([]);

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
  async function submit() {
    setBusy(true); setError('');
    try { await verify(digits.join('')); nav('/chats', { replace: true }); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <AuthLayout title={t('verify_title')}>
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
    </AuthLayout>
  );
}
