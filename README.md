# stock-widget

A single-page portfolio companion: live quotes, floating P/L vs cost basis, and trigger-line alerts. Built for the Kiroween 2026 hackathon with Kiro specs, steering docs and agent hooks.

It is a generic tool. Anyone can enter their own holdings, which are stored only in their own browser (localStorage). The public demo ships with fictional demo data only. No real holdings, accounts, API keys or secrets are included.

## Features

- Holdings table: symbol, shares, cost basis, live price, market value, floating P/L in amount and percent, plus totals.
- Add and delete holdings in the page. Holdings persist in localStorage.
- One trigger line per holding. When the price crosses it, the row is highlighted and a banner alert appears.
- A badge shows whether prices are **LIVE** or **DEMO**, with an "as of" timestamp for snapshot data.

## Run locally

No build step and no dependencies.

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Open it through a local server, not `file://`, so the page can load `quotes.json`.

## How live quotes work

Browsers can't call free quote endpoints such as Yahoo Finance or Stooq directly, because those endpoints send no CORS headers. The free public CORS proxies we tested were down or required keys. So prices are fetched server-side and published as a static file:

1. The GitHub Actions workflow `.github/workflows/quotes.yml` runs `scripts/fetch-quotes.sh` every 15 minutes during US market hours (Mon-Fri) and on manual dispatch. The script uses `curl` against Yahoo's public keyless chart endpoint, writes `quotes.json` at the repo root, and commits it if it changed. Server-side `curl` isn't subject to CORS and needs no secrets.
2. The page loads prices in this order:
   1. Same-origin `quotes.json`, ignored if older than 3 days. Badge shows LIVE with "snapshot as of ...".
   2. A direct Yahoo fetch, then public CORS proxies, for any symbol missing from the snapshot. This is best effort.
   3. Built-in demo prices if nothing else worked. Badge shows DEMO, so the page always renders.

The snapshot covers `AAPL MSFT NVDA TSLA KO AMZN GOOGL`. Edit `SYMBOLS` in `scripts/fetch-quotes.sh` to change the list. Other symbols show "n/a" unless a browser-side source answers.

## Project layout

- `index.html`, `src/app.js`, `src/style.css`: the app.
- `quotes.json`: generated quote snapshot.
- `scripts/fetch-quotes.sh`: snapshot generator.
- `.github/workflows/quotes.yml`: schedule for the generator.
- `.kiro/specs/stock-widget/`: requirements, design and tasks.
- `.kiro/steering/`: product, tech and structure guidance.
- `.kiro/hooks/`: an agent hook that checks saved files for secrets or real holdings.

Not financial advice. Quotes may be delayed.
