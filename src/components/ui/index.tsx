import { useEffect, type ReactNode } from 'react';
type RN = ReactNode;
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

export function ActionSheet({ actions, onClose, header }: { actions: SheetAction[]; onClose(): void; header?: ReactNode }) {
  useEscape(onClose);
  return (
    <div className={s.scrim} onClick={onClose}>
      <div className={`${s.sheet} ${s.tall}`} role="menu" onClick={(e) => e.stopPropagation()}>
        {header}
        {actions.map((a) => (
          <button key={a.label} role="menuitem" type="button" className={`${s.sheetItem} ${a.danger ? s.danger : ''}`} onClick={() => { a.onClick(); onClose(); }}>
            <Icon name={a.icon} /> {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────── Shared building blocks ───────── */

function useEscape(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
}

export function Dialog({ title, children, actions, onClose }: { title: string; children?: RN; actions?: RN; onClose(): void }) {
  useEscape(onClose);
  return (
    <div className={s.dialogScrim} onClick={onClose}>
      <div className={s.dialog} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
        {actions && <div className={s.dialogActions}>{actions}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, body, confirmLabel, cancelLabel, danger, onConfirm, onClose }: {
  title: string; body?: string; confirmLabel: string; cancelLabel: string; danger?: boolean; onConfirm(): void; onClose(): void;
}) {
  return (
    <Dialog
      title={title} onClose={onClose}
      actions={<>
        <button type="button" className="btn ghost" onClick={onClose}>{cancelLabel}</button>
        <button type="button" className={`btn ${danger ? 'danger' : ''}`} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
      </>}
    >
      {body && <p className="muted">{body}</p>}
    </Dialog>
  );
}

/** Full-height sheet (full screen on phones, centered panel on desktop) for forms and pickers. */
export function FullSheet({ title, onClose, children, footer }: { title: string; onClose(): void; children: RN; footer?: RN }) {
  const t = useT();
  useEscape(onClose);
  return (
    <div className={s.fullSheet} role="dialog" aria-modal="true" aria-label={title}>
      <header className={s.header}>
        <IconButton icon="x" label={t('close')} onClick={onClose} />
        <h1>{title}</h1>
      </header>
      <div className={s.fullBody}>{children}</div>
      {footer ? <div className={s.fullFoot}>{footer}</div> : <div />}
    </div>
  );
}

export function Skeleton({ rows = 6 }: { rows?: number }) {
  const t = useT();
  return (
    <div aria-busy="true" aria-label={t('loading')}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={s.skelRow}>
          <div className={s.skel} style={{ width: 44, height: 44, borderRadius: '50%' }} />
          <div style={{ flex: 1, display: 'grid', gap: 8 }}>
            <div className={s.skel} style={{ height: 12, width: `${55 + ((i * 13) % 30)}%` }} />
            <div className={s.skel} style={{ height: 10, width: `${35 + ((i * 17) % 40)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ text, onRetry }: { text: string; onRetry?: () => void }) {
  const t = useT();
  return (
    <div className={s.errorBox} role="alert">
      <Icon name="alert" size={34} />
      <p>{text}</p>
      {onRetry && <button type="button" className="btn ghost" onClick={onRetry}><Icon name="refresh" size={18} />{t('retry')}</button>}
    </div>
  );
}

export function Banner({ icon = 'info', children, info }: { icon?: IconName; children: RN; info?: boolean }) {
  return <div className={`${s.banner} ${info ? s.info : ''}`} role="status"><Icon name={icon} size={18} />{children}</div>;
}

export function Chip({ children, tone }: { children: RN; tone?: 'ok' | 'bad' }) {
  return <span className={`${s.chip} ${tone ? s[tone] : ''}`}>{children}</span>;
}

export function Progress({ value }: { value: number }) {
  return <div className={s.progress} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${value}%` }} /></div>;
}

export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange(v: T): void }) {
  return (
    <div className={s.tabs} role="tablist">
      {options.map((o) => <button key={o.value} type="button" role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

export function SectionTitle({ children }: { children: RN }) { return <div className={s.section}>{children}</div>; }

export function Row({ icon, title, sub, right, onClick, danger, to }: { icon?: IconName; title: string; sub?: string; right?: RN; onClick?: () => void; danger?: boolean; to?: string }) {
  const nav = useNavigate();
  const inner = (
    <>
      {icon && <Icon name={icon} />}
      <span className="grow"><strong style={danger ? { color: 'var(--danger)' } : undefined}>{title}</strong>{sub && <span className="sub">{sub}</span>}</span>
      {right}
    </>
  );
  if (onClick || to) return <button type="button" className={s.listRow} onClick={() => (to ? nav(to) : onClick?.())}>{inner}</button>;
  return <div className={s.listRow}>{inner}</div>;
}
export const ui = s;
