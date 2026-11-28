const base = 'https://giftshop-sa.com';

async function check(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  const h = {};
  r.headers.forEach((v, k) => {
    h[k] = v;
  });
  const text = await r.text();
  return {
    url: url.replace(base, ''),
    status: r.status,
    spaVer: h['x-souq-spa-ver'] || null,
    resolve: h['x-souq-chunk-resolve'] || null,
    rewrite: h['x-souq-chunk-rewrite'] || null,
    ctype: (h['content-type'] || '').slice(0, 40),
    len: text.length,
    hasResolveUrl: text.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer'),
    hasDirectDyn: /["']\.\/DynamicThemeRenderer-[A-Za-z0-9_-]+\.js["']/.test(text),
    hasDirectTh: /["']\.\/themeSettingsStore-[A-Za-z0-9_-]+\.js["']/.test(text),
    head: text.slice(0, 50).replace(/\s+/g, ' '),
  };
}

const urls = [
  `${base}/assets/spa-bundle.php?__bust=${Date.now()}`,
  `${base}/assets/vite-chunk-resolve.php?f=DynamicThemeRenderer-BXXW5LEB.js`,
  `${base}/assets/vite-chunk-resolve.php?f=themeSettingsStore-DEvlTXod.js`,
  `${base}/assets/DynamicThemeRenderer-BXXW5LEB.js`,
  `${base}/assets/themeSettingsStore-DEvlTXod.js`,
  `${base}/assets/DynamicThemeRenderer-FAKEHASH99.js`,
  `${base}/api/health`,
];

for (const u of urls) {
  console.log(JSON.stringify(await check(u)));
}
