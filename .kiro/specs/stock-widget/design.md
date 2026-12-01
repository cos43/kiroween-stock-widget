# Design: stock-widget

Static page: `index.html`, `src/style.css`, `src/app.js` (ES module, no build step).

## Data model (localStorage key `stock-widget:holdings:v1`)
`{ id, symbol, shares, cost, trigger|null, side: "above"|"below"|null }`
`side` is the side of the trigger line the price was on when the line was set. The alert fires when the live price is on the opposite side (or equal).

## Quotes
Fallback chain, evaluated on load and every 60s:
1. `quotes.json` (same origin, `cache: no-store`). Written by `scripts/fetch-quotes.sh`, which the workflow `.github/workflows/quotes.yml` runs every 15 min during US market hours (Mon-Fri) and on `workflow_dispatch`, then commits the file. Format: `{ asOf, source, quotes: { SYM: { price, marketTime } } }`. Ignored if older than 3 days. Badge LIVE, status line shows "snapshot as of <asOf>".
2. For symbols not in the snapshot: Yahoo chart endpoint directly, then via corsproxy.io, then allorigins. Verified in headless Chromium (Dec 2026): all fail from a static page (no CORS headers on Yahoo/Stooq; corsproxy.io 401; codetabs/allorigins 522). Kept as best-effort only.
3. If no price came from 1 or 2: `DEMO_PRICES`, badge DEMO.
Snapshot symbols: AAPL MSFT NVDA TSLA KO AMZN GOOGL (edit `SYMBOLS` in the script). A symbol absent from every source shows "n/a".

## Pure functions (testable)
`calc(h, price)`, `isTriggered(h, price)`, `sideOf(price, trigger)`.

## UI
Header with LIVE/DEMO badge and refresh, alert banner, add form, table, totals row. Triggered rows get class `triggered`.
