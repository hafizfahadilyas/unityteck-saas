import https from 'https';

function req(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const r = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: opts.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          ...(opts.headers || {}),
        },
        timeout: 60000,
      },
      (res) => {
        const c = [];
        res.on('data', (d) => c.push(d));
        res.on('end', () =>
          resolve({ s: res.statusCode, body: Buffer.concat(c).toString('utf8'), h: res.headers }),
        );
      },
    );
    r.on('error', reject);
    if (opts.body) r.write(opts.body);
    r.end();
  });
}

const home = await req(`https://mieraf-ksa.com/admin?store=bleco&tab=ai-tools&t=${Date.now()}`);
const scripts = [...home.body.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]);
console.log('scripts', scripts);

const submit = await req('https://mieraf-ksa.com/api/ai-suite/payment/submit', {
  method: 'POST',
  body: JSON.stringify({
    store_id: 'store-bleco',
    package_id: 'ai_low',
    payment_method: 'bank_transfer',
    amount_sar: 99,
    proof_note: 'smoke-test-agent',
  }),
});
console.log('submit', submit.s, submit.body.slice(0, 500));

const pays = await req('https://mieraf-ksa.com/api/ai-suite/payments?store_id=store-bleco');
console.log('payments', pays.s, pays.body.slice(0, 500));

const status = await req('https://mieraf-ksa.com/api/ai-suite/status?store_id=store-bleco');
const j = JSON.parse(status.body);
console.log('status trial', j.data?.trial);
console.log(
  'packages',
  (j.data?.payment_packages || []).map((p) => ({
    id: p.id,
    sar: p.price_sar,
    name: p.name_en || p.name_ar,
  })),
);
console.log('bank', j.data?.bank_transfer_details);
