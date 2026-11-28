const host = 'https://souq-default.mieraf-ksa.com';
const api = 'https://mieraf-ksa.com';

const o = {};
o.health = await fetch(`${api}/api/health`).then((r) => r.json()).then((j) => ({
  db: j.database || j.status,
}));
o.resolve = await fetch(
  `${api}/api/storefront/resolve-domain?domain=souq-default.mieraf-ksa.com`,
).then((r) => r.json()).then((j) => ({
  store: j.store_id || j.data?.store_id,
  theme: j.theme_id || j.data?.theme_id || j.store?.theme_id,
}));

const theme = await fetch(`${api}/api/storefront/theme?store_id=store-souq-default`).then((r) =>
  r.json(),
);
const t = theme.theme || theme.data || theme;
const blocks = t.published_blocks || t.blocks || t.layout?.blocks || [];
o.theme_id = t.theme_id || t.id || theme.theme_id;
o.blockCount = Array.isArray(blocks) ? blocks.length : 0;
o.blockTypes = Array.isArray(blocks) ? blocks.map((b) => b.type || b.id) : [];
o.unsplash = JSON.stringify(t).toLowerCase().includes('unsplash');

const prods = await fetch(`${api}/api/products?store_id=store-souq-default&per_page=8`).then((r) =>
  r.json(),
);
const plist = prods.data || prods.products || [];
o.products = Array.isArray(plist) ? plist.length : 0;
o.prodSample = plist[0]
  ? { name: plist[0].name, img: String(plist[0].image || '').slice(0, 80) }
  : null;

const htmlRes = await fetch(`${host}/`);
const html = await htmlRes.text();
o.home = htmlRes.status;
o.htmlLen = html.length;
o.htmlHasB5 = html.includes('B5Beg-kj') || html.includes('index-B5Beg');
o.htmlHasSpa = html.includes('spa-bundle');
o.meccaInHtml = (html.match(/MeccaGiftsThemeView-[\w-]+\.js/) || [])[0] || null;
o.indexInHtml = (html.match(/assets\/(index-[\w-]+\.js)/) || [])[1] || null;
o.floraHexInHtml = /#102a1c|#d4af37/i.test(html);

const chunk = 'MeccaGiftsThemeView-B99mAGI1.js';
o.newMeccaHttp = await fetch(`${api}/assets/${chunk}`).then((r) => r.status);
const spa = await fetch(`${api}/assets/spa-bundle.php?v=${Date.now()}`).then((r) => r.text());
o.spaHasNewMecca = spa.includes('B99mAGI1') || spa.includes('MeccaGiftsThemeView-B99');
o.spaSnippet = spa.slice(0, 200).replace(/\s+/g, ' ');

// Check live JS for Souq markers
const meccaJs = await fetch(`${api}/assets/${chunk}`).then(async (r) => ({
  status: r.status,
  text: r.status === 200 ? await r.text() : '',
}));
o.meccaJs = {
  status: meccaJs.status,
  hasSouqHeader: meccaJs.text.includes('SOUQ_HEADER') || meccaJs.text.includes('--souq-primary'),
  hasMixedCards: meccaJs.text.includes('cardVariantMode') || meccaJs.text.includes('mixed'),
  hasFloraHardcoded: (meccaJs.text.match(/#102a1c/g) || []).length,
  size: meccaJs.text.length,
};

console.log(JSON.stringify(o, null, 2));
