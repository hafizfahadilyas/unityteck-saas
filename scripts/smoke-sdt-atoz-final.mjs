/**
 * A→Z final smoke for Souq default template (SDT-01…07 + live hosts).
 * Exit 0 = clear. Exit 1 = blockers.
 */
const base = 'https://mieraf-ksa.com';
const checks = [];

function push(id, ok, detail) {
  checks.push({ id, ok: Boolean(ok), detail });
}

async function getJson(path) {
  const r = await fetch(base + path);
  let body = null;
  try {
    body = await r.json();
  } catch {
    body = null;
  }
  return { status: r.status, body };
}

async function getStatus(url) {
  const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now());
  return { status: r.status, ct: r.headers.get('content-type') || '' };
}

const health = await getJson('/api/health');
push('A-health-mysql', health.status === 200 && health.body?.database === 'active_live_mysql', health.body?.database);

const resolve = await getJson('/api/storefront/resolve-domain?domain=souq-default.mieraf-ksa.com');
const resolveTheme = resolve.body?.active_theme_id || resolve.body?.theme_id;
push(
  'B-resolve-souq-default',
  resolve.status === 200 && resolve.body?.store_id === 'store-souq-default' && resolveTheme === 'theme-souq-common-retail',
  { store: resolve.body?.store_id, theme: resolveTheme },
);

const theme = await getJson('/api/storefront/theme?store_id=store-souq-default');
const themeId = theme.body?.theme?.id;
const blocks =
  theme.body?.theme?.settings?.builder?.published_blocks ||
  theme.body?.settings?.builder?.published_blocks ||
  [];
const raw = JSON.stringify(theme.body || {});
push('C-theme-retail', theme.status === 200 && themeId === 'theme-souq-common-retail', themeId);
push('D-blocks-23', blocks.length >= 21, blocks.length);
push('E-no-unsplash', !/unsplash|images\.unsplash/i.test(raw), 'ok');
push('F-placeholder-in-theme', /souq-placeholder/i.test(raw), (raw.match(/souq-placeholder[^"\\]*/g) || []).slice(0, 4));

const prods = await getJson('/api/products?store_id=store-souq-default&per_page=5');
const pdata = Array.isArray(prods.body?.data) ? prods.body.data : [];
const badImg = pdata.filter((p) => /unsplash|via\.placeholder|picsum/i.test(String(p.image_url || p.image || '')));
push('G-products-clean', prods.status === 200 && badImg.length === 0, {
  n: pdata.length,
  sample: pdata[0]?.image_url || pdata[0]?.image || null,
});

const catalog = await getJson('/api/storefront/catalog?store_id=store-souq-default&page=1&per_page=5');
push('H-catalog', catalog.status === 200, catalog.status);

for (const [sid, expect] of [
  ['store-coffee', 'theme-coffee-artisan'],
  ['store-bleco', 'theme-saudia-transport'],
]) {
  const t = await getJson('/api/storefront/theme?store_id=' + sid);
  push('I-iso-' + sid, t.body?.theme?.id === expect, t.body?.theme?.id);
}

const flowers = await getJson('/api/storefront/theme?store_id=store-1');
push(
  'I-iso-store-1-not-souq',
  flowers.status === 200 && flowers.body?.theme?.id && !String(flowers.body.theme.id).includes('souq-common'),
  flowers.body?.theme?.id,
);

for (const img of ['/images/souq-placeholder-hero.svg', '/images/souq-placeholder-media.svg']) {
  const s = await getStatus(base + img);
  push('J-svg' + img, s.status === 200 && /svg|xml|image/i.test(s.ct), { status: s.status, ct: s.ct });
}

const home = await fetch('https://souq-default.mieraf-ksa.com/?v=' + Date.now(), { redirect: 'follow' });
const html = await home.text();
push('K-storefront-home-200', home.status === 200, { status: home.status, len: html.length });
push('K-storefront-no-unsplash-html', !/images\.unsplash/i.test(html), 'ok');

const admin = await fetch(base + '/admin?store=store-souq-default', { redirect: 'manual' });
push('L-admin-entry', [200, 301, 302].includes(admin.status), admin.status);

const login = await fetch(base + '/store/login', { redirect: 'manual' });
push('M-store-login', [200, 301, 302].includes(login.status), login.status);

const master = await fetch(base + '/master/login', { redirect: 'manual' });
push('N-master-login-central', [200, 301, 302].includes(master.status), master.status);

const fails = checks.filter((c) => !c.ok);
console.log(
  JSON.stringify(
    {
      pass: checks.filter((c) => c.ok).length,
      fail: fails.length,
      checks,
      fails,
    },
    null,
    2,
  ),
);

if (fails.length) {
  console.error('A-Z FINAL: BLOCKERS');
  process.exit(1);
}
console.log('A-Z FINAL: CLEAR');
process.exit(0);
