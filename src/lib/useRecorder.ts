import { useCallback, useEffect, useRef, useState } from 'react';

export type RecorderError = 'denied' | 'unsupported' | null;

/** Real local audio recording via MediaRecorder. Nothing is uploaded; the blob stays in memory. */
export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<RecorderError>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const tick = useRef<ReturnType<typeof setInterval>>();
  const stream = useRef<MediaStream | null>(null);
  const secRef = useRef(0);

  const cleanup = useCallback(() => {
    clearInterval(tick.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setRecording(false);
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setError('unsupported'); return false; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const r = new MediaRecorder(s);
      chunks.current = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
      r.start();
      rec.current = r;
      secRef.current = 0; setSeconds(0); setError(null); setRecording(true);
      tick.current = setInterval(() => { secRef.current += 1; setSeconds(secRef.current); }, 1000);
      return true;
    } catch { setError('denied'); return false; }
  }, []);

  /** Stops and resolves with the recorded blob (or null when cancelled). */
  const stop = useCallback((keep: boolean) => new Promise<{ blob: Blob; seconds: number } | null>((resolve) => {
    const r = rec.current;
    if (!r || r.state === 'inactive') { cleanup(); resolve(null); return; }
    const secs = secRef.current;
    r.onstop = () => {
      const blob = new Blob(chunks.current, { type: r.mimeType || 'audio/webm' });
      cleanup();
      resolve(keep && blob.size > 0 ? { blob, seconds: Math.max(1, secs) } : null);
    };
    r.stop();
  }), [cleanup]);

  return { recording, seconds, error, start, stop, clearError: () => setError(null) };
}
