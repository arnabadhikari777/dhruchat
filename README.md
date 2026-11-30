# Dhru — Frontend (Phase 1)

React + TypeScript + Vite. Frontend only: all data comes from in-memory mocks behind service interfaces.

## Run
```
npm install
npm run dev        # http://localhost:5173  (any username + 6+ char password logs in)
npm run build      # typecheck + production build into dist/
npm run smoke      # store logic checks (notifications, messages, calls)
```

## Deploy (Cloudflare Pages)
Build command `npm run build`, output directory `dist`. `public/_redirects` handles SPA routing.

## Architecture
```
src/
  types/          shared models (User, Chat, Message, Call, Notification…)
  services/
    types.ts      service + realtime CONTRACTS (the only thing UI/stores depend on)
    mock/         Phase 1 implementations
    realtime.ts   in-memory event bus (mock of a WebSocket client)
    index.ts      composition root — swap mocks for real HTTP/WS implementations here
  store/          Zustand stores (auth, chat, notifications, calls, people, ui)
  features/       auth, chats, calls, notifications, people, settings, updates
  components/ui/  shared UI (Avatar, Badge, ActionSheet, PageHeader, NotificationBell…)
  i18n/           English + Bengali dictionaries
```

### Backend handover
1. Implement each interface in `services/types.ts` with real API calls (`env.apiUrl`) and a WebSocket `RealtimeClient` (`env.wsUrl`).
2. Return them from `services/index.ts` when `VITE_USE_MOCKS=false`.
3. No component or store changes required.

### Notification behaviour
- Bell press → `markAllRead()` (optimistic: badge is 0 immediately) → opens `/notifications`.
- "Clear notifications" → `clearAll()` empties the list now; `NotificationService.clearAll()` is where the future DB delete goes.

### Calls
UI state machine in `store/calls.ts` (idle → outgoing/incoming → active). Signaling and media plug in behind `CallService` and the `call:*` realtime events. In dev, Calls page has a "Simulate incoming call" button.

### Not in Phase 1
Stories, admin panel, media upload/voice messages, groups management, QR features (excluded by decision).
