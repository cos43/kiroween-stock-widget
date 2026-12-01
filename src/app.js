const KEY = 'stock-widget:holdings:v1';
const REFRESH_MS = 60000;

// Fictional demo data only. Not anyone's real holdings.
const DEMO_PRICES = { AAPL: 227.5, MSFT: 415.2, NVDA: 138.9, TSLA: 242.1, KO: 63.4, AMZN: 201.7, GOOGL: 176.3 };
const DEMO_HOLDINGS = [
  { id: 'd1', symbol: 'AAPL', shares: 10, cost: 190, trigger: 250, side: 'below' },
  { id: 'd2', symbol: 'MSFT', shares: 5, cost: 380, trigger: 400, side: 'below' }, // already crossed in demo
  { id: 'd3', symbol: 'NVDA', shares: 20, cost: 150, trigger: null, side: null },
  { id: 'd4', symbol: 'KO', shares: 40, cost: 60, trigger: null, side: null },
];

// ---- pure helpers ----
export const sideOf = (price, trigger) => (price >= trigger ? 'above' : 'below');
export function isTriggered(h, price) {
  if (h.trigger == null || h.side == null || price == null) return false;
  return h.side === 'above' ? price < h.trigger : price >= h.trigger;
}
export function calc(h, price) {
  if (price == null) return null;
  const value = h.shares * price;
  const pl = (price - h.cost) * h.shares;
  const pct = h.cost > 0 ? ((price - h.cost) / h.cost) * 100 : 0;
  return { value, pl, pct };
}

// ---- state ----
let holdings = load();
let prices = {};      // symbol -> price
let mode = 'DEMO';    // 'LIVE' | 'DEMO'
let updatedAt = null;
let source = '';

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return structuredClone(DEMO_HOLDINGS);
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch { return structuredClone(DEMO_HOLDINGS); }
}
const save = () => localStorage.setItem(KEY, JSON.stringify(holdings));

// ---- quotes ----
const yahoo = s => `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=1d&range=1d`;
const SOURCES = [
  u => u,
  u => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
  u => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
];

async function fetchOne(symbol) {
  for (const wrap of SOURCES) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(wrap(yahoo(symbol)), { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) continue;
      const p = (await res.json())?.chart?.result?.[0]?.meta?.regularMarketPrice;
      if (typeof p === 'number' && p > 0) return p;
    } catch { /* try next source */ }
  }
  return null;
}

const SNAPSHOT_MAX_AGE_MS = 3 * 24 * 3600 * 1000; // older snapshots are ignored

