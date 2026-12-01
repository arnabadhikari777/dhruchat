import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useT } from '@/i18n';

export function PasswordField({ value, onChange, label, auto, error, showStrength, placeholder }: { value: string; onChange(v: string): void; label: string; auto: string; error?: string; showStrength?: boolean; placeholder?: string }) {
  const t = useT();
  const [show, setShow] = useState(false);
  const score = Math.min(4, (value.length >= 8 ? 1 : 0) + (/[A-Za-z]/.test(value) && /\d/.test(value) ? 1 : 0) + (value.length >= 12 ? 1 : 0) + (/[^A-Za-z0-9]/.test(value) ? 1 : 0));
  return (
    <label className="field"><span>{label}</span>
      <span style={{ position: 'relative', display: 'block' }}>
        <input className="input" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={auto} aria-invalid={!!error} placeholder={placeholder} style={{ paddingRight: 48 }} />
        <button type="button" aria-label={show ? t('hide_password') : t('show_password')} onClick={() => setShow((v) => !v)} style={{ position: 'absolute', right: 6, top: 4, width: 38, height: 38, display: 'grid', placeItems: 'center' }}>
          <Icon name={show ? 'eyeOff' : 'eye'} size={20} />
        </button>
      </span>
      {showStrength && value && <span style={{ display: 'flex', gap: 4 }} aria-label={`${t('password_strength')} ${score}/4`}>{[1, 2, 3, 4].map((n) => <i key={n} style={{ flex: 1, height: 4, borderRadius: 2, background: n <= score ? (score < 3 ? 'var(--star)' : 'var(--ok)') : 'var(--line)' }} />)}</span>}
      {error && <small className="error" role="alert">{error}</small>}
    </label>
  );
}
