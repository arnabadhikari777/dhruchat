import { useEffect, useState } from 'react';
import { PageHeader, SectionTitle, Segmented, Skeleton, Switch } from '@/components/ui';
import { services } from '@/services';
import { useT } from '@/i18n';
import type { StorageSettings } from '@/types';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

export function StoragePage() {
  const t = useT();
  const [v, setV] = useState<StorageSettings | null>(null);
  useEffect(() => { void services.storage.get().then(setV); }, []);
  const patch = (p: Partial<StorageSettings>) => { setV((x) => (x ? { ...x, ...p } : x)); void services.storage.set(p).then(setV); };
  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('storage_media')} back="/settings" />
        {!v ? <Skeleton rows={3} /> : (
          <>
            <SectionTitle>{t('auto_download')}</SectionTitle>
            <div className={s.group}><div className={s.row} style={{ display: 'grid', gap: 8 }}>
              <Segmented<StorageSettings['autoDownload']> value={v.autoDownload} onChange={(x) => patch({ autoDownload: x })} options={[{ value: 'wifi', label: t('ad_wifi') }, { value: 'always', label: t('ad_always') }, { value: 'never', label: t('ad_never') }]} />
              <small className="muted">{t('auto_download_hint')}</small>
            </div></div>
            <SectionTitle>{t('image_quality')}</SectionTitle>
            <div className={s.group}><div className={s.row}><Segmented<StorageSettings['imageQuality']> value={v.imageQuality} onChange={(x) => patch({ imageQuality: x })} options={[{ value: 'standard', label: t('iq_standard') }, { value: 'high', label: t('iq_high') }]} /></div></div>
            <div className={s.group}><div className={s.row}><span className="grow">{t('data_saver')}<br /><small className="muted">{t('data_saver_hint')}</small></span><Switch checked={v.dataSaver} onChange={(x) => patch({ dataSaver: x })} label={t('data_saver')} /></div></div>
            <p className="muted" style={{ padding: '4px 16px 16px', fontSize: 13 }}>{t('storage_note')}</p>
          </>
        )}
      </div>
    </div>
  );
}
