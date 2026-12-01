# Requirements: stock-widget

A single-page portfolio companion. Generic tool; the public demo ships with demo data only.

## R1 Holdings table
As a user, I see a table with symbol, shares, cost basis, live price, market value, floating P/L (amount) and P/L (%).
- Acceptance: market value = shares x price; P/L = (price - cost) x shares; P/L% = (price - cost) / cost.

## R2 Add / delete holdings
- Acceptance: a form adds a holding (symbol, shares, cost, optional trigger). Each row has a delete button.
- Acceptance: holdings persist in localStorage and reload on refresh. Input is validated.

## R3 Trigger-line alerts
- Acceptance: each holding has at most one trigger price. When the live price crosses the line (to the opposite side from where it was when the line was set), the row is highlighted and a banner alert appears.

## R4 Live quotes with demo fallback
- Acceptance: quotes come from a public keyless source. Browsers cannot call Yahoo/Stooq directly (no CORS headers) and keyless public CORS proxies were unreliable, so the primary path is a same-origin `quotes.json` snapshot refreshed server-side by a GitHub Actions workflow (server-side curl, no CORS, no secrets).
- Acceptance: fallback chain is `quotes.json` -> direct/proxy fetch for symbols missing from the snapshot -> built-in demo prices. The page always renders.
- Acceptance: a badge clearly shows LIVE or DEMO, and for snapshot data the page shows the snapshot timestamp ("as of ..."). Snapshots older than 3 days are ignored.

## R5 Privacy and scope
- No backend, login, database, API keys or secrets. No real user holdings in the repo; first-run data is fictional demo data.
