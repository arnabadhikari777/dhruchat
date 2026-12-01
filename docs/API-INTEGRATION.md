# API integration guide

All UI code talks to interfaces in `src/services/types.ts`. `src/services/index.ts` is the only place that picks implementations.

## Services (contracts)
AuthService · ChatService (messages, groups) · PeopleService · SafetyService (block, report, requests, privacy) · NotificationService ·
PushService · CallService · UploadService · StoriesService · UpdatesService · StorageSettingsService · AdminService · RealtimeClient.

Rule: if a server is needed and unreachable, a method must **reject**. Never resolve with a fake success.

## Suggested HTTP mapping (FastAPI)
| Contract | Endpoint |
|---|---|
| auth.login / register / verifyOtp / resendOtp | POST /auth/login, /auth/register, /auth/verify-otp, /auth/resend-otp |
| auth.requestPasswordReset / resetPassword / changePassword | POST /auth/forgot, /auth/reset, /auth/password |
| auth.listSessions / revokeSession / logoutAll | GET /auth/sessions, DELETE /auth/sessions/{id}, POST /auth/logout-all |
| chat.listChats / listMessages / sendMessage | GET /chats, GET /chats/{id}/messages?cursor=, POST /chats/{id}/messages |
| chat.edit / deleteForMe / deleteForEveryone | PATCH /messages/{id}, DELETE /messages/{id}?scope=me\|all |
| chat.react / pin / vote / forward | PUT /messages/{id}/reaction, PUT /messages/{id}/pin, POST /messages/{id}/votes, POST /messages/forward |
| chat groups | POST /groups, PATCH /groups/{id}, POST/DELETE /groups/{id}/members, PUT /groups/{id}/admins/{userId} |
| people / safety | GET /people?q=, POST /users/{id}/block, POST /reports, GET/POST /message-requests |
| uploads | POST /uploads (signed URL to object storage, progress from the HTTP client) |
| notifications | GET/PATCH/DELETE /notifications, GET/PUT /notifications/preferences |
| calls (signaling) | POST /calls, WebSocket events below; media via WebRTC (TURN/SFU) |
| admin | /admin/* — **server must enforce admin roles on every call** |

## Realtime events (`RealtimeEvents`)
`message:new|update|status|deleted|reaction`, `typing`, `presence:update`, `chat:update`, `request:new`, `notification:new`, `story:new`,
`call:incoming|accepted|ended|quality`. Implement a WebSocket `RealtimeClient` and the stores already react (see `store/realtime.ts`).

## Steps to go live
1. Implement the interfaces (e.g. `services/http/*.ts`) using `env.apiUrl`/`env.wsUrl`.
2. In `services/index.ts` return them when `env.useMocks` is false.
3. Auth: use httpOnly cookies or in-memory tokens; do not persist secrets in localStorage (only the non-secret user profile is persisted today).
4. Replace the call state machine's simulated pickup (`store/calls.ts`, `ringTimer`) with `call:accepted`, and wire WebRTC streams to the overlay.
5. Remove the demo tools (they are gated by `env.useMocks`).
