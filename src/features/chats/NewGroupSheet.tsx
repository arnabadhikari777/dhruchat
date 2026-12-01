import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FullSheet } from '@/components/ui';
import { useChat } from '@/store/chat';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import { PeoplePicker } from './PeoplePicker';
import s from './chats.module.css';

export function NewGroupSheet({ onClose }: { onClose(): void }) {
  const t = useT();
  const nav = useNavigate();
  const toast = useUi((u) => u.toast);
  const createGroup = useChat((c) => c.createGroup);
  const [step, setStep] = useState<1 | 2>(1);
  const [members, setMembers] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit() {
    if (!title.trim()) { setErr(t('group_need_name')); return; }
    setBusy(true);
    try {
      const id = await createGroup({ title, memberIds: members, description: desc.trim() || undefined });
      toast(t('group_created')); onClose(); nav(`/chats/${id}`);
    } catch (e) { setErr(e instanceof Error ? e.message : t('error_generic')); setBusy(false); }
  }

  return (
    <FullSheet
      title={t('new_group')} onClose={onClose}
      footer={step === 1 ? (
        <button type="button" className="btn" disabled={!members.length} onClick={() => setStep(2)}>{t('next')} ({members.length})</button>
      ) : (
        <><button type="button" className="btn ghost" onClick={() => setStep(1)}>{t('back')}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => void submit()}>{t('create')}</button></>
      )}
    >
      {step === 1 ? (
        <PeoplePicker selected={members} onToggle={(u) => setMembers((x) => (x.includes(u.id) ? x.filter((i) => i !== u.id) : [...x, u.id]))} />
      ) : (
        <div className={s.fieldPad}>
          <label className="field"><span>{t('group_name')}</span><input className="input" value={title} maxLength={60} onChange={(e) => { setTitle(e.target.value); setErr(''); }} /></label>
          <label className="field"><span>{t('group_desc')}</span><textarea className="input" rows={3} value={desc} maxLength={300} onChange={(e) => setDesc(e.target.value)} /></label>
          {err && <p className="error" role="alert">{err}</p>}
        </div>
      )}
    </FullSheet>
  );
}
