const base = 'https://souq-default.mieraf-ksa.com';
const html = await (await fetch(base + '/')).text();
console.log('html head snippet:\n', html.slice(0, 2000));
console.log('---');
console.log('has root', /id=["']root["']/.test(html));
const scripts = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/g)].map((m) => m[1]);
console.log('scripts', scripts);
const bundles = [...new Set(html.match(/assets\/index-[A-Za-z0-9_-]+\.js/g) || [])];
console.log('bundles', bundles);
for (const b of bundles) {
  const r = await fetch(base + '/' + b);
  const t = await r.text();
  console.log(b, r.status, 'len', t.length, 'starts', t.slice(0, 80));
}
const jsName = bundles[0];
if (jsName) {
  const js = await (await fetch(base + '/' + jsName)).text();
  const mecca = [...new Set([...js.matchAll(/MeccaGiftsThemeView-[A-Za-z0-9_-]+\.js/g)].map((x) => x[0]))];
  const dyn = [...new Set([...js.matchAll(/DynamicThemeRenderer-[A-Za-z0-9_-]+\.js/g)].map((x) => x[0]))];
  console.log('mecca', mecca);
  console.log('dyn', dyn);
  for (const f of [...mecca, ...dyn].slice(0, 6)) {
    const path = f.startsWith('assets/') ? f : 'assets/' + f;
    const r = await fetch(base + '/' + path);
    console.log(path, r.status);
  }
}
