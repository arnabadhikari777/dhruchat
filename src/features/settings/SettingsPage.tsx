import { Link } from 'react-router-dom';
import { Avatar, PageHeader, NotificationBell, Segmented, Switch } from '@/components/ui';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useAuth } from '@/store/auth';
import { useUi, type Theme } from '@/store/ui';
import { useT } from '@/i18n';
import type { Lang } from '@/i18n';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

function LinkRow({ to, icon, label }: { to: string; icon: IconName; label: string }) {
  return <Link to={to} className={s.row}><Icon name={icon} /><span className="grow" style={{ flex: 1 }}>{label}</span><Icon name="back" size={16} className="flipx" /></Link>;
}

export function SettingsPage() {
  const t = useT();
  const { user, logout } = useAuth();
  const ui = useUi();

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('settings_title')}><NotificationBell /></PageHeader>

        {user && (
          <Link to="/settings/profile" className={`${s.group} ${s.me}`}>
            <Avatar id={user.id} name={user.name} src={user.avatarUrl} size={56} />
            <span style={{ flex: 1 }}><strong>{user.name}</strong><br /><span className="muted">@{user.username}</span></span>
            <Icon name="back" size={16} className="flipx" />
          </Link>
        )}

        <div className={s.group}>
          <div className={s.row}><span className="grow">{t('theme')}</span>
            <Segmented<Theme> value={ui.theme} onChange={ui.setTheme} options={[
              { value: 'light', label: t('theme_light') }, { value: 'dark', label: t('theme_dark') }, { value: 'system', label: t('theme_system') },
            ]} />
          </div>
          <div className={s.row}><span className="grow">{t('language')}</span>
            <Segmented<Lang> value={ui.lang} onChange={ui.setLang} options={[{ value: 'en', label: 'English' }, { value: 'bn', label: 'বাংলা' }]} />
          </div>
        </div>

        <div className={s.group}>
          <div className={s.row}><span className="grow">{t('sound')}</span><Switch checked={ui.soundOn} onChange={ui.setSound} label={t('sound')} /></div>
          <div className={s.row}><span className="grow">{t('push')}</span><Switch checked={ui.pushOn} onChange={ui.setPush} label={t('push')} /></div>
        </div>

        <div className={s.group}>
          <LinkRow to="/settings/password" icon="lock" label={t('change_password')} />
          <LinkRow to="/settings/devices" icon="device" label={t('devices')} />
          <LinkRow to="/updates" icon="info" label={t('whats_new')} />
        </div>

        <div className={s.group}>
          <button className={`${s.row} ${s.dangerRow}`} onClick={() => void logout()}><Icon name="logout" />{t('sign_out')}</button>
        </div>
      </div>
    </div>
  );
}