// Same-origin quotes.json, refreshed server-side by .github/workflows/quotes.yml.
async function fetchSnapshot() {
  try {
    const res = await fetch('quotes.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const j = await res.json();
    const asOf = new Date(j.asOf);
    if (isNaN(asOf) || Date.now() - asOf > SNAPSHOT_MAX_AGE_MS || typeof j.quotes !== 'object') return null;
    const map = {};
    for (const [s, q] of Object.entries(j.quotes)) if (q && q.price > 0) map[s] = q.price;
    return Object.keys(map).length ? { asOf, map } : null;
  } catch { return null; }
}

// Fallback chain: quotes.json snapshot -> direct/proxy fetch (per missing symbol) -> demo prices.
async function refresh() {
  const symbols = [...new Set(holdings.map(h => h.symbol))];
  const snap = await fetchSnapshot();
  const next = {};
  let anyLive = false;
  if (snap) for (const s of symbols) if (snap.map[s] != null) { next[s] = snap.map[s]; anyLive = true; }
  const missing = symbols.filter(s => next[s] == null);
  const results = await Promise.all(missing.map(async s => [s, await fetchOne(s)]));
  for (const [s, p] of results) if (p != null) { next[s] = p; anyLive = true; }

  if (anyLive) {
    mode = 'LIVE';
    source = snap && Object.keys(next).some(s => snap.map[s] != null)
      ? `snapshot as of ${snap.asOf.toLocaleString()}` : 'direct';
  } else {
    mode = 'DEMO'; source = 'built-in demo prices';
    for (const s of symbols) if (DEMO_PRICES[s] != null) next[s] = DEMO_PRICES[s];
  }
  prices = next;
  updatedAt = new Date();
  render();
}

// ---- rendering ----
const $ = id => document.getElementById(id);
const money = n => n.toLocaleString(undefined, { style: 'currency', currency: 'USD' });
const signed = n => (n >= 0 ? '+' : '−') + money(Math.abs(n));
const cls = n => (n >= 0 ? 'pos' : 'neg');

function td(text, className) {
  const el = document.createElement('td');
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function render() {
  // lazily arm trigger lines once a price is known
  let armed = false;
  for (const h of holdings) {
    if (h.trigger != null && h.side == null && prices[h.symbol] != null) {
      h.side = sideOf(prices[h.symbol], h.trigger); armed = true;
    }
  }
  if (armed) save();

  const badge = $('badge');
  badge.textContent = mode;
  badge.className = 'badge ' + mode.toLowerCase();
  badge.title = mode === 'LIVE' ? 'Live quotes from a public API' : 'Quote API unreachable: showing built-in demo prices';
  $('updated').textContent = updatedAt ? `Checked ${updatedAt.toLocaleTimeString()} · ${source}` : '';

  const rows = $('rows');
  rows.replaceChildren();
  let totalValue = 0, totalCost = 0;
  const hit = [];

  for (const h of holdings) {
    const price = prices[h.symbol];
    const c = calc(h, price);
    const trig = isTriggered(h, price);
    if (trig) hit.push(h);
    if (c) { totalValue += c.value; totalCost += h.cost * h.shares; }

    const tr = document.createElement('tr');
    tr.dataset.symbol = h.symbol;
    if (trig) tr.classList.add('triggered');
    tr.append(
      td(h.symbol), td(String(h.shares)), td(money(h.cost)),
      td(price != null ? money(price) : 'n/a'),
      td(c ? money(c.value) : '—'),
      td(c ? signed(c.pl) : '—', c && cls(c.pl)),
      td(c ? `${c.pct >= 0 ? '+' : '−'}${Math.abs(c.pct).toFixed(2)}%` : '—', c && cls(c.pct)),
    );

    const tt = document.createElement('td');
    const inp = document.createElement('input');
    inp.type = 'number'; inp.step = 'any'; inp.min = '0';
    inp.placeholder = 'none'; inp.style.width = '90px';
    inp.setAttribute('aria-label', `Trigger line for ${h.symbol}`);
    if (h.trigger != null) inp.value = h.trigger;
    inp.addEventListener('change', () => setTrigger(h.id, inp.value));
    tt.append(inp);
    if (trig) tt.append(' 🔔');
    tr.append(tt);

    const del = document.createElement('td');
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = 'Delete'; b.className = 'delete';
    b.setAttribute('aria-label', `Delete ${h.symbol}`);
    b.addEventListener('click', () => { holdings = holdings.filter(x => x.id !== h.id); save(); render(); });
    del.append(b); tr.append(del);
    rows.append(tr);
  }

  if (holdings.length === 0) {
    const tr = document.createElement('tr');
    const cell = td('No holdings yet. Add one above.');
    cell.colSpan = 9; cell.style.textAlign = 'center';
    tr.append(cell); rows.append(tr);
  }

  const totals = $('totals');
  totals.replaceChildren();
  if (holdings.length) {
    const pl = totalValue - totalCost;
    const pct = totalCost > 0 ? (pl / totalCost) * 100 : 0;
    const tr = document.createElement('tr');
    tr.append(td('Total'), td(''), td(''), td(''), td(money(totalValue)),
      td(signed(pl), cls(pl)), td(`${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(2)}%`, cls(pct)), td(''), td(''));
    totals.append(tr);
  }

  const banner = $('banner');
  if (hit.length) {
    banner.textContent = '🔔 Trigger line crossed: ' + hit.map(h => `${h.symbol} @ ${prices[h.symbol]} (line ${h.trigger})`).join(', ');
    banner.hidden = false;
  } else banner.hidden = true;
}

// ---- actions ----
function setTrigger(id, value) {
  const h = holdings.find(x => x.id === id);
  if (!h) return;
  const v = parseFloat(value);
  if (value === '' || !(v > 0)) { h.trigger = null; h.side = null; }
  else { h.trigger = v; h.side = null; } // re-armed against current price in render()
  save(); render();
}

function showError(msg) {
  const e = $('form-error');
  e.textContent = msg || ''; e.hidden = !msg;
}

$('add-form').addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target;
  const symbol = f.symbol.value.trim().toUpperCase();
  const shares = parseFloat(f.shares.value);
  const cost = parseFloat(f.cost.value);
  const trigger = f.trigger.value === '' ? null : parseFloat(f.trigger.value);
  if (!/^[A-Z0-9.\-^=]{1,12}$/.test(symbol)) return showError('Enter a valid symbol.');
  if (!(shares > 0)) return showError('Shares must be greater than 0.');
  if (!(cost > 0)) return showError('Cost price must be greater than 0.');
  if (trigger !== null && !(trigger > 0)) return showError('Trigger line must be greater than 0.');
  showError('');
  holdings.push({ id: crypto.randomUUID(), symbol, shares, cost, trigger, side: null });
  save(); f.reset();
  render();
  await refresh(); // fetch price for new symbol, which also arms its trigger
});

$('refresh').addEventListener('click', refresh);

render();
refresh();
setInterval(refresh, REFRESH_MS);
