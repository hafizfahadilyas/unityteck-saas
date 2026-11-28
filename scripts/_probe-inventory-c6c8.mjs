/**
 * Inventory C6–C8 smoke: transfers · adjustments · settings (read-only + empty OK).
 */
const hosts = [
  { host: 'https://giftshop-sa.com', storeId: 'store-1', label: 'flowers' },
  { host: 'https://mieraf-ksa.com', storeId: 'store-coffee', label: 'coffee' },
];

async function getJson(url) {
  const res = await fetch(url);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* ignore */
  }
  return { status: res.status, json, text: text.slice(0, 180) };
}

for (const h of hosts) {
  const health = await fetch(`${h.host}/api/health`).then((r) => r.json().catch(() => ({})));
  const sid = encodeURIComponent(h.storeId);
  const transfers = await getJson(`${h.host}/api/stock-transfers?store_id=${sid}`);
  const adjustments = await getJson(`${h.host}/api/inventory-adjustments?store_id=${sid}`);
  const settings = await getJson(`${h.host}/api/inventory-settings?store_id=${sid}`);
  console.log(
    JSON.stringify(
      {
        label: h.label,
        health: health.status || health.database,
        db: health.db_driver || health.database,
        transfersHttp: transfers.status,
        transfersCount: Array.isArray(transfers.json?.data) ? transfers.json.data.length : null,
        transfersMeta: transfers.json?.meta || null,
        adjustmentsHttp: adjustments.status,
        adjustmentsCount: Array.isArray(adjustments.json?.data) ? adjustments.json.data.length : null,
        settingsHttp: settings.status,
        settingsHasData: Boolean(settings.json?.data && typeof settings.json.data === 'object'),
        settingsTracking: settings.json?.data?.enable_inventory_tracking ?? null,
      },
      null,
      2,
    ),
  );
}
