import * as ftp from 'basic-ftp';
import https from 'https';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

function req(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const body = opts.body || null;
    const r = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: opts.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {}),
        },
        timeout: 60000,
      },
      (res) => {
        const c = [];
        res.on('data', (d) => c.push(d));
        res.on('end', () => resolve({ s: res.statusCode, body: Buffer.concat(c).toString('utf8'), h: res.headers }));
      },
    );
    r.on('error', reject);
    if (body) r.write(body);
    r.end();
  });
}

// Stamp status so we can detect which PHP file is live
let r2 = fs.readFileSync('public/api/live_extensions_r2.php', 'utf8');
if (!r2.includes('gateway_build')) {
  r2 = r2.replace(
    "'master_owned' => true,",
    "'master_owned' => true,\n            'gateway_build' => 'ai-pay-iso-r2-20261128',",
  );
  fs.writeFileSync('public/api/live_extensions_r2.php', r2);
}
let live = fs.readFileSync('public/api/live_extensions.php', 'utf8');
if (!live.includes('gateway_build')) {
  live = live.replace(
    "'master_owned' => true,",
    "'master_owned' => true,\n            'gateway_build' => 'ai-pay-iso-live-20261128',",
  );
  fs.writeFileSync('public/api/live_extensions.php', live);
}

const client = new ftp.Client(180000);
await client.access({
  host: process.env.FTP_CENTRAL_HOST,
  user: process.env.FTP_CENTRAL_USER,
  password: process.env.FTP_CENTRAL_PASSWORD,
  secure: false,
});

await client.uploadFrom('public/.htaccess', '.htaccess');
await client.uploadFrom('dist/.htaccess', '.htaccess'); // ensure synced rules
await client.uploadFrom('public/_opcache_bust.php', '_opcache_bust.php');
await client.uploadFrom('public/api/router.php', 'api/router.php');
await client.uploadFrom('public/api/live_extensions_r2.php', 'api/live_extensions_r2.php');
await client.uploadFrom('public/api/live_extensions.php', 'api/live_extensions.php');
await client.uploadFrom('public/api/index.php', 'api/index.php');

await client.downloadTo('dist/_probe-htaccess.txt', '.htaccess');
const ht = fs.readFileSync('dist/_probe-htaccess.txt', 'utf8');
console.log('remote htaccess router?', ht.includes('router.php'));
console.log('remote htaccess opcache rule?', ht.includes('_opcache_bust'));

const list = await client.list('api');
for (const n of ['router.php', 'live_extensions_r2.php', 'index.php', 'live_extensions.php']) {
  const f = list.find((x) => x.name === n);
  console.log('api', n, f ? f.size : 'MISSING');
}
client.close();

await new Promise((r) => setTimeout(r, 2000));

const bust = await req(`https://mieraf-ksa.com/_opcache_bust.php?t=${Date.now()}`);
console.log('bust', bust.s, bust.body.slice(0, 200).replace(/\s+/g, ' '));

const st = await req('https://mieraf-ksa.com/api/ai-suite/status?store_id=store-bleco');
const sj = JSON.parse(st.body);
console.log('status build', sj.data?.gateway_build, 'trial', sj.data?.trial?.status);

// Hit router.php directly with rewritten-style path info
const body = JSON.stringify({
  store_id: 'store-bleco',
  package_id: 'ai_low',
  payment_method: 'bank_transfer',
  amount_sar: 99,
  transaction_ref: 'SMOKE-R2-' + Date.now(),
});
const submit = await req('https://mieraf-ksa.com/api/ai-suite/payment/submit', { method: 'POST', body });
console.log('submit', submit.s, submit.body.slice(0, 500));

const pays = await req('https://mieraf-ksa.com/api/ai-suite/payments?store_id=store-bleco');
console.log('bleco pays', JSON.parse(pays.body).data?.slice?.(0, 3) || JSON.parse(pays.body));
