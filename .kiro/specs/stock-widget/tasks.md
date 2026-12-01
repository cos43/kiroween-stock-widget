# Tasks: stock-widget

- [x] 1. Spec, steering docs and agent hook
- [x] 2. Page skeleton and styles (R1)
- [x] 3. Holdings storage, add/delete, validation (R2)
- [x] 4. P/L calculations and table rendering (R1)
- [x] 5. Quote fetching with demo fallback and LIVE/DEMO badge (R4)
- [x] 6. Trigger lines, row highlight, banner (R3)
- [x] 7. Verify: render, offline fallback, add/delete, trigger alert
- [x] 8. Probe keyless CORS proxies in headless Chromium (all failed, see design.md)
- [x] 9. Add `scripts/fetch-quotes.sh` and `.github/workflows/quotes.yml` (quotes.json snapshot)
- [x] 10. App reads `quotes.json` first, shows "as of" timestamp, then proxy/direct, then DEMO
- [x] 11. Verify LIVE with real snapshot prices, and DEMO when snapshot and network are unavailable
