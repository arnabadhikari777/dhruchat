import { useState } from 'react';
import { Dialog } from '@/components/ui';
import { useSafety } from '@/store/safety';
import { useUi } from '@/store/ui';
import { useT, type TKey } from '@/i18n';
import type { ReportReason } from '@/types';

const REASONS: { v: ReportReason; k: TKey }[] = [
  { v: 'spam', k: 'reason_spam' }, { v: 'harassment', k: 'reason_harassment' }, { v: 'impersonation', k: 'reason_impersonation' },
  { v: 'inappropriate', k: 'reason_inappropriate' }, { v: 'other', k: 'reason_other' },
];

export function ReportDialog({ userId, messageId, onClose }: { userId: string; messageId?: string; onClose(): void }) {
  const t = useT();
  const report = useSafety((s) => s.report);
  const toast = useUi((u) => u.toast);
  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function submit() {
    setBusy(true);
    try { await report(userId, reason, details.trim() || undefined, messageId); toast(t('report_sent')); onClose(); }
    catch { setErr(t('error_generic')); setBusy(false); }
  }
  return (
    <Dialog
      title={t('report_title')} onClose={onClose}
      actions={<><button type="button" className="btn ghost" onClick={onClose}>{t('cancel')}</button><button type="button" className="btn danger" disabled={busy} onClick={() => void submit()}>{t('report')}</button></>}
    >
      <p className="muted">{t('report_hint')}</p>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        {REASONS.map((r) => (
          <label key={r.v} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input type="radio" name="reason" checked={reason === r.v} onChange={() => setReason(r.v)} /> {t(r.k)}
          </label>
        ))}
      </fieldset>
      <textarea className="input" rows={3} placeholder={t('report_details')} aria-label={t('report_details')} value={details} maxLength={500} onChange={(e) => setDetails(e.target.value)} />
      {err && <p className="error" role="alert">{err}</p>}
    </Dialog>
  );
}
