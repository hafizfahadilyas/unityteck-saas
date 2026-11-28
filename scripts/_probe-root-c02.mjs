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
    ctype: (h['content-type'] || '').slice(0, 45),
    len: text.length,
    hasResolveDyn: text.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer'),
    hasResolveTh: text.includes('vite-chunk-resolve.php?f=themeSettingsStore'),
    hasDirectDyn: /import\(["']\.\/DynamicThemeRenderer/.test(text),
    hasNestedResolveTh: text.includes('vite-chunk-resolve.php?f=themeSettingsStore'),
    jsonPreview: text.trim().startsWith('{') ? text.slice(0, 500) : null,
    head: text.slice(0, 70).replace(/\s+/g, ' '),
  };
}

console.log(JSON.stringify(await check('/_souq_bust_c02.php'), null, 2));
console.log(JSON.stringify(await check('/spa-bundle-c02.php?__bust=1')));
console.log(JSON.stringify(await check('/assets/vite-chunk-resolve.php?f=DynamicThemeRenderer-BXXW5LEB.js')));
console.log(JSON.stringify(await check('/assets/vite-chunk-resolve.php?f=themeSettingsStore-DEvlTXod.js')));

const home = await (await fetch(`${base}/admin?store=store-1&t=${Date.now()}`, { signal: AbortSignal.timeout(20000) })).text();
console.log(
  JSON.stringify({
    adminHasC02: home.includes('spa-bundle-c02.php'),
    adminHasOld: /spa-bundle\.php\?v=/.test(home) && !home.includes('spa-bundle-c02'),
  }),
);
