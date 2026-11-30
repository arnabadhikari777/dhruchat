import { create } from 'zustand';
import type { CallRecord, CallPhase, CallType } from '@/types';
import { services } from '@/services';
import { usePeople } from './people';

/**
 * UI-level call state machine:
 *   idle -> outgoing -> active -> idle
 *   idle -> incoming -> active | idle (declined)
 * Real media/signaling plugs in behind CallService + RealtimeClient later.
 */
interface CallState {
  phase: CallPhase;
  type: CallType;
  peerId: string | null;
  callId: string | null;
  seconds: number;
  muted: boolean;
  cameraOff: boolean;
  speaker: boolean;
  history: CallRecord[];
  loadHistory(): Promise<void>;
  start(peerId: string, type: CallType): Promise<void>;
  receive(peerId: string, type: CallType, callId?: string): Promise<void>;
  accept(): void;
  decline(): void;
  end(): void;
  toggleMute(): void;
  toggleCamera(): void;
  toggleSpeaker(): void;
}

let timer: ReturnType<typeof setInterval> | undefined;
let ringTimer: ReturnType<typeof setTimeout> | undefined;
const stopTimers = () => { clearInterval(timer); clearTimeout(ringTimer); };

const fresh = { phase: 'idle' as CallPhase, peerId: null, callId: null, seconds: 0, muted: false, cameraOff: false, speaker: false };

export const useCalls = create<CallState>((set, get) => {
  const beginActive = () => {
    set({ phase: 'active', seconds: 0 });
    timer = setInterval(() => set((s) => ({ seconds: s.seconds + 1 })), 1000);
  };

  const finish = async (outcome: CallRecord['outcome'], direction: CallRecord['direction']) => {
    const s = get();
    stopTimers();
    if (s.peerId) {
      const rec = await services.calls.record({
        peerId: s.peerId, type: s.type, direction, outcome,
        startedAt: new Date().toISOString(), durationSec: s.seconds,
      });
      set((st) => ({ history: [rec, ...st.history] }));
    }
    if (s.callId) void services.calls.hangUp(s.callId);
    set({ ...fresh });
  };

  return {
    ...fresh,
    type: 'voice',
    history: [],

    async loadHistory() {
      const history = await services.calls.history();
      await usePeople.getState().ensure(history.map((h) => h.peerId));
      set({ history });
    },

    async start(peerId, type) {
      if (get().phase !== 'idle') return;
      await usePeople.getState().ensure([peerId]);
      const { callId } = await services.calls.place(peerId, type);
      set({ ...fresh, phase: 'outgoing', type, peerId, callId, cameraOff: false });
      // Mock: the other side picks up after a moment. Real impl: wait for 'call:accepted'.
      ringTimer = setTimeout(beginActive, 2500);
    },

    async receive(peerId, type, callId) {
      if (get().phase !== 'idle') return;
      await usePeople.getState().ensure([peerId]);
      set({ ...fresh, phase: 'incoming', type, peerId, callId: callId ?? null });
    },

    accept() { if (get().phase === 'incoming') beginActive(); },
    decline() { if (get().phase === 'incoming') void finish('declined', 'incoming'); },
    end() {
      const s = get();
      if (s.phase === 'idle') return;
      void finish(s.phase === 'active' ? 'completed' : 'missed', s.phase === 'incoming' ? 'incoming' : 'outgoing');
    },
    toggleMute() { set((s) => ({ muted: !s.muted })); },
    toggleCamera() { set((s) => ({ cameraOff: !s.cameraOff })); },
    toggleSpeaker() { set((s) => ({ speaker: !s.speaker })); },
  };
});
