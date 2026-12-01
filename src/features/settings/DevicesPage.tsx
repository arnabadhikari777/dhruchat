import { useEffect, useState } from 'react';
import { ConfirmDialog, ErrorState, PageHeader, Skeleton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { services } from '@/services';
import { relTime } from '@/lib/format';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import type { DeviceSession } from '@/types';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

export function DevicesPage() {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const [list, setList] = useState<DeviceSession[] | null>(null);
  const [err, setErr] = useState(false);
  const [revoke, setRevoke] = useState<DeviceSession | null>(null);
  const [all, setAll] = useState(false);
  const load = () => { setErr(false); services.auth.listSessions().then(setList).catch(() => setErr(true)); };
  useEffect(load, []);
  const others = (list ?? []).filter((d) => !d.current).length;

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('devices')} back="/settings" />
        <p className="muted" style={{ padding: '10px 16px', fontSize: 13 }}>{t('devices_hint')}</p>
        {err && <ErrorState text={t('load_failed')} onRetry={load} />}
        {!list && !err && <Skeleton rows={3} />}
        {list && (
          <div className={s.group}>
            {list.map((d) => (
              <div key={d.id} className={s.row}>
                <Icon name="device" />
                <span className="grow"><strong>{d.label}</strong>{d.current && <> · <span style={{ color: 'var(--ok)' }}>{t('this_device')}</span></>}<br />
                  <span className="muted" style={{ fontSize: 13 }}>{d.platform} · {d.location} · {d.current ? t('active_now') : relTime(d.lastActive)}</span></span>
                {!d.current && <button className="btn ghost" style={{ minHeight: 36, fontSize: 14 }} onClick={() => setRevoke(d)}>{t('revoke')}</button>}
              </div>
            ))}
          </div>
        )}
        {others > 0 && <div style={{ padding: '0 12px' }}><button type="button" className="btn danger block" onClick={() => setAll(true)}>{t('logout_others')}</button></div>}
      </div>
      {revoke && <ConfirmDialog title={t('revoke')} body={revoke.label} danger confirmLabel={t('revoke')} cancelLabel={t('cancel')} onClose={() => setRevoke(null)} onConfirm={() => void services.auth.revokeSession(revoke.id).then(() => { toast(t('device_signed_out')); load(); })} />}
      {all && <ConfirmDialog title={t('logout_others')} body={t('logout_others_body')} danger confirmLabel={t('logout_others')} cancelLabel={t('cancel')} onClose={() => setAll(false)} onConfirm={() => void services.auth.logoutAll().then(() => { toast(t('device_signed_out')); load(); })} />}
    </div>
  );
}
