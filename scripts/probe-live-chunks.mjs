const base = 'https://mieraf-ksa.com';
const html = await (await fetch(base + '/')).text();
const bundles = [...new Set(html.match(/assets\/index-[A-Za-z0-9_-]+\.js/g) || [])];
const css = [...new Set(html.match(/assets\/index-[A-Za-z0-9_-]+\.css/g) || [])];
console.log({ bundles, css });
const jsName = bundles[0];
const checks = [
  ...bundles,
  ...css,
  'assets/tenantApi-C6RatC3t.js',
  'assets/storeLogo-DEZ6GDv7.js',
  'assets/storeChrome-FMyzwaNP.js',
  'assets/MeccaGiftsThemeView-WN4o_Lha.js',
  'assets/DynamicThemeRenderer-CiopHs4X.js',
  'images/souq-placeholder-hero.svg',
];
if (jsName) {
  const js = await (await fetch(base + '/' + jsName)).text();
  const refs = [...new Set([...js.matchAll(/assets\/([A-Za-z0-9_-]+\.js)/g)].map((m) => 'assets/' + m[1]))];
  // sample important
  for (const r of refs) {
    if (/tenantApi|storeChrome|storeLogo|MeccaGifts|DynamicTheme|isSouq/i.test(r)) checks.push(r);
  }
}
const uniq = [...new Set(checks)];
const results = [];
for (const p of uniq) {
  const r = await fetch(base + '/' + p + '?v=' + Date.now());
  results.push({ p, status: r.status });
}
const bad = results.filter((x) => x.status !== 200);
console.log(JSON.stringify({ ok: results.filter((x) => x.status === 200).length, bad }, null, 2));
process.exit(bad.length ? 1 : 0);
