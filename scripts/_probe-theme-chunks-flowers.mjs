/** Probe flowers lazy theme chunks + resolver (no PowerShell escaping). */
const base = 'https://giftshop-sa.com';

async function headish(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(25000) });
  const h = {};
  r.headers.forEach((v, k) => {
    h[k] = v;
  });
  const text = await r.text();
  return {
    url,
    status: r.status,
    resolve: h['x-souq-chunk-resolve'] || null,
    requested: h['x-souq-chunk-requested'] || null,
    ctype: h['content-type'] || null,
    len: text.length,
    head: text.slice(0, 60).replace(/\s+/g, ' '),
  };
}

const entry = await (await fetch(`${base}/assets/spa-bundle.php?__bust=${Date.now()}`, {
  signal: AbortSignal.timeout(45000),
})).text();
const dyn = [...new Set([...entry.matchAll(/DynamicThemeRenderer-[A-Za-z0-9_-]+\.js/g)].map((m) => m[0]))];
const th = [...new Set([...entry.matchAll(/themeSettingsStore-[A-Za-z0-9_-]+\.js/g)].map((m) => m[0]))];
console.log(JSON.stringify({ entryLen: entry.length, dyn, th }, null, 2));

const checks = [
  ...dyn.map((f) => `${base}/assets/${f}`),
  ...th.map((f) => `${base}/assets/${f}`),
  `${base}/assets/DynamicThemeRenderer-BXXW5LEB.js`,
  `${base}/assets/themeSettingsStore-DEvlTXod.js`,
  `${base}/assets/vite-chunk-resolve.php?f=DynamicThemeRenderer-BXXW5LEB.js`,
  `${base}/assets/vite-chunk-resolve.php?f=themeSettingsStore-DEvlTXod.js`,
  `${base}/assets/spa-bundle.php?chunk=DynamicThemeRenderer-BXXW5LEB.js`,
  `${base}/assets/DynamicThemeRenderer-FAKEHASH99.js`,
  `${base}/api/health`,
];

for (const u of [...new Set(checks)]) {
  console.log(JSON.stringify(await headish(u)));
}
