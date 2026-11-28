const base = 'https://giftshop-sa.com';

async function j(path) {
  const r = await fetch(`${base}${path}${path.includes('?') ? '&' : '?'}t=${Date.now()}`, {
    signal: AbortSignal.timeout(25000),
  });
  const text = await r.text();
  const h = {};
  r.headers.forEach((v, k) => {
    h[k] = v;
  });
  return { path, status: r.status, headers: h, text };
}

const bust = await j('/api/opcache-bust.php');
console.log('bust', bust.status, bust.text.slice(0, 200));

const diag = await j('/_chunk_diag.php');
console.log(diag.text);

const spa = await j('/assets/spa-bundle.php?__bust=1');
console.log(
  JSON.stringify({
    spa: spa.headers['x-souq-spa-ver'],
    rewrite: spa.headers['x-souq-chunk-rewrite'],
    len: spa.text.length,
    hasResolve: spa.text.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer'),
    hasDirect: /import\(["']\.\/DynamicThemeRenderer/.test(spa.text),
  }),
);

const res = await j('/assets/vite-chunk-resolve.php?f=DynamicThemeRenderer-BXXW5LEB.js');
console.log(
  JSON.stringify({
    resolve: res.headers['x-souq-chunk-resolve'],
    rewrite: res.headers['x-souq-chunk-rewrite'],
    hasResolveNested: res.text.includes('vite-chunk-resolve.php?f=themeSettingsStore'),
    hasDirectTh: /from["']\.\/themeSettingsStore/.test(res.text),
  }),
);

const direct = await j('/assets/DynamicThemeRenderer-BXXW5LEB.js');
console.log(
  JSON.stringify({
    directStatus: direct.status,
    resolve: direct.headers['x-souq-chunk-resolve'],
    ctype: direct.headers['content-type'],
  }),
);
