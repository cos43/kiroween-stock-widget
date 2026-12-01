#!/usr/bin/env bash
# Fetch quotes server-side (no CORS, no keys) from Yahoo's public chart endpoint
# and write quotes.json at the project root. Used by .github/workflows/quotes.yml.
set -euo pipefail
cd "$(dirname "$0")/.."
SYMBOLS="${SYMBOLS:-AAPL MSFT NVDA TSLA KO AMZN GOOGL}"
TMP="$(mktemp)"; echo '{}' > "$TMP"
for s in $SYMBOLS; do
  body="$(curl -fsS -m 20 -A 'Mozilla/5.0' "https://query1.finance.yahoo.com/v8/finance/chart/${s}?interval=1d&range=1d" || true)"
  [ -z "$body" ] && { echo "skip $s: no response" >&2; continue; }
  entry="$(printf '%s' "$body" | jq -c '.chart.result[0].meta | select(.regularMarketPrice != null) | {price: .regularMarketPrice, marketTime: .regularMarketTime}' 2>/dev/null || true)"
  [ -z "$entry" ] && { echo "skip $s: no price" >&2; continue; }
  jq --arg s "$s" --argjson e "$entry" '. + {($s): $e}' "$TMP" > "$TMP.n" && mv "$TMP.n" "$TMP"
done
if [ "$(jq 'length' "$TMP")" -eq 0 ]; then echo "no quotes fetched; keeping existing quotes.json" >&2; exit 1; fi
jq --arg t "$(date -u +%Y-%m-%dT%H:%M:%SZ)" '{asOf: $t, source: "yahoo-chart (public, keyless)", quotes: .}' "$TMP" > quotes.json
rm -f "$TMP"; cat quotes.json
