import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { services } from '@/services';
import { listStamp } from '@/lib/format';
import { useT } from '@/i18n';
import type { DeviceSession } from '@/types';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

export function DevicesPage() {
  const t = useT();
  const [list, setList] = useState<DeviceSession[]>([]);
  const load = () => services.auth.listSessions().then(setList);
  useEffect(() => { void load(); }, []);

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('devices')} back="/settings" />
        <div className={s.group}>
          {list.map((d) => (
            <div key={d.id} className={s.row}>
              <Icon name="device" />
              <span className="grow"><strong>{d.label}</strong><br /><span className="muted">{d.current ? t('this_device') : listStamp(d.lastActive)}</span></span>
              {!d.current && <button className="btn ghost" style={{ minHeight: 36, fontSize: 14 }} onClick={() => services.auth.revokeSession(d.id).then(load)}>{t('revoke')}</button>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
