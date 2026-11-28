const hosts = [
  { host: 'https://giftshop-sa.com', storeId: 'store-1', label: 'flowers' },
  { host: 'https://mieraf-ksa.com', storeId: 'store-coffee', label: 'coffee' },
];

for (const h of hosts) {
  const health = await fetch(`${h.host}/api/health`).then((r) => r.json().catch(() => ({})));
  const mov = await fetch(`${h.host}/api/stock-movements?store_id=${encodeURIComponent(h.storeId)}`);
  const movText = await mov.text();
  let json = null;
  try {
    json = JSON.parse(movText);
  } catch {
    /* ignore */
  }
  const spa = await fetch(`${h.host}/assets/spa-bundle.php?v=${Date.now()}`);
  const spaBody = await spa.text();
  console.log(
    JSON.stringify(
      {
        label: h.label,
        health: health.status || health.database,
        db: health.db_name,
        movementsHttp: mov.status,
        movementsCount: Array.isArray(json?.data) ? json.data.length : null,
        meta: json?.meta || null,
        spaHttp: spa.status,
        spaHasMovements: spaBody.includes('stock-movements') || spaBody.includes('InventoryMovements'),
        spaHasInventory: spaBody.includes('StoreInventory'),
      },
      null,
      2,
    ),
  );
}
