# Tech
- Plain HTML, CSS and ES modules. No framework, no build step, no dependencies.
- Quotes: public keyless APIs only. Never add API keys, tokens or secrets anywhere.
- Persistence: localStorage only.
- Escape all user text before inserting into the DOM (use textContent).
- Serve statically (e.g. `python3 -m http.server`).
- Live quotes: `quotes.json` snapshot written by the GitHub Actions workflow via server-side curl (keyless). The browser cannot call quote APIs directly (CORS).
