import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, Segmented, SectionTitle, Skeleton, Switch } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useSafety } from '@/store/safety';
import { useT } from '@/i18n';
import type { AccountType, Audience } from '@/types';
import s from './settings.module.css';
import l from '@/layout/layout.module.css';

export function PrivacyPage() {
  const t = useT();
  const p = useSafety((x) => x.privacy);
  const load = useSafety((x) => x.load);
  const setPrivacy = useSafety((x) => x.setPrivacy);
  const blocked = useSafety((x) => x.blocked.length);
  useEffect(() => { void load(); }, [load]);
  const aud = (): { value: Audience; label: string }[] => [
    { value: 'everyone', label: t('privacy_everyone') }, { value: 'contacts', label: t('privacy_contacts') }, { value: 'nobody', label: t('privacy_nobody') },
  ];
  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('privacy')} back="/settings" />
        {!p ? <Skeleton rows={4} /> : (
          <>
            <SectionTitle>{t('account_type')}</SectionTitle>
            <div className={s.group}><div className={s.row} style={{ display: 'grid', gap: 8 }}>
              <Segmented<AccountType> value={p.accountType} onChange={(v) => void setPrivacy({ accountType: v })} options={[{ value: 'public', label: t('account_public') }, { value: 'private', label: t('account_private') }]} />
              <small className="muted">{p.accountType === 'private' ? t('account_private_hint') : t('account_public_hint')}</small>
            </div></div>

            {([['whoCanContact', 'who_contact'], ['whoCanSeeProfile', 'who_profile'], ['whoCanSeeLastSeen', 'who_lastseen']] as const).map(([key, label]) => (
              <div key={key}>
                <SectionTitle>{t(label)}</SectionTitle>
                <div className={s.group}><div className={s.row}><Segmented<Audience> value={p[key]} onChange={(v) => void setPrivacy({ [key]: v })} options={aud()} /></div></div>
              </div>
            ))}
            <SectionTitle>{t('read_receipts')}</SectionTitle>
            <div className={s.group}><div className={s.row}><span className="grow">{t('read_receipts')}<br /><small className="muted">{t('read_receipts_hint')}</small></span><Switch checked={p.readReceipts} onChange={(v) => void setPrivacy({ readReceipts: v })} label={t('read_receipts')} /></div></div>
            <div className={s.group}><Link to="/settings/blocked" className={s.row}><Icon name="ban" /><span className="grow" style={{ flex: 1 }}>{t('blocked_users')}</span><span className="muted">{blocked}</span><Icon name="back" size={16} className="flipx" /></Link></div>
          </>
        )}
      </div>
    </div>
  );
}
