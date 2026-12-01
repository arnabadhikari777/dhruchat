import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionSheet, Avatar, Chip, ConfirmDialog, Dialog, EmptyState, IconButton, PageHeader, Row, Skeleton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useChat } from '@/store/chat';
import { useCalls } from '@/store/calls';
import { usePeople } from '@/store/people';
import { useSafety } from '@/store/safety';
import { useAuth } from '@/store/auth';
import { useUi } from '@/store/ui';
import { services } from '@/services';
import { relTime } from '@/lib/format';
import { useT } from '@/i18n';
import { ReportDialog } from './ReportDialog';
import l from '@/layout/layout.module.css';

export function ProfilePage() {
  const { userId = '' } = useParams();
  const t = useT();
  const nav = useNavigate();
  const toast = useUi((u) => u.toast);
  const me = useAuth((a) => a.user);
  const user = usePeople((p) => p.byId[userId]);
  const [loading, setLoading] = useState(true);
  const ensureDirect = useChat((c) => c.ensureDirect);
  const startCall = useCalls((c) => c.start);
  const { block, unblock, sendRequest } = useSafety.getState();
  const sent = useSafety((s) => s.sent);
  const privacy = useSafety((s) => s.privacy);
  const [menu, setMenu] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [report, setReport] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [reqText, setReqText] = useState('');

  useEffect(() => {
    setLoading(true);
    void usePeople.getState().refresh([userId]).finally(() => setLoading(false));
    void useSafety.getState().load();
  }, [userId]);

  if (userId === 'me' || userId === me?.id) { nav('/settings/profile', { replace: true }); return null; }
  if (loading && !user) return <div className={l.page}><Skeleton rows={3} /></div>;
  if (!user) return <EmptyState icon="user" text={t('user_not_found')} />;

  const limited = user.accountType === 'private' && !user.isContact; // private account: details hidden until connected
  const requested = sent.includes(user.id);
  const hideSeen = privacy?.whoCanSeeLastSeen === 'nobody';
  const presence = user.online ? t('online') : user.lastSeen && !limited && !hideSeen ? `${t('last_seen')} ${relTime(user.lastSeen)}` : '';

  async function message() {
    try { const id = await ensureDirect(user.id); nav(`/chats/${id}`); }
    catch { setReqOpen(true); }
  }

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={user.name} back>
          <IconButton icon="more" label={t('more')} onClick={() => setMenu(true)} />
        </PageHeader>
        <div style={{ height: 130, background: !limited && user.coverUrl ? `center / cover url("${user.coverUrl}")` : 'linear-gradient(135deg, var(--brand), var(--brand-strong))' }} />
        <div style={{ display: 'grid', justifyItems: 'center', gap: 6, padding: '0 16px 18px', background: 'var(--surface)', marginTop: -44 }}>
          <div style={{ border: '4px solid var(--surface)', borderRadius: '50%' }}><Avatar id={user.id} name={user.name} src={user.avatarUrl} size={88} online={user.online && !limited} /></div>
          <h2>{user.name}</h2>
          <span className="muted">@{user.username}</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Chip>{user.accountType === 'private' ? <><Icon name="lock" size={13} /> {t('account_private')}</> : <><Icon name="globe" size={13} /> {t('account_public')}</>}</Chip>
            {user.isContact && <Chip tone="ok">{t('contact')}</Chip>}
            {user.blocked && <Chip tone="bad">{t('blocked')}</Chip>}
            {presence && <Chip>{presence}</Chip>}
          </div>
          {!limited && user.bio && <p style={{ textAlign: 'center' }}>{user.bio}</p>}
          {limited && <p className="muted" style={{ textAlign: 'center' }}>{t('private_profile_hint')}</p>}
          {user.blocked ? (
            <button type="button" className="btn ghost" onClick={() => void unblock(user.id)}>{t('unblock')}</button>
          ) : (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
              {limited ? (
                <button type="button" className="btn" disabled={requested} onClick={() => setReqOpen(true)}><Icon name="send" size={18} />{requested ? t('request_sent') : t('request_to_message')}</button>
              ) : (
                <>
                  <button type="button" className="btn" onClick={() => void message()}><Icon name="chat" size={18} />{t('message')}</button>
                  <button type="button" className="btn ghost" onClick={() => void startCall(user.id, 'voice')}><Icon name="phone" size={18} />{t('voice_call')}</button>
                  <button type="button" className="btn ghost" onClick={() => void startCall(user.id, 'video')}><Icon name="video" size={18} />{t('video_call')}</button>
                </>
              )}
            </div>
          )}
        </div>
        {!limited && <Row icon="info" title={t('about')} sub={user.bio ?? t('no_about')} />}
        {requested && <p className="muted" style={{ padding: 16 }}>{t('request_pending_note')}</p>}
      </div>

      {menu && (
        <ActionSheet
          onClose={() => setMenu(false)}
          actions={[
            { icon: 'userPlus', label: user.isContact ? t('contact_remove') : t('contact_add'), onClick: () => { void services.people.addContact(user.id, !user.isContact).then(() => usePeople.getState().refresh([user.id])); } },
            { icon: 'flag', label: t('report'), onClick: () => setReport(true) },
            user.blocked ? { icon: 'ban', label: t('unblock'), onClick: () => void unblock(user.id) } : { icon: 'ban', label: t('block'), danger: true, onClick: () => setConfirmBlock(true) },
          ]}
        />
      )}
      {confirmBlock && <ConfirmDialog title={`${t('block')} ${user.name}?`} body={t('block_body')} danger confirmLabel={t('block')} cancelLabel={t('cancel')} onClose={() => setConfirmBlock(false)} onConfirm={() => { void block(user.id).then(() => toast(t('blocked_toast'))); }} />}
      {report && <ReportDialog userId={user.id} onClose={() => setReport(false)} />}
      {reqOpen && (
        <Dialog
          title={t('request_to_message')} onClose={() => setReqOpen(false)}
          actions={<><button type="button" className="btn ghost" onClick={() => setReqOpen(false)}>{t('cancel')}</button>
            <button type="button" className="btn" disabled={!reqText.trim()} onClick={() => { void sendRequest(user.id, reqText).then(() => { toast(t('request_sent')); setReqOpen(false); }).catch((e: Error) => toast(e.message)); }}>{t('send')}</button></>}
        >
          <p className="muted">{t('request_hint')}</p>
          <textarea className="input" rows={3} maxLength={200} value={reqText} aria-label={t('request_hint')} onChange={(e) => setReqText(e.target.value)} />
        </Dialog>
      )}
    </div>
  );
}
