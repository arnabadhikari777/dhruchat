import { useEffect, useState } from 'react';
import { Banner, PageHeader, SectionTitle, Skeleton, Switch } from '@/components/ui';
import { useNotifications } from '@/store/notifications';
import { useUi } from '@/store/ui';
import { services } from '@/services';
import { useT, type TKey } from '@/i18n';
import type { NotificationPrefs } from '@/types';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

const CATS: { k: keyof NotificationPrefs; label: TKey }[] = [
  { k: 'message', label: 'nc_message' }, { k: 'group', label: 'nc_group' }, { k: 'call', label: 'nc_call' },
  { k: 'missed_call', label: 'nc_missed' }, { k: 'request', label: 'nc_request' }, { k: 'story', label: 'nc_story' }, { k: 'system', label: 'nc_system' },
];

export function NotificationSettingsPage() {
  const t = useT();
  const prefs = useNotifications((n) => n.prefs);
  const load = useNotifications((n) => n.load);
  const setPrefs = useNotifications((n) => n.setPrefs);
  const ui = useUi();
  const [perm, setPerm] = useState(services.push.permission());
  const [note, setNote] = useState('');
  useEffect(() => { void load(); }, [load]);

  async function enable() {
    setNote('');
    const r = await services.push.requestPermission();
    setPerm(r);
    if (r === 'granted') {
      try { await services.push.subscribe(); }
      catch { setNote(t('push_backend_note')); }
    }
  }

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('notif_settings')} back="/settings" />
        <SectionTitle>{t('push')}</SectionTitle>
        <div className={s.group}>
          <div className={s.row} style={{ display: 'grid', gap: 8 }}>
            <span><strong>{t('browser_permission')}:</strong> {perm === 'unsupported' ? t('push_unsupported') : perm === 'granted' ? t('perm_granted') : perm === 'denied' ? t('perm_denied') : t('perm_default')}</span>
            {perm !== 'unsupported' && perm !== 'granted' && perm !== 'denied' && <button type="button" className="btn" onClick={() => void enable()}>{t('push_enable')}</button>}
            {perm === 'denied' && <small className="muted">{t('push_denied_hint')}</small>}
            {perm === 'granted' && <button type="button" className="btn ghost" onClick={() => void enable()}>{t('push_subscribe')}</button>}
          </div>
        </div>
        <Banner info icon="info">{note || t('push_backend_note')}</Banner>

        <SectionTitle>{t('nc_title')}</SectionTitle>
        {!prefs ? <Skeleton rows={4} /> : (
          <div className={s.group}>
            {CATS.map((c) => <div key={c.k} className={s.row}><span className="grow">{t(c.label)}</span><Switch checked={prefs[c.k]} onChange={(v) => void setPrefs({ [c.k]: v })} label={t(c.label)} /></div>)}
            <div className={s.row}><span className="grow">{t('nc_preview')}<br /><small className="muted">{t('nc_preview_hint')}</small></span><Switch checked={prefs.preview} onChange={(v) => void setPrefs({ preview: v })} label={t('nc_preview')} /></div>
          </div>
        )}
        <SectionTitle>{t('sound')}</SectionTitle>
        <div className={s.group}><div className={s.row}><span className="grow">{t('sound')}</span><Switch checked={ui.soundOn} onChange={ui.setSound} label={t('sound')} /></div></div>
      </div>
    </div>
  );
}
