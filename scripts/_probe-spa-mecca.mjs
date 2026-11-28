const api = 'https://mieraf-ksa.com';
const spa = await fetch(`${api}/assets/spa-bundle.php?v=${Date.now()}`).then((r) => r.text());
const meccas = [...spa.matchAll(/MeccaGiftsThemeView-[\w-]+\.js/g)].map((m) => m[0]);
const idxs = [...spa.matchAll(/index-[\w-]+\.js/g)].map((m) => m[0]);
console.log('mecca_refs', [...new Set(meccas)]);
console.log('index_refs', [...new Set(idxs)].slice(0, 10));
console.log('hasB5', spa.includes('B5Beg-kj'));
console.log('hasB99', spa.includes('B99mAGI1'));
for (const c of [...new Set(meccas)].slice(0, 8)) {
  const st = await fetch(`${api}/assets/${c}`).then((r) => r.status);
  console.log(c, st);
}
const html = await fetch(`https://souq-default.mieraf-ksa.com/?cb=${Date.now()}`).then((r) =>
  r.text(),
);
const scripts = [];
for (const m of html.matchAll(/src=(["'])(.*?)\1/g)) {
  const u = m[2];
  if (/assets|spa|bundle|index|chunk/i.test(u)) scripts.push(u);
}
console.log('html_scripts', scripts.slice(0, 20));
console.log('html_has_shell', html.includes('storefront-shell') || html.includes('spa-bundle'));
