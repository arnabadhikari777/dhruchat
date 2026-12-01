# Status, backend needs, limitations, test results

## Features that still require backend integration
Real accounts/sessions/OTP email · message storage, sync and history · real delivery/read receipts and presence · typing relay ·
file/media storage and CDN · real voice/video/group calls (signaling + WebRTC, TURN/SFU) · push notifications (Web Push + VAPID) ·
contact discovery from real data · server-side privacy enforcement (who can contact/see) · message requests delivery ·
story storage, expiry and audience enforcement · reports queue and moderation tooling · admin authentication/authorization and audit log ·
analytics · feature flags served to clients · account deletion · device/session revocation.

## Known limitations
- Mock data lives in memory and resets on full page reload (drafts, theme, language and the session profile persist).
- Calls exchange no audio/video. Camera, mic and screen share show **local** previews only. Speaker choice is stored but has no remote audio to apply to.
- Uploads are simulated; files remain local object URLs (profile photos and stories with media last for the session only).
- Story audience "Selected people" is a label only (no per-person picker yet).
- Location: no embedded map tiles; messages show coordinates and an OpenStreetMap link.
- Voice recording uses the browser's MediaRecorder format (webm/mp4 depending on browser); not tested on iOS Safari or real Android devices.
- Notification "sound" toggle is a stored preference; no sound is played.
- Message lists are not virtualized or paginated (fine for demo volumes).
- Dates/times use the browser locale formatting; Bengali numerals are not forced.
- Lazy-loaded admin chunks are cached on first use, not pre-cached, so the admin area is not available offline on a first visit.
- Group call tiles show up to 4 participants.
- Browser tests ran in Chromium only. No screen-reader or axe audit was done; controls have labels, focus handling is basic (Escape closes dialogs, no full focus trap).
- No ESLint/CI configuration is included.

## Build and test results (this delivery)
| Check | Result |
|---|---|
| `npm run build` (tsc --noEmit + vite build) | passes; main JS 354 kB (112.7 kB gzip), CSS 40 kB, admin chunk 11 kB |
| `npm run smoke` (stores + mock services) | 57 checks, all pass |
| Browser flows (`tests/e2e/flows.py`, Chromium, 390x800, fake camera/mic) | 55/55 pass, 0 console/page errors |
| Route crawl, 28 app routes + login at 390px and 1280px | all render, no horizontal overflow, 0 console errors |
| Bengali crawl (360px and desktop) and dark mode crawl | no overflow, 0 console errors |
| PWA: service worker active, manifest icons (192/512/maskable), offline reload of the shell, SPA fallback | pass |
| Regressions | existing behaviours kept: bell press zeroes the badge and keeps items, Clear empties the list, ticks, simulated replies |

Bugs found and fixed while testing: nested buttons inside message bubbles; call controls pushed off-screen by screen-share preview;
demo panel covering call controls; room grid overflowing at 360px; chat-list timestamp overlap; flat admin chart; service-worker cache
mismatch (`Vary: Origin`) that broke offline loading; missing group-info label.
