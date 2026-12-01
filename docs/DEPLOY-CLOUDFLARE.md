# Deploying the frontend to Cloudflare Pages

(Not deployed by this phase. These are the steps for when you decide to.)

1. Push the project to a Git repository (the `dist/`, `node_modules/` folders are git-ignored).
2. Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git.
3. Build settings: Framework preset **None** (or Vite) · Build command `npm run build` · Output directory `dist` · Node 20+.
4. Environment variables (Production and Preview):
   - `VITE_USE_MOCKS=true` (keep `true` until real services exist)
   - `VITE_API_URL`, `VITE_WS_URL` — leave empty for now
   - **Never put secrets here.** Everything prefixed `VITE_` is public in the browser bundle.
5. SPA routing: `public/_redirects` (`/* /index.html 200`) is already included; deep links and refresh work.
6. Headers: `public/_headers` sets security headers, immutable caching for `/assets/*`, and no-cache for `index.html` and `sw.js`.
7. After deploy, check: install prompt (manifest + 192/512/maskable icons), offline reload, `/chats` refresh, Bengali toggle.

## Service worker
`public/sw.js` precaches the app shell and serves it offline. It does **not** handle push. To force clients to update,
bump `VERSION` in `sw.js`. Because `index.html` is `no-cache`, new deploys are picked up on next load.

## When the backend arrives
Set `VITE_USE_MOCKS=false`, implement the services (see API-INTEGRATION.md), set `VITE_API_URL`/`VITE_WS_URL`,
and add the API origin to a Content-Security-Policy in `_headers`. Web Push also needs the VAPID **public** key only.
