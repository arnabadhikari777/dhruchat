import { useState } from 'react';
import { Dialog, PageHeader, Row } from '@/components/ui';
import { services } from '@/services';
import { useAuth } from '@/store/auth';
import { useT } from '@/i18n';
import l from '@/layout/layout.module.css';

export function AccountPage() {
  const t = useT();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  async function del() {
    try { await services.auth.deleteAccount(pw); await logout(); }
    catch (e) { setErr((e as Error).message); }
  }
  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('account')} back="/settings" />
        <Row icon="user" title={t('username')} sub={`@${user?.username}`} />
        <Row icon="mail" title={t('email')} sub={user?.email ?? '—'} />
        <Row icon="trash" title={t('delete_account')} sub={t('delete_account_hint')} danger onClick={() => { setPw(''); setErr(''); setOpen(true); }} />
      </div>
      {open && (
        <Dialog title={t('delete_account')} onClose={() => setOpen(false)}
          actions={<><button type="button" className="btn ghost" onClick={() => setOpen(false)}>{t('cancel')}</button><button type="button" className="btn danger" onClick={() => void del()}>{t('delete_account')}</button></>}>
          <p className="muted">{t('delete_account_body')}</p>
          <input className="input" type="password" autoComplete="current-password" placeholder={t('password')} aria-label={t('password')} value={pw} onChange={(e) => setPw(e.target.value)} />
          {err && <p className="error" role="alert">{err}</p>}
        </Dialog>
      )}
    </div>
  );
}
