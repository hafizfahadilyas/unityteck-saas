const stamp = Date.now();
const urls = [
  `https://mieraf-ksa.com/storefront-shell.php?v=${stamp}`,
  `https://mieraf-ksa.com/index.html?v=${stamp}`,
  `https://mieraf-ksa.com/?nocache=${stamp}`,
  `https://souq-default.mieraf-ksa.com/storefront-shell.php?v=${stamp}`,
  `https://souq-default.mieraf-ksa.com/?nocache=${stamp}`,
];
for (const u of urls) {
  const r = await fetch(u, { headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } });
  const t = await r.text();
  const h = {};
  for (const k of [
    'cache-control',
    'cdn-cache-control',
    'x-litespeed-cache',
    'age',
    'server',
    'cf-cache-status',
    'x-hs-cache',
    'content-type',
  ]) {
    const v = r.headers.get(k);
    if (v) h[k] = v;
  }
  console.log({
    path: u.replace(/https:\/\/[^/]+/, '').split('?')[0],
    status: r.status,
    bundles: [...new Set(t.match(/assets\/index-[A-Za-z0-9_-]+\.js/g) || [])],
    h,
  });
}
