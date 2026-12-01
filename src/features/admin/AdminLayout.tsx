import { Suspense } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Skeleton, Toasts } from '@/components/ui';
import { useT, type TKey } from '@/i18n';
import s from './admin.module.css';

const items: { to: string; icon: IconName; label: TKey; end?: boolean }[] = [
  { to: '/admin', icon: 'dashboard', label: 'adm_overview', end: true },
  { to: '/admin/users', icon: 'users', label: 'adm_users' },
  { to: '/admin/reports', icon: 'flag', label: 'adm_reports' },
  { to: '/admin/moderation', icon: 'shield', label: 'adm_moderation' },
  { to: '/admin/notifications', icon: 'megaphone', label: 'adm_notifications' },
  { to: '/admin/settings', icon: 'sliders', label: 'adm_settings' },
  { to: '/admin/log', icon: 'list', label: 'adm_log' },
];

/**
 * Admin area: separate shell and navigation from the user app.
 * PHASE 1: no real authorization. The future server MUST enforce admin roles on every /admin API call.
 */
export function AdminLayout() {
  const t = useT();
  return (
    <div className={s.shell}>
      <header className={s.top}>
        <Icon name="shield" /><strong>Dhru {t('adm_title')}</strong>
        <span className={s.tag}>{t('adm_demo_tag')}</span>
        <Link to="/settings" aria-label={t('adm_exit')}><Icon name="logout" /></Link>
      </header>
      <nav className={s.nav} aria-label={t('nav_admin')}>
        {items.map((i) => <NavLink key={i.to} to={i.to} end={i.end}><Icon name={i.icon} size={18} />{t(i.label)}</NavLink>)}
      </nav>
      <main className={s.body}><div className={s.inner}><p className="muted" style={{ fontSize: 13 }}>{t('adm_no_auth_note')}</p><Suspense fallback={<Skeleton rows={4} />}><Outlet /></Suspense></div></main>
      <Toasts />
    </div>
  );
}
