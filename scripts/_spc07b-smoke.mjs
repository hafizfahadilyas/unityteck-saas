async function check(u) {
  const r = await fetch(u, { redirect: 'follow' });
  return r.status;
}

async function post(url, body, headers = {}) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const t = await r.text();
  let j;
  try {
    j = JSON.parse(t);
  } catch {
    j = { raw: t.slice(0, 200) };
  }
  return { s: r.status, j };
}

const body = { city: 'مكة المكرمة', order_total: 150, total_weight_kg: 1 };

const healthF = await fetch('https://giftshop-sa.com/api/health').then((r) => r.json());
const healthC = await fetch('https://mieraf-ksa.com/api/health').then((r) => r.json());
console.log(
  'health-flowers',
  healthF.status || healthF.ok,
  healthF.database || healthF.db || healthF.mode,
  healthF.db_name || '',
);
console.log(
  'health-central',
  healthC.status || healthC.ok,
  healthC.database || healthC.db || healthC.mode,
  healthC.db_name || '',
);

const html = await (await fetch('https://mieraf-ksa.com/', { redirect: 'follow' })).text();
const m = html.match(/assets\/(index-[A-Za-z0-9_-]+\.js)/);
const css = html.match(/assets\/(index-[A-Za-z0-9_-]+\.css)/);
console.log('central-html-bundle', m && m[1], css && css[1]);
if (m) console.log('central-js', await check(`https://mieraf-ksa.com/assets/${m[1]}`));
if (css) console.log('central-css', await check(`https://mieraf-ksa.com/assets/${css[1]}`));
console.log('central-home', await check('https://mieraf-ksa.com/'));

const f = await post('https://giftshop-sa.com/api/storefront/shipping/calculate', {
  ...body,
  store_id: 'store-1',
});
const fz = f.j.matched_zone;
console.log(
  'flowers-calc',
  f.s,
  'fee=',
  f.j.calculated_shipping_fee ?? f.j.rate,
  'matched=',
  fz && (fz.name || fz.id),
  'zoneRate=',
  fz && (fz.rate ?? fz.price ?? fz.shipping_fee),
);
console.log('flowers-zone-json', JSON.stringify(fz).slice(0, 400));

const c = await post('https://mieraf-ksa.com/api/storefront/shipping/calculate', {
  ...body,
  store_id: 'store-coffee',
});
console.log(
  'coffee-calc',
  c.s,
  'fee=',
  c.j.calculated_shipping_fee ?? c.j.rate,
  'matched=',
  c.j.matched_zone && (c.j.matched_zone.name || c.j.matched_zone.id || c.j.matched_zone),
  'methods=',
  (c.j.available_methods || c.j.methods || []).length,
);

const b = await post('https://mieraf-ksa.com/api/storefront/shipping/calculate', {
  ...body,
  store_id: 'store-bleco',
});
console.log(
  'bleco-calc',
  b.s,
  'fee=',
  b.j.calculated_shipping_fee ?? b.j.rate,
  'matched=',
  b.j.matched_zone && (b.j.matched_zone.name || b.j.matched_zone.id || b.j.matched_zone),
  'methods=',
  (b.j.available_methods || b.j.methods || []).length,
);

if (!fz) {
  console.error('FAIL: flowers matched_zone null');
  process.exit(1);
}
console.log('SPC-07b PASS');
