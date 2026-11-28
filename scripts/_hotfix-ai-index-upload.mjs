import * as ftp from 'basic-ftp';
import https from 'https';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

function get(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { timeout: 120000, headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } }, (r) => {
        const chunks = [];
        r.on('data', (d) => chunks.push(d));
        r.on('end', () => {
          const buf = Buffer.concat(chunks);
          resolve({ s: r.statusCode, len: buf.length, h: r.headers, body: buf.toString('utf8') });
        });
      })
      .on('error', reject);
  });
}

const assetsDir = 'dist/assets';
const indexJs = fs
  .readdirSync(assetsDir)
  .filter((n) => /^index-[A-Za-z0-9_-]+\.js$/.test(n) && !n.includes('latest'))
  .sort((a, b) => fs.statSync(path.join(assetsDir, b)).mtimeMs - fs.statSync(path.join(assetsDir, a)).mtimeMs)[0];

if (!indexJs) throw new Error('No index-*.js in dist/assets');
const neuPath = path.join(assetsDir, indexJs);
const neu = fs.readFileSync(neuPath);
fs.writeFileSync(path.join(assetsDir, 'index-latest-bundle.js'), neu);
console.log('using', indexJs, neu.length);

if (!fs.existsSync('public/assets/spa-bundle.php')) {
  fs.copyFileSync('public/spa-bundle.php', 'public/assets/spa-bundle.php');
}

const client = new ftp.Client(180000);
await client.access({
  host: process.env.FTP_CENTRAL_HOST,
  user: process.env.FTP_CENTRAL_USER,
  password: process.env.FTP_CENTRAL_PASSWORD,
  secure: false,
});
console.log('pwd', await client.pwd());

const uploads = [
  [neuPath, `assets/${indexJs}`],
  [path.join(assetsDir, 'index-latest-bundle.js'), 'assets/index-latest-bundle.js'],
  ['public/assets/spa-bundle.php', 'assets/spa-bundle.php'],
  ['public/spa-bundle.php', 'spa-bundle.php'],
  ['public/storefront-shell.php', 'storefront-shell.php'],
  ['public/.htaccess', '.htaccess'],
  ['dist/index.html', 'index.html'],
  ['public/api/live_extensions.php', 'api/live_extensions.php'],
];

for (const [local, remote] of uploads) {
  await client.uploadFrom(local, remote);
  console.log('OK', remote, fs.statSync(local).size);
}

const root = await client.list();
console.log(
  'root php',
  ['spa-bundle.php', 'storefront-shell.php'].map((n) => {
    const f = root.find((x) => x.name === n);
    return `${n}:${f ? f.size : 'MISSING'}`;
  }),
);
await client.cd('assets');
const alist = await client.list();
console.log(
  'assets',
  ['spa-bundle.php', 'index-latest-bundle.js', indexJs].map((n) => {
    const f = alist.find((x) => x.name === n);
    return `${n}:${f ? f.size : 'MISSING'}`;
  }),
);
client.close();

await new Promise((r) => setTimeout(r, 2500));

for (const url of [
  `https://mieraf-ksa.com/assets/spa-bundle.php?t=${Date.now()}`,
  `https://mieraf-ksa.com/spa-bundle.php?t=${Date.now()}`,
  `https://mieraf-ksa.com/assets/index-latest-bundle.js?t=${Date.now()}`,
]) {
  const r = await get(url);
  console.log(url.split('.com')[1].split('?')[0], {
    s: r.s,
    len: r.len,
    cache: r.h['x-hcdn-cache-status'],
    souq: r.h['x-souq-bundle'],
    ctype: (r.h['content-type'] || '').slice(0, 40),
    trial: r.body.includes('تجربة مجانية') || r.body.includes('Free trial'),
    hub: r.body.includes('منظومة وكلاء') || r.body.includes('Store AI Agents Suite'),
    slip: r.body.includes('إرسال الإيصال') || r.body.includes('Submit slip'),
  });
}

const home = await get(`https://mieraf-ksa.com/admin?store=bleco&tab=ai-tools&t=${Date.now()}`);
console.log(
  'admin refs',
  [...home.body.matchAll(/(?:spa-bundle\.php|assets\/index)[^"'>\s]*/g)].map((m) => m[0]),
);

const health = await get('https://mieraf-ksa.com/api/health');
const hj = JSON.parse(health.body);
console.log('health', health.s, hj.status || hj.database || hj);

const st = await get('https://mieraf-ksa.com/api/ai-suite/status?store_id=store-bleco');
const sj = JSON.parse(st.body);
console.log('bleco', {
  trial: sj.data?.trial,
  pkgs: (sj.data?.payment_packages || []).map((p) => `${p.id}:${p.price_sar}`),
  bank: sj.data?.bank_transfer_details?.bank_name_ar,
});
