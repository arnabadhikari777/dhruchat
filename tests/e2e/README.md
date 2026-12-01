# Browser tests (optional, Playwright for Python)

These drive the production build in real Chromium. They are not part of `npm run build`.

```bash
pip install playwright && python -m playwright install chromium
npm run build && npx vite preview --port 4173 --strictPort &
python tests/e2e/flows.py        # ~55 interaction checks (chat, calls, stories, settings, admin, i18n, offline)
python tests/e2e/routes.py       # crawls every route at mobile + desktop sizes, reports console errors/overflow
python tests/e2e/crawl_bn_dark.py  # Bengali (360px + desktop) and dark mode overflow/error crawl
python tests/e2e/pwa.py          # service worker, manifest, offline reload
```
Note: mock data lives in memory and resets on a full page load, so flows navigate client-side.
`flows.py` uses Chromium's fake camera/microphone so recording and call self-preview can be tested.
