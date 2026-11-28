/**
 * Read-only C1/C2 inventory smoke — real Hostinger products by store_id.
 * No deploy. Zero mock.
 */
const hosts = [
  { host: 'https://giftshop-sa.com', storeId: 'store-1', label: 'flowers' },
  { host: 'https://mieraf-ksa.com', storeId: 'store-coffee', label: 'coffee' },
];

function stockOf(p) {
  const s = Number(p.stock ?? p.inventory ?? 0);
  return Number.isFinite(s) ? Math.max(0, s) : 0;
}

function reorderOf(p) {
  if (p.low_stock_alert != null && p.low_stock_alert !== '') return Number(p.low_stock_alert);
  if (p.lowStockAlert != null) return Number(p.lowStockAlert);
  return 5;
}

async function probe(entry) {
  const health = await fetch(`${entry.host}/api/health`).then((r) => r.json().catch(() => ({})));
  const productsUrl = `${entry.host}/api/products?store_id=${encodeURIComponent(entry.storeId)}&per_page=100`;
  const res = await fetch(productsUrl);
  const json = await res.json().catch(() => ({}));
  const arr = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
  let totalStock = 0;
  let low = 0;
  let out = 0;
  let inn = 0;
  for (const p of arr) {
    const s = stockOf(p);
    totalStock += s;
    const alert = reorderOf(p);
    if (s <= 0) out += 1;
    else if (s <= alert) low += 1;
    else inn += 1;
  }
  return {
    label: entry.label,
    host: entry.host,
    storeId: entry.storeId,
    health: health.status || health.db || health.ok || res.status,
    http: res.status,
    count: arr.length,
    totalStock,
    inStock: inn,
    low,
    out,
    warehouses: 0,
    reserved: 0,
  };
}

const rows = [];
for (const h of hosts) {
  try {
    rows.push(await probe(h));
  } catch (e) {
    rows.push({ label: h.label, error: String(e?.message || e) });
  }
}
console.log(JSON.stringify({ ok: true, slice: 'C1-C2', rows }, null, 2));
