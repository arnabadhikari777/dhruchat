# Dhru — frontend (Phase 1)

Mobile-first messaging and calling app. **This phase is frontend-only**: every feature runs on local mock data
behind service interfaces, so a real backend can replace the mocks later without rewriting the UI.

Stack: React 18, TypeScript, Vite, Zustand, React Router, CSS Modules. No UI library, no extra runtime dependencies.

## Quick start
```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck
npm run build        # tsc --noEmit && vite build  -> dist/
npm run preview
npm run smoke        # store/service logic tests (no browser)
```
Demo login: any username + a password of 6+ characters. Email OTP: any 6 digits. Nothing is sent anywhere.

## Structure
```
src/
  features/  auth chats calls updates (stories) notifications settings people admin
  services/  types.ts (contracts) · mock/ (db + implementations) · realtime.ts · index.ts (composition root)
  store/     zustand stores (chat, calls, notifications, safety, stories, people, auth, ui, realtime wiring)
  components/ui  shared components (Dialog, FullSheet, ActionSheet, Skeleton, ErrorState, Tabs, ...)
  i18n/      en.ts + bn.ts (Bengali typed against English keys: a missing key fails the build)
  lib/       formatting, validation, recorder/camera hooks, placeholder art
public/      manifest, icons, service worker, _redirects, _headers
docs/        see below
tests/e2e/   optional Playwright browser tests
```

## Documentation
- `docs/DEPLOY-CLOUDFLARE.md` — Cloudflare Pages guide
- `docs/FEATURES.md` — implemented features
- `docs/API-INTEGRATION.md` — service contracts, realtime events, how to plug in a backend
- `docs/MOCK-SERVICES.md` — what is simulated and how
- `docs/STATUS.md` — backend-required list, known limitations, build and test results

## Honesty rules this build follows
- Calls are **simulated**: the UI says so on screen. No audio/video is exchanged. Only local camera/mic/screen previews are real.
- Uploads are **simulated**: files stay on the device as object URLs; progress is local.
- Push notifications are **not** implemented: the UI asks for browser permission and states that delivery needs the server.
- OTP, password reset and login are mock: no email is sent and no password is stored or checked.
- Admin has **no authorization** yet; it is labelled DEMO.
