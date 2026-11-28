const base = 'https://giftshop-sa.com';

async function hit(path) {
  const u = `${base}${path}${path.includes('?') ? '&' : '?'}t=${Date.now()}`;
  const r = await fetch(u, { signal: AbortSignal.timeout(25000) });
  const h = {};
  r.headers.forEach((v, k) => {
    h[k] = v;
  });
  const t = await r.text();
  return {
    path,
    status: r.status,
    spa: h['x-souq-spa-ver'] || null,
    rewrite: h['x-souq-chunk-rewrite'] || null,
    resolve: h['x-souq-chunk-resolve'] || null,
    len: t.length,
    head: t.slice(0, 90).replace(/\s+/g, ' '),
    hasResolve: t.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer'),
    hasDirectImport: /import\(["']\.\/DynamicThemeRenderer/.test(t),
  };
}

for (const p of [
  '/api/opcache-bust.php',
  '/_opcache_bust.php',
  '/assets/spa-bundle.php?__bust=1',
  '/spa-bundle.php?__bust=1',
  '/assets/vite-chunk-resolve.php?f=DynamicThemeRenderer-BXXW5LEB.js&__bust=1',
]) {
  console.log(JSON.stringify(await hit(p)));
}

console.log('pass2', JSON.stringify(await hit('/assets/spa-bundle.php?__bust2=1')));
console.log('pass3', JSON.stringify(await hit('/assets/spa-bundle.php?__bust3=1')));
