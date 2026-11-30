import { useRef, useState } from 'react';
import { ActionSheet, IconButton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useChat } from '@/store/chat';
import { usePeople } from '@/store/people';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';
import s from './chats.module.css';

const EMOJIS = ['😀', '😂', '😍', '🥹', '😎', '🤔', '😢', '😡', '👍', '🙏', '👏', '🎉', '❤️', '🔥', '✨', '💯'];

export function Composer({ chatId }: { chatId: string }) {
  const t = useT();
  const send = useChat((c) => c.send);
  const reply = useChat((c) => c.replyTo[chatId]);
  const setReply = useChat((c) => c.setReply);
  const people = usePeople((p) => p.byId);
  const toast = useUi((u) => u.toast);
  const [text, setText] = useState('');
  const [emoji, setEmoji] = useState(false);
  const [attach, setAttach] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);

  function submit() {
    if (!text.trim()) return;
    void send(chatId, text);
    setText(''); setEmoji(false);
    if (ta.current) ta.current.style.height = 'auto';
  }
  const soon = () => toast(t('attach_soon'));

  return (
    <div className={s.composerWrap}>
      {reply && (
        <div className={s.replyBar}>
          <Icon name="reply" size={16} />
          <span><strong>{t('replying_to')} {reply.senderId === 'me' ? 'You' : people[reply.senderId]?.name}</strong>: {reply.text}</span>
          <IconButton icon="x" label={t('cancel')} onClick={() => setReply(chatId, null)} />
        </div>
      )}
      {emoji && <div className={s.emojis}>{EMOJIS.map((e) => <button key={e} type="button" onClick={() => setText((x) => x + e)}>{e}</button>)}</div>}
      <div className={s.composer}>
        <IconButton icon="smile" label="Emoji" onClick={() => setEmoji((v) => !v)} />
        <IconButton icon="clip" label={t('attach')} onClick={() => setAttach(true)} />
        <textarea
          ref={ta} rows={1} value={text} placeholder={t('type_message')} aria-label={t('type_message')}
          onChange={(e) => { setText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = `${e.target.scrollHeight}px`; }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}
        />
        <button type="button" className={s.sendBtn} onClick={submit} disabled={!text.trim()} aria-label="Send"><Icon name="send" size={20} /></button>
      </div>
      {attach && (
        <ActionSheet
          onClose={() => setAttach(false)}
          actions={[
            { icon: 'image', label: t('attach_photo'), onClick: soon },
            { icon: 'file', label: t('attach_doc'), onClick: soon },
            { icon: 'pinMap', label: t('attach_location'), onClick: soon },
            { icon: 'poll', label: t('attach_poll'), onClick: soon },
          ]}
        />
      )}
    </div>
  );
}
