import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { useUi } from '@/store/ui';
import { useNotifications } from '@/store/notifications';
import { useT } from '@/i18n';
import s from './ui.module.css';

const hue = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

export function Avatar({ id, name, src, size = 44, online }: { id: string; name: string; src?: string; size?: number; online?: boolean }) {
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span className={s.avatar} style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hue(id)} 38% 38%)` }}>
      {src ? <img src={src} alt="" /> : initials}
      {online && <i className={s.dot} />}
    </span>
  );
}

export function Badge({ count, float }: { count: number; float?: boolean }) {
  if (count <= 0) return null;
  return <span className={`${s.badge} ${float ? s.badgeFloat : ''}`} aria-label={`${count} unread`}>{count > 99 ? '99+' : count}</span>;
}

export function EmptyState({ icon, text, children }: { icon: IconName; text: string; children?: ReactNode }) {
  return (
    <div className={s.empty}>
      <Icon name={icon} size={36} />
      <p>{text}</p>
      {children}
    </div>
  );
}

export function IconButton({ icon, label, onClick, badge, disabled }: { icon: IconName; label: string; onClick?: () => void; badge?: number; disabled?: boolean }) {
  return (
    <button type="button" className={s.iconBtn} aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      <Icon name={icon} />
      {badge ? <Badge count={badge} float /> : null}
    </button>
  );
}

export function PageHeader({ title, back, children }: { title: string; back?: boolean | string; children?: ReactNode }) {
  const nav = useNavigate();
  const t = useT();
  return (
    <header className={s.header}>
      {back ? <IconButton icon="back" label={t('back')} onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))} /> : null}
      <h1>{title}</h1>
      {children}
    </header>
  );
}

/** Bell: pressing it marks everything read, zeroes the badge instantly, then opens the list. */
export function NotificationBell() {
  const nav = useNavigate();
  const t = useT();
  const unread = useNotifications((n) => n.unread);
  const markAllRead = useNotifications((n) => n.markAllRead);
  return (
    <IconButton
      icon="bell" label={t('notifications')} badge={unread}
      onClick={() => { markAllRead(); nav('/notifications'); }}
    />
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange(v: T): void }) {
  return (
    <div className={s.seg} role="group">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange(v: boolean): void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className={s.switch} onClick={() => onChange(!checked)} />;
}

export function Toasts() {
  const toasts = useUi((u) => u.toasts);
  return (
    <div className={s.toasts} role="status" aria-live="polite">
      {toasts.map((x) => <div key={x.id} className={s.toast}>{x.text}</div>)}
    </div>
  );
}

export interface SheetAction { icon: IconName; label: string; onClick(): void; danger?: boolean }

export function ActionSheet({ actions, onClose }: { actions: SheetAction[]; onClose(): void }) {
  return (
    <div className={s.scrim} onClick={onClose}>
      <div className={s.sheet} role="menu" onClick={(e) => e.stopPropagation()}>
        {actions.map((a) => (
          <button key={a.label} role="menuitem" type="button" className={`${s.sheetItem} ${a.danger ? s.danger : ''}`} onClick={() => { a.onClick(); onClose(); }}>
            <Icon name={a.icon} /> {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
