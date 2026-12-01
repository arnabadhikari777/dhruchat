import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionSheet, Avatar, Chip, ConfirmDialog, EmptyState, FullSheet, PageHeader, Row, SectionTitle, Segmented } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useChat } from '@/store/chat';
import { usePeople } from '@/store/people';
import { useCalls } from '@/store/calls';
import { useUi } from '@/store/ui';
import { services } from '@/services';
import { useT } from '@/i18n';
import type { GroupPolicy, User } from '@/types';
import { PeoplePicker } from './PeoplePicker';
import s from './chats.module.css';

export function GroupInfoPage() {
  const { chatId = '' } = useParams();
  const t = useT();
  const nav = useNavigate();
  const toast = useUi((u) => u.toast);
  const chat = useChat((c) => c.chats.find((x) => x.id === chatId));
  const people = usePeople((p) => p.byId);
  const startCall = useCalls((c) => c.start);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [memberMenu, setMemberMenu] = useState<string | null>(null);
  const [leave, setLeave] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [addIds, setAddIds] = useState<string[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);

  if (!chat || chat.type !== 'group') return <EmptyState icon="users" text={t('not_found')} />;
  const isAdmin = !!chat.adminIds?.includes('me');
  const perms = chat.permissions ?? { whoCanSend: 'everyone', whoCanEditInfo: 'everyone', whoCanAddMembers: 'everyone' } as const;
  const canEdit = isAdmin || perms.whoCanEditInfo === 'everyone';
  const canAdd = isAdmin || perms.whoCanAddMembers === 'everyone';

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try { const r = await fn(); if (r && typeof r === 'object' && 'id' in r) useChat.getState().patchChat(r as never); if (ok) toast(ok); }
    catch (e) { toast(e instanceof Error ? e.message : t('error_generic')); }
  };
  const setPerm = (patch: Partial<typeof perms>) => run(() => services.chat.updateGroup(chat.id, { permissions: { ...perms, ...patch } }));
  const name = (id: string) => (id === 'me' ? t('you') : people[id]?.name ?? id);

  return (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <PageHeader title={t('group_info')} back={`/chats/${chat.id}`} />
      <div style={{ display: 'grid', justifyItems: 'center', gap: 6, padding: 20, background: 'var(--surface)' }}>
        <Avatar id={chat.id} name={chat.title} src={chat.avatarUrl} size={88} />
        <h2>{chat.title}</h2>
        {chat.description && <p className="muted" style={{ textAlign: 'center' }}>{chat.description}</p>}
        <div className={s.row2}>
          <button type="button" className="btn ghost" onClick={() => void startCall(chat.memberIds.find((i) => i !== 'me')!, 'voice', { title: chat.title, memberIds: chat.memberIds.filter((i) => i !== 'me') })}><Icon name="phone" size={18} />{t('voice_call')}</button>
          <button type="button" className="btn ghost" onClick={() => void startCall(chat.memberIds.find((i) => i !== 'me')!, 'video', { title: chat.title, memberIds: chat.memberIds.filter((i) => i !== 'me') })}><Icon name="video" size={18} />{t('video_call')}</button>
        </div>
        {canEdit && <button type="button" className="btn ghost" onClick={() => { setTitle(chat.title); setDesc(chat.description ?? ''); setEditing(true); }}><Icon name="edit" size={18} />{t('edit')}</button>}
      </div>

      <SectionTitle>{chat.memberIds.length} {t('group_members_n')}</SectionTitle>
      {canAdd && <Row icon="userPlus" title={t('group_add_members')} onClick={() => { setAddIds([]); setAdding(true); }} />}
      {chat.memberIds.map((id) => (
        <Row
          key={id} title={name(id)} sub={people[id] ? `@${people[id].username}` : undefined}
          right={<>{id === chat.ownerId ? <Chip>{t('group_owner')}</Chip> : chat.adminIds?.includes(id) ? <Chip>{t('group_admin')}</Chip> : null}</>}
          onClick={id === 'me' ? undefined : () => setMemberMenu(id)}
        />
      ))}

      {isAdmin && (
        <>
          <SectionTitle>{t('group_permissions')}</SectionTitle>
          {([['whoCanSend', 'group_who_send'], ['whoCanEditInfo', 'group_who_edit'], ['whoCanAddMembers', 'group_who_add']] as const).map(([key, label]) => (
            <div key={key} className="card" style={{ margin: '0 12px 10px', display: 'grid', gap: 8 }}>
              <strong>{t(label)}</strong>
              <Segmented<GroupPolicy> value={perms[key]} options={[{ value: 'everyone', label: t('all_members') }, { value: 'admins', label: t('admins_only') }]} onChange={(v) => void setPerm({ [key]: v })} />
            </div>
          ))}
        </>
      )}
      <div style={{ height: 12 }} />
      <Row icon="logout" title={t('group_leave')} danger onClick={() => setLeave(true)} />

      {editing && (
        <FullSheet title={t('edit')} onClose={() => setEditing(false)} footer={<button type="button" className="btn" disabled={!title.trim()} onClick={() => { void run(() => services.chat.updateGroup(chat.id, { title: title.trim(), description: desc.trim() || undefined })); setEditing(false); }}>{t('save')}</button>}>
          <div className={s.fieldPad}>
            <label className="field"><span>{t('group_name')}</span><input className="input" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} /></label>
            <label className="field"><span>{t('group_desc')}</span><textarea className="input" rows={3} value={desc} maxLength={300} onChange={(e) => setDesc(e.target.value)} /></label>
          </div>
        </FullSheet>
      )}
      {adding && (
        <FullSheet title={t('group_add_members')} onClose={() => setAdding(false)} footer={<button type="button" className="btn" disabled={!addIds.length} onClick={() => { void run(() => services.chat.addMembers(chat.id, addIds)); void usePeople.getState().ensure(addIds); setAdding(false); }}>{t('add')} ({addIds.length})</button>}>
          <PeoplePicker exclude={chat.memberIds} selected={addIds} onToggle={(u: User) => setAddIds((x) => (x.includes(u.id) ? x.filter((i) => i !== u.id) : [...x, u.id]))} />
        </FullSheet>
      )}
      {memberMenu && (
        <ActionSheet
          onClose={() => setMemberMenu(null)}
          actions={[
            { icon: 'user', label: t('view_profile'), onClick: () => nav(`/people/${memberMenu}`) },
            ...(isAdmin ? [
              chat.adminIds?.includes(memberMenu)
                ? { icon: 'userMinus' as const, label: t('group_remove_admin'), onClick: () => void run(() => services.chat.setAdmin(chat.id, memberMenu, false)) }
                : { icon: 'crown' as const, label: t('group_make_admin'), onClick: () => void run(() => services.chat.setAdmin(chat.id, memberMenu, true)) },
              { icon: 'trash' as const, label: t('group_remove_member'), danger: true, onClick: () => setRemoving(memberMenu) },
            ] : []),
          ]}
        />
      )}
      {removing && <ConfirmDialog title={t('group_remove_member')} body={name(removing)} danger confirmLabel={t('remove')} cancelLabel={t('cancel')} onClose={() => setRemoving(null)} onConfirm={() => void run(() => services.chat.removeMember(chat.id, removing))} />}
      {leave && <ConfirmDialog title={t('group_leave')} body={t('group_leave_body')} danger confirmLabel={t('group_leave')} cancelLabel={t('cancel')} onClose={() => setLeave(false)} onConfirm={() => { void services.chat.leaveGroup(chat.id).then(() => { useChat.getState().removeChat(chat.id); nav('/chats'); }); }} />}
    </div>
  );
}
