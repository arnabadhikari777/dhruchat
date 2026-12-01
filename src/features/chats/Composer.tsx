import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionSheet, Banner, IconButton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useChat, useDrafts, previewOf } from '@/store/chat';
import { usePeople } from '@/store/people';
import { useUi } from '@/store/ui';
import { useRecorder } from '@/lib/useRecorder';
import { duration } from '@/lib/format';
import { useT } from '@/i18n';
import type { Chat } from '@/types';
import { ContactSheet, FilePreview, LocationSheet, PollSheet } from './Sheets';
import s from './chats.module.css';

const EMOJIS = ['😀', '😂', '😍', '🥹', '😎', '🤔', '😢', '😡', '👍', '🙏', '👏', '🎉', '❤️', '🔥', '✨', '💯'];
const MAX_BYTES = 25 * 1024 * 1024;

export function Composer({ chat, canSend }: { chat: Chat; canSend: boolean }) {
  const chatId = chat.id;
  const t = useT();
  const send = useChat((c) => c.send);
  const sendFile = useChat((c) => c.sendFile);
  const editMessage = useChat((c) => c.editMessage);
  const reply = useChat((c) => c.replyTo[chatId]);
  const editing = useChat((c) => c.editing[chatId]);
  const setReply = useChat((c) => c.setReply);
  const setEditing = useChat((c) => c.setEditing);
  const draft = useDrafts((d) => d.drafts[chatId] ?? '');
  const saveDraft = useDrafts((d) => d.set);
  const people = usePeople((p) => p.byId);
  const toast = useUi((u) => u.toast);
  const [text, setText] = useState(draft);
  const [emoji, setEmoji] = useState(false);
  const [attach, setAttach] = useState(false);
  const [sheet, setSheet] = useState<null | 'poll' | 'location' | 'contact'>(null);
  const [files, setFiles] = useState<File[]>([]);
  const ta = useRef<HTMLTextAreaElement>(null);
  const photoIn = useRef<HTMLInputElement>(null);
  const docIn = useRef<HTMLInputElement>(null);
  const rec = useRecorder();
  const closePreview = useCallback(() => setFiles([]), []);

  // Entering edit mode loads the message text into the box.
  useEffect(() => { if (editing) { setText(editing.text); ta.current?.focus(); } }, [editing]);
  const grow = () => { const el = ta.current; if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; } };
  useEffect(grow, [text]);

  function onChange(v: string) {
    setText(v);
    if (!editing) saveDraft(chatId, v); // drafts persist per chat
  }

  function submit() {
    const v = text.trim();
    if (!v) return;
    if (editing) { void editMessage(chatId, editing.id, v); setText(''); return; }
    void send(chatId, v);
    setText(''); setEmoji(false); saveDraft(chatId, '');
  }

  function pick(list: FileList | null) {
    if (!list) return;
    const ok: File[] = [];
    for (const f of Array.from(list)) { if (f.size > MAX_BYTES) toast(t('file_too_large')); else ok.push(f); }
    if (ok.length) setFiles((x) => [...x, ...ok]);
  }
  function sendFiles() {
    files.forEach((f) => void sendFile(chatId, f, f.name));
    setFiles([]);
  }

  async function toggleRecord() {
    if (!rec.recording) { await rec.start(); return; }
    const r = await rec.stop(true);
    if (r) void sendFile(chatId, r.blob, `voice-${Date.now()}.webm`, { voiceSec: r.seconds });
  }

  if (!canSend) {
    return <div className={s.composerWrap}><p className="muted" style={{ textAlign: 'center', padding: 8 }}>{t('group_admin_only_send')}</p></div>;
  }

  return (
    <div className={s.composerWrap}>
      {rec.error && <Banner icon="micOff">{rec.error === 'denied' ? t('mic_denied') : t('mic_unsupported')}</Banner>}
      {(reply || editing) && (
        <div className={s.replyBar}>
          <Icon name={editing ? 'edit' : 'reply'} size={16} />
          <span>
            <strong>{editing ? t('editing') : `${t('replying_to')} ${reply!.senderId === 'me' ? t('you') : people[reply!.senderId]?.name}`}</strong>
            {': '}{previewOf((editing ?? reply)!)}
          </span>
          <IconButton icon="x" label={t('cancel')} onClick={() => { if (editing) { setEditing(chatId, null); setText(draft); } else setReply(chatId, null); }} />
        </div>
      )}
      {emoji && <div className={s.emojis}>{EMOJIS.map((e) => <button key={e} type="button" onClick={() => onChange(text + e)}>{e}</button>)}</div>}

      {rec.recording ? (
        <div className={s.recorder} role="status">
          <IconButton icon="trash" label={t('recording_cancel')} onClick={() => void rec.stop(false)} />
          <i className={s.recDot} /><span className={s.recTime}>{t('recording')} {duration(rec.seconds)}</span>
          <button type="button" className={s.sendBtn} aria-label={t('recording_send')} onClick={() => void toggleRecord()}><Icon name="send" size={20} /></button>
        </div>
      ) : (
        <div className={s.composer}>
          <IconButton icon="smile" label="Emoji" onClick={() => setEmoji((v) => !v)} />
          {!editing && <IconButton icon="clip" label={t('attach')} onClick={() => setAttach(true)} />}
          <textarea
            ref={ta} rows={1} value={text} placeholder={t('type_message')} aria-label={t('type_message')} maxLength={4000}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } if (e.key === 'Escape' && editing) { setEditing(chatId, null); setText(''); } }}
          />
          {text.trim() ? (
            <button type="button" className={s.sendBtn} onClick={submit} aria-label={editing ? t('save') : t('send')}><Icon name={editing ? 'check' : 'send'} size={20} /></button>
          ) : (
            <button type="button" className={s.sendBtn} onClick={() => void toggleRecord()} aria-label={t('record_voice')}><Icon name="mic" size={20} /></button>
          )}
        </div>
      )}

      <input ref={photoIn} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
      <input ref={docIn} type="file" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />

      {attach && (
        <ActionSheet
          onClose={() => setAttach(false)}
          actions={[
            { icon: 'image', label: t('attach_photo'), onClick: () => photoIn.current?.click() },
            { icon: 'file', label: t('attach_doc'), onClick: () => docIn.current?.click() },
            { icon: 'pinMap', label: t('attach_location'), onClick: () => setSheet('location') },
            { icon: 'contact', label: t('attach_contact'), onClick: () => setSheet('contact') },
            { icon: 'poll', label: t('attach_poll'), onClick: () => setSheet('poll') },
          ]}
        />
      )}
      {files.length > 0 && <FilePreview files={files} onRemove={(i) => setFiles((x) => x.filter((_, j) => j !== i))} onSend={sendFiles} onClose={closePreview} />}
      {sheet === 'poll' && <PollSheet onClose={() => setSheet(null)} onCreate={(poll) => { void send(chatId, { kind: 'poll', text: poll.question, poll }); setSheet(null); }} />}
      {sheet === 'location' && <LocationSheet onClose={() => setSheet(null)} onShare={(location) => { void send(chatId, { kind: 'location', location }); setSheet(null); }} />}
      {sheet === 'contact' && <ContactSheet onClose={() => setSheet(null)} onShare={(contact) => { void send(chatId, { kind: 'contact', contact }); setSheet(null); }} />}
    </div>
  );
}
