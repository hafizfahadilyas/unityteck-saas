import https from 'https';

function get(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { 'Cache-Control': 'no-cache' }, timeout: 60000 }, (r) => {
        const c = [];
        r.on('data', (d) => c.push(d));
        r.on('end', () => {
          const buf = Buffer.concat(c);
          resolve({ s: r.statusCode, len: buf.length, h: r.headers, body: buf.toString('utf8') });
        });
      })
      .on('error', reject);
  });
}

const b = await get(`https://mieraf-ksa.com/assets/spa-bundle.php?t=${Date.now()}`);
console.log('spa', b.s, b.len, b.h['x-souq-bundle'], {
  trial: b.body.includes('Free trial') || b.body.includes('تجربة مجانية'),
  slip: b.body.includes('Submit slip') || b.body.includes('إرسال الإيصال'),
  hub: b.body.includes('Store AI Agents Suite') || b.body.includes('منظومة وكلاء'),
  notConn: b.body.includes('Not Connected') || b.body.includes('غير متصل'),
});

const admin = await get(`https://mieraf-ksa.com/admin?store=bleco&tab=ai-tools&t=${Date.now()}`);
const scripts = [...admin.body.matchAll(/src=["']([^"']+)["']/g)].map((m) => m[1]);
console.log(
  'admin scripts',
  scripts.filter((s) => /spa-bundle|index-/.test(s)),
);

const health = await get('https://mieraf-ksa.com/api/health');
const hj = JSON.parse(health.body);
console.log('health', health.s, hj.database || hj.status);

for (const id of ['store-bleco', 'store-souq-default']) {
  const st = await get(`https://mieraf-ksa.com/api/ai-suite/status?store_id=${id}`);
  const j = JSON.parse(st.body);
  console.log(id, {
    trial: j.data?.trial,
    pkgs: (j.data?.payment_packages || []).map((p) => `${p.id}:${p.price_sar}`),
    bank: j.data?.bank_transfer_details?.bank_name_ar,
  });
}
