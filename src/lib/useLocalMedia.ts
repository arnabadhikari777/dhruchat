import { useEffect, useRef, useState } from 'react';

export type MediaIssue = null | 'camera-denied' | 'camera-unsupported' | 'share-denied' | 'share-unsupported';

/**
 * LOCAL self-preview only (camera / screen). No stream is sent anywhere in Phase 1.
 * Permissions are requested only when the user actually turns the camera or sharing on.
 */
export function useLocalMedia({ camera, facing, share }: { camera: boolean; facing: 'user' | 'environment'; share: boolean }) {
  const camRef = useRef<HTMLVideoElement>(null);
  const shareRef = useRef<HTMLVideoElement>(null);
  const [issue, setIssue] = useState<MediaIssue>(null);
  const [cameraCount, setCameraCount] = useState(0);

  useEffect(() => {
    if (!camera) { if (camRef.current) camRef.current.srcObject = null; return; }
    if (!navigator.mediaDevices?.getUserMedia) { setIssue('camera-unsupported'); return; }
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false })
      .then((s) => {
        if (cancelled) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s; setIssue(null);
        if (camRef.current) camRef.current.srcObject = s;
        void navigator.mediaDevices.enumerateDevices().then((d) => setCameraCount(d.filter((x) => x.kind === 'videoinput').length));
      })
      .catch(() => { if (!cancelled) setIssue('camera-denied'); });
    return () => { cancelled = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [camera, facing]);

  useEffect(() => {
    if (!share) { if (shareRef.current) shareRef.current.srcObject = null; return; }
    if (!navigator.mediaDevices?.getDisplayMedia) { setIssue('share-unsupported'); return; }
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices.getDisplayMedia({ video: true })
      .then((s) => { if (cancelled) { s.getTracks().forEach((t) => t.stop()); return; } stream = s; if (shareRef.current) shareRef.current.srcObject = s; })
      .catch(() => { if (!cancelled) setIssue('share-denied'); });
    return () => { cancelled = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [share]);

  return { camRef, shareRef, issue, clearIssue: () => setIssue(null), cameraCount };
}
