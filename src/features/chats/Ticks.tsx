import type { MessageStatus } from '@/types';
import { Icon } from '@/components/ui/Icon';

/** pending = clock, sent = one tick, delivered = two ticks, read = two accent ticks. */
export function Ticks({ status }: { status: MessageStatus }) {
  if (status === 'pending') return <Icon name="clock" size={13} />;
  if (status === 'failed') return <Icon name="info" size={13} />;
  const color = status === 'read' ? 'var(--star)' : 'currentColor';
  return (
    <span style={{ position: 'relative', display: 'inline-block', width: 18, height: 13, color }} aria-label={status}>
      <span style={{ position: 'absolute', left: 0, top: 0 }}><Icon name="check" size={13} /></span>
      {status !== 'sent' && <span style={{ position: 'absolute', left: 5, top: 0 }}><Icon name="check" size={13} /></span>}
    </span>
  );
}
