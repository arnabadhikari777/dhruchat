import { useEffect, useMemo, useState } from 'react';
import { Avatar, ConfirmDialog } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useStories } from '@/store/stories';
import { usePeople } from '@/store/people';
import { useUi } from '@/store/ui';
import { relTime } from '@/lib/format';
import { useT } from '@/i18n';
import s from './stories.module.css';

const REACTS = ['❤️', '😂', '😮', '😢', '👏', '🔥'];
const DURATION = 5000;

export function StoryViewer({ userId, onClose }: { userId: string; onClose(): void }) {
  const t = useT();
  const toast = useUi((u) => u.toast);
  const all = useStories((x) => x.stories);
  const { view, react, reply, remove } = useStories.getState();
  const user = usePeople((p) => p.byId[userId]);
  const people = usePeople((p) => p.byId);
  const list = useMemo(() => all.filter((x) => x.userId === userId).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)), [all, userId]);
  const [i, setI] = useState(() => { const first = list.findIndex((x) => !x.viewerIds.includes('me')); return first < 0 ? 0 : first; });
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState('');
  const [del, setDel] = useState(false);
  const story = list[i];
  const mine = userId === 'me';

  useEffect(() => { if (story && !mine) view(story.id); }, [story?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setProgress(0); }, [i]);
  useEffect(() => {
    if (paused || !story || story.kind === 'video') return;
    const start = Date.now() - progress * DURATION;
    const h = setInterval(() => {
      const p = (Date.now() - start) / DURATION;
      if (p >= 1) { clearInterval(h); if (i < list.length - 1) setI(i + 1); else onClose(); } else setProgress(p);
    }, 50);
    return () => clearInterval(h);
  }, [i, paused, story?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!story) onClose(); }, [story, onClose]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') setI((x) => Math.min(list.length - 1, x + 1)); if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1)); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [list.length, onClose]);

  if (!story) return null;
  const myReaction = story.reactions.find((r) => r.userId === 'me')?.emoji;
  const privacyLabel = story.privacy === 'everyone' ? t('privacy_everyone') : story.privacy === 'contacts' ? t('privacy_contacts') : t('story_selected');

  return (
    <div className={s.viewer} role="dialog" aria-modal="true" aria-label={t('stories')}>
      <div>
        <div className={s.bars}>{list.map((x, j) => <i key={x.id}><b style={{ width: j < i ? '100%' : j === i ? `${progress * 100}%` : 0 }} /></i>)}</div>
        <div className={s.vhead}>
          <Avatar id={userId} name={mine ? t('you') : user?.name ?? ''} src={user?.avatarUrl} size={34} />
          <strong>{mine ? t('story_my') : user?.name}<br /><small style={{ fontWeight: 400, opacity: .8 }}>{relTime(story.createdAt)} · {privacyLabel}</small></strong>
          {mine && <button type="button" aria-label={t('delete')} onClick={() => { setPaused(true); setDel(true); }}><Icon name="trash" /></button>}
          <button type="button" aria-label={t('close')} onClick={onClose}><Icon name="x" /></button>
        </div>
      </div>

      <div className={s.canvas} style={{ background: story.background }} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
        {story.kind === 'photo' && story.mediaUrl && <img src={story.mediaUrl} alt="" />}
        {story.kind === 'video' && story.mediaUrl && <video src={story.mediaUrl} autoPlay playsInline controls onEnded={() => (i < list.length - 1 ? setI(i + 1) : onClose())} />}
        {story.text && <p>{story.text}</p>}
        <button type="button" className={s.tapL} aria-label={t('prev')} onClick={() => setI(Math.max(0, i - 1))} />
        <button type="button" className={s.tapR} aria-label={t('next')} onClick={() => (i < list.length - 1 ? setI(i + 1) : onClose())} />
      </div>

      <div className={s.vfoot}>
        {mine ? (
          <div className={s.viewers}><Icon name="eye" size={16} />{story.viewerIds.length} {t('story_views')}
            {story.reactions.length > 0 && <> · {story.reactions.map((r) => `${r.emoji} ${r.userId === 'me' ? t('you') : people[r.userId]?.name ?? ''}`).join(', ')}</>}
          </div>
        ) : (
          <>
            <div className={s.reacts}>
              {REACTS.map((e) => <button key={e} type="button" aria-label={e} aria-pressed={myReaction === e} onClick={() => { void react(story.id, e); toast(t('story_reacted')); }}>{e}</button>)}
            </div>
            <form onSubmit={(ev) => { ev.preventDefault(); if (!text.trim()) return; void reply(story.id, text.trim()).then(() => toast(t('story_reply_sent'))); setText(''); }} style={{ display: 'flex', gap: 8 }}>
              <input className="input" value={text} placeholder={t('story_reply')} aria-label={t('story_reply')} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} onChange={(e) => setText(e.target.value)} />
              <button type="submit" className="btn" disabled={!text.trim()} aria-label={t('send')}><Icon name="send" size={18} /></button>
            </form>
          </>
        )}
      </div>
      {del && <ConfirmDialog title={t('story_delete_q')} danger confirmLabel={t('delete')} cancelLabel={t('cancel')} onClose={() => { setDel(false); setPaused(false); }} onConfirm={() => { void remove(story.id); if (list.length <= 1) onClose(); else setI(Math.max(0, i - 1)); }} />}
    </div>
  );
}
