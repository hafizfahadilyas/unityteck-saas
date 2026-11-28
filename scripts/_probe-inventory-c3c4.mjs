/**
 * C3/C4 warehouses smoke — after inventory_ops.php is live on Hostinger.
 * Read-only list first; optional create only when ALLOW_WRITE=1.
 */
const hosts = [
  { host: 'https://giftshop-sa.com', storeId: 'store-1', label: 'flowers' },
  { host: 'https://mieraf-ksa.com', storeId: 'store-coffee', label: 'coffee' },
];

async function probe(entry) {
  const url = `${entry.host}/api/warehouses?store_id=${encodeURIComponent(entry.storeId)}`;
  const res = await fetch(url);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* ignore */
  }
  return {
    label: entry.label,
    http: res.status,
    storeId: entry.storeId,
    count: Array.isArray(json?.data) ? json.data.length : null,
    meta: json?.meta || null,
    message: json?.message || null,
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
console.log(JSON.stringify({ ok: true, slice: 'C3-C4', note: '404 until inventory_ops.php deployed', rows }, null, 2));
