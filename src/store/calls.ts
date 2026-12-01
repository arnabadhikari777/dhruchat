import { create } from 'zustand';
import type { CallRecord, CallPhase, CallType, NetworkQuality } from '@/types';
import { services } from '@/services';
import { usePeople } from './people';
import { useNotifications } from './notifications';
import { uid } from '@/lib/format';

/**
 * UI-level call state machine:
 *   idle -> outgoing -> active <-> reconnecting -> idle
 *   idle -> incoming -> active | idle (declined / missed)
 *   active + incoming -> waiting (call waiting) -> switch or decline
 *   any -> failed (error screen with retry)
 *
 * IMPORTANT: Phase 1 has NO media connection. `simulated` is true for every call and the UI
 * shows a banner saying so. Real signaling/media plugs in behind CallService + RealtimeClient.
 */
export interface WaitingCall { peerId: string; type: CallType; callId: string }

interface CallState {
  phase: CallPhase;
  type: CallType;
  peerId: string | null;
  participantIds: string[];
  groupTitle: string | null;
  callId: string | null;
  simulated: boolean;
  seconds: number;
  muted: boolean;
  cameraOff: boolean;
  speaker: boolean;
  speakerId: string;
  facing: 'user' | 'environment';
  sharing: boolean;
  minimized: boolean;
  quality: NetworkQuality;
  waiting: WaitingCall | null;
  error: string | null;
  history: CallRecord[];
  historyLoaded: boolean;
  loadHistory(): Promise<void>;
  clearHistory(): Promise<void>;
  start(peerId: string, type: CallType, group?: { title: string; memberIds: string[] }): Promise<void>;
  receive(peerId: string, type: CallType, callId?: string): Promise<void>;
  accept(): void;
  decline(): void;
  end(): void;
  retry(): void;
  dismiss(): void;
  toggleMute(): void;
  toggleCamera(): void;
  toggleSpeaker(): void;
  setSpeakerId(id: string): void;
  flip(): void;
  toggleShare(): void;
  setMinimized(v: boolean): void;
  setQuality(q: NetworkQuality): void;
  setError(msg: string): void;
  acceptWaiting(): void;
  declineWaiting(): void;
  simulateReconnect(): void;
  simulateFailure(): void;
}

/** Ring timeout; overridable in tests via globalThis.__ringMs. */
const ringMs = () => (globalThis as { __ringMs?: number }).__ringMs ?? 30_000;
let timer: ReturnType<typeof setInterval> | undefined;
let ringTimer: ReturnType<typeof setTimeout> | undefined;
let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
const stopTimers = () => { clearInterval(timer); clearTimeout(ringTimer); clearTimeout(reconnectTimer); };

const fresh = {
  phase: 'idle' as CallPhase, peerId: null as string | null, participantIds: [] as string[], groupTitle: null as string | null,
  callId: null as string | null, simulated: true, seconds: 0, muted: false, cameraOff: false, speaker: false, speakerId: 'default',
  facing: 'user' as 'user' | 'environment', sharing: false, minimized: false, quality: 4 as NetworkQuality, waiting: null as WaitingCall | null, error: null as string | null,
};

