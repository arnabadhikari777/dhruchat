import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionSheet, Avatar, IconButton, PageHeader } from '@/components/ui';
import { services } from '@/services';
import { useChat } from '@/store/chat';
import { useCalls } from '@/store/calls';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import type { User } from '@/types';
import l from '@/layout/layout.module.css';

export function ProfilePage() {
  const { userId = '' } = useParams();
  const t = useT();
  const nav = useNavigate();
  const toast = useUi((u) => u.toast);
  const ensureDirect = useChat((c) => c.ensureDirect);
  const start = useCalls((c) => c.start);
  const [user, setUser] = useState<User>();
  const [menu, setMenu] = useState(false);

  useEffect(() => { void services.people.get(userId).then(setUser); }, [userId]);
  if (!user) return <div className={l.page}><PageHeader title={t('loading')} back="/people" /></div>;

  return (
    <div className={l.page}>
      <div className={l.pageInner}>
        <PageHeader title={t('profile')} back="/people"><IconButton icon="more" label="More" onClick={() => setMenu(true)} /></PageHeader>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 6, padding: '32px 16px 20px', textAlign: 'center' }}>
          <Avatar id={user.id} name={user.name} src={user.avatarUrl} size={110} online={user.online} />
          <h2 style={{ fontSize: 24, fontWeight: 800, marginTop: 10 }}>{user.name}</h2>
          <span className="muted">@{user.username}</span>
          {user.bio && <p style={{ maxWidth: 420 }}>{user.bio}</p>}
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', padding: '0 16px' }}>
          <button className="btn" onClick={async () => nav(`/chats/${await ensureDirect(user.id)}`)}>{t('message')}</button>
          <button className="btn ghost" onClick={() => void start(user.id, 'voice')}>{t('voice_call')}</button>
          <button className="btn ghost" onClick={() => void start(user.id, 'video')}>{t('video_call')}</button>
        </div>
      </div>
      {menu && (
        <ActionSheet
          onClose={() => setMenu(false)}
          actions={[
            { icon: 'info', label: t('report'), onClick: () => toast(t('attach_soon')) },
            { icon: 'x', label: t('block'), danger: true, onClick: () => toast(t('attach_soon')) },
          ]}
        />
      )}
    </div>
  );
}
