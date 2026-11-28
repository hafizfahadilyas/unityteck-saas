const base = 'https://giftshop-sa.com';

async function check(path) {
  const r = await fetch(`${base}${path}${path.includes('?') ? '&' : '?'}t=${Date.now()}`, {
    signal: AbortSignal.timeout(45000),
  });
  const h = {};
  r.headers.forEach((v, k) => {
    h[k] = v;
  });
  const text = await r.text();
  return {
    path,
    status: r.status,
    spa: h['x-souq-spa-ver'] || null,
    bundle: h['x-souq-bundle'] || null,
    rewrite: h['x-souq-chunk-rewrite'] || null,
    resolve: h['x-souq-chunk-resolve'] || null,
    ctype: (h['content-type'] || '').slice(0, 40),
    len: text.length,
    hasResolveDyn: text.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer'),
    hasResolveTh: text.includes('vite-chunk-resolve.php?f=themeSettingsStore'),
    hasDirectDyn: /import\(["']\.\/DynamicThemeRenderer/.test(text),
    head: text.slice(0, 60).replace(/\s+/g, ' '),
  };
}

await fetch(`${base}/api/opcache-bust.php?t=${Date.now()}`).catch(() => {});

for (const p of [
  '/_chunk_diag.php',
  '/assets/spa-bundle-c02.php?__bust=1',
  '/assets/spa-bundle.php?__bust=1',
  '/assets/vite-chunk-resolve.php?f=DynamicThemeRenderer-BXXW5LEB.js',
  '/assets/vite-chunk-resolve.php?f=themeSettingsStore-DEvlTXod.js',
  '/assets/DynamicThemeRenderer-BXXW5LEB.js',
]) {
  console.log(JSON.stringify(await check(p)));
}

const home = await fetch(`${base}/?t=${Date.now()}`, { signal: AbortSignal.timeout(20000) });
const html = await home.text();
console.log(
  JSON.stringify({
    homeShell: html.includes('spa-bundle-c02.php'),
    homeOld: html.includes('spa-bundle.php?v='),
  }),
);