export const useCalls = create<CallState>((set, get) => {
  const beginActive = () => {
    clearTimeout(ringTimer);
    clearInterval(timer);
    set({ phase: 'active', seconds: 0, quality: 4 });
    timer = setInterval(() => set((s) => (s.phase === 'active' ? { seconds: s.seconds + 1 } : s)), 1000);
  };

  const finish = async (outcome: CallRecord['outcome'], direction: CallRecord['direction']) => {
    const s = get();
    stopTimers();
    if (s.peerId) {
      const rec = await services.calls.record({
        peerId: s.peerId, type: s.type, direction, outcome, startedAt: new Date().toISOString(), durationSec: s.seconds,
        participantIds: s.participantIds.length > 1 ? s.participantIds : undefined, groupTitle: s.groupTitle ?? undefined,
      });
      set((st) => ({ history: [rec, ...st.history] }));
      if (outcome === 'missed' && direction === 'incoming') {
        const name = usePeople.getState().byId[s.peerId]?.name ?? 'Someone';
        useNotifications.getState().push({
          id: uid('n'), type: 'missed_call', title: s.type === 'video' ? 'Missed video call' : 'Missed voice call', body: `${name} called you`,
          createdAt: new Date().toISOString(), read: false, link: '/calls',
        });
      }
    }
    if (s.callId) void services.calls.hangUp(s.callId);
    set({ ...fresh });
  };

  return {
    ...fresh, type: 'voice', history: [], historyLoaded: false,

    async loadHistory() {
      const history = await services.calls.history();
      await usePeople.getState().ensure(history.flatMap((h) => [h.peerId, ...(h.participantIds ?? [])]));
      set({ history, historyLoaded: true });
    },
    async clearHistory() { await services.calls.clearHistory(); set({ history: [] }); },

    async start(peerId, type, group) {
      if (get().phase !== 'idle') return;
      await usePeople.getState().ensure([peerId, ...(group?.memberIds ?? [])]);
      try {
        const { callId, simulated } = await services.calls.place(peerId, type);
        set({ ...fresh, phase: 'outgoing', type, peerId, callId, simulated, participantIds: group?.memberIds ?? [peerId], groupTitle: group?.title ?? null, cameraOff: type === 'voice' });
        // SIMULATION: the other side "picks up" after a moment. Real impl: wait for 'call:accepted'.
        ringTimer = setTimeout(beginActive, 2500);
      } catch (e) {
        set({ ...fresh, phase: 'failed', type, peerId, participantIds: [peerId], error: e instanceof Error ? e.message : 'Could not start the call.' });
      }
    },

    async receive(peerId, type, callId) {
      await usePeople.getState().ensure([peerId]);
      const s = get();
      if (s.phase === 'idle') {
        set({ ...fresh, phase: 'incoming', type, peerId, participantIds: [peerId], callId: callId ?? uid('call'), cameraOff: type === 'voice' });
        // Unanswered incoming calls become missed calls after 30 seconds.
        ringTimer = setTimeout(() => { if (get().phase === 'incoming') void finish('missed', 'incoming'); }, ringMs());
      } else if (s.phase === 'active' && !s.waiting && peerId !== s.peerId) {
        set({ waiting: { peerId, type, callId: callId ?? uid('call') } });
      }
    },

    accept() { if (get().phase === 'incoming') beginActive(); },
    decline() { if (get().phase === 'incoming') void finish('declined', 'incoming'); },
    end() {
      const s = get();
      if (s.phase === 'idle') return;
      if (s.phase === 'failed') { set({ ...fresh }); return; }
      const direction = s.phase === 'incoming' ? 'incoming' : 'outgoing';
      void finish(s.phase === 'active' || s.phase === 'reconnecting' ? 'completed' : s.phase === 'incoming' ? 'declined' : 'missed', direction);
    },
    retry() {
      const { peerId, type, participantIds, groupTitle } = get();
      set({ ...fresh });
      if (peerId) void get().start(peerId, type, groupTitle ? { title: groupTitle, memberIds: participantIds } : undefined);
    },
    dismiss() { set({ ...fresh }); },

    toggleMute() { set((s) => ({ muted: !s.muted })); },
    toggleCamera() { set((s) => ({ cameraOff: !s.cameraOff })); },
    toggleSpeaker() { set((s) => ({ speaker: !s.speaker })); },
    setSpeakerId(speakerId) { set({ speakerId, speaker: speakerId !== 'default' }); },
    flip() { set((s) => ({ facing: s.facing === 'user' ? 'environment' : 'user' })); },
    toggleShare() { set((s) => ({ sharing: !s.sharing })); },
    setMinimized(minimized) { set({ minimized }); },
    setQuality(quality) { set({ quality }); },
    setError(error) { set({ error }); },

    acceptWaiting() {
      const w = get().waiting;
      if (!w) return;
      const current = get();
      // End the current call (recorded), then ring the waiting caller as a fresh incoming call.
      void (async () => {
        await finish('completed', 'outgoing');
        void current;
        await get().receive(w.peerId, w.type, w.callId);
        get().accept();
      })();
    },
    declineWaiting() {
      const w = get().waiting;
      if (!w) return;
      set({ waiting: null });
      void services.calls.record({ peerId: w.peerId, type: w.type, direction: 'incoming', outcome: 'declined', startedAt: new Date().toISOString(), durationSec: 0 })
        .then((rec) => set((s) => ({ history: [rec, ...s.history] })));
    },

    // Simulation controls (shown only in the call overlay's demo panel).
    simulateReconnect() {
      if (get().phase !== 'active') return;
      set({ phase: 'reconnecting', quality: 0 });
      reconnectTimer = setTimeout(() => { if (get().phase === 'reconnecting') set({ phase: 'active', quality: 3 }); }, 4000);
    },
    simulateFailure() {
      const s = get();
      if (s.phase === 'idle' || s.phase === 'incoming') return;
      stopTimers();
      if (s.callId) void services.calls.hangUp(s.callId);
      set({ phase: 'failed', error: 'The connection was lost and could not be restored.', quality: 0 });
    },
  };
});
