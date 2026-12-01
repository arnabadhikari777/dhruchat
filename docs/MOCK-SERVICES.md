# Mock services

Location: `src/services/mock/` (`db.ts` = in-memory data, `index.ts` = implementations). UI components never import from it.

- Data resets on page reload (by design). Persisted in the browser: theme/language/session user profile, and chat drafts. No passwords, OTPs, tokens or message history are stored.
- Simulated server behaviour: send -> delivered (0.7 s) -> read (1.5 s, unless read receipts are off) -> typing -> auto reply "(simulated reply)".
- Calls: placing a call always reports `simulated: true`; the peer "picks up" after 2.5 s; incoming calls ring 30 s then become missed. Demo tools in the call screen force poor network, reconnecting, drop, and call waiting.
- Uploads: progress is timer-driven; the file stays local (object URL). Max 25 MB (5 MB for profile images).
- Auth: login accepts any identifier + password >= 6 chars; OTP accepts any 6 digits; reset accepts any valid new password.
- Push: permission prompt is real; `subscribe()` always rejects with `backend-required`.
- Private accounts: non-contacts cannot be messaged directly (`ensureDirectChat` rejects); `sendRequest` stays pending (no auto-accept).
- Admin: no authorization; actions change mock data and are written to the activity log.
- Placeholder pictures are generated SVG data URIs (`lib/art.ts`), so no network is needed.
