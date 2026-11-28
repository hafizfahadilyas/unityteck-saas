import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });
const base = 'https://giftshop-sa.com';

async function openClient(kind) {
  const cfg =
    kind === 'central'
      ? {
          host: process.env.FTP_CENTRAL_HOST,
          user: process.env.FTP_CENTRAL_USER,
          password: process.env.FTP_CENTRAL_PASSWORD,
        }
      : {
          host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
          user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
          password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
        };
  const client = new ftp.Client(180000);
  try {
    await client.access({
      host: cfg.host,
      user: cfg.user,
      password: cfg.password,
      secure: true,
      secureOptions: { rejectUnauthorized: false },
    });
    return client;
  } catch {
    client.close();
    const plain = new ftp.Client(180000);
    await plain.access({
      host: cfg.host,
      user: cfg.user,
      password: cfg.password,
      secure: false,
    });
    return plain;
  }
}

const shell = fs.readFileSync(path.join(root, 'public', 'storefront-shell.php'));
const spa = fs.readFileSync(path.join(root, 'public', 'spa-bundle.php'));
const resolve = fs.readFileSync(path.join(root, 'public', 'assets', 'vite-chunk-resolve.php'));
const ht = fs.readFileSync(path.join(root, 'public', '.htaccess'));
const aht = fs.readFileSync(path.join(root, 'public', 'assets', '.htaccess'));

for (const kind of ['flowers', 'central']) {
  const client = await openClient(kind);
  try {
    await client.cd('/');
    console.log(kind, 'pwd', await client.pwd());
    await client.uploadFrom(Readable.from(ht), '.htaccess');
    await client.uploadFrom(Readable.from(shell), 'storefront-shell.php');
    await client.uploadFrom(Readable.from(spa), 'spa-bundle.php');
    await client.ensureDir('assets');
    await client.cd('/assets');
    await client.uploadFrom(Readable.from(spa), 'spa-bundle.php');
    await client.uploadFrom(Readable.from(resolve), 'vite-chunk-resolve.php');
    await client.uploadFrom(Readable.from(aht), '.htaccess');
    console.log(kind, 'core uploaded to FTP /');
  } finally {
    client.close();
  }
}

async function check(host, p) {
  const r = await fetch(`https://${host}${p}${p.includes('?') ? '&' : '?'}t=${Date.now()}`, {
    signal: AbortSignal.timeout(30000),
  });
  const h = {};
  r.headers.forEach((v, k) => {
    h[k] = v;
  });
  const text = await r.text();
  return {
    host,
    p,
    status: r.status,
    spa: h['x-souq-spa-ver'],
    rewrite: h['x-souq-chunk-rewrite'],
    resolve: h['x-souq-chunk-resolve'],
    hasResolveDyn: text.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer'),
    hasDirectDyn: /import\(["']\.\/DynamicThemeRenderer/.test(text),
    nestedTh: text.includes('vite-chunk-resolve.php?f=themeSettingsStore'),
    shellC02: text.includes('spa-bundle-c02'),
    shellOk: text.includes('/assets/spa-bundle.php'),
  };
}

await fetch(`${base}/api/opcache-bust.php?t=${Date.now()}`).catch(() => {});
await fetch(`https://mieraf-ksa.com/api/opcache-bust.php?t=${Date.now()}`).catch(() => {});

for (const host of ['giftshop-sa.com', 'mieraf-ksa.com']) {
  console.log(JSON.stringify(await check(host, '/assets/spa-bundle.php')));
  console.log(JSON.stringify(await check(host, '/assets/vite-chunk-resolve.php?f=DynamicThemeRenderer-BXXW5LEB.js')));
  console.log(JSON.stringify(await check(host, '/assets/vite-chunk-resolve.php?f=themeSettingsStore-DEvlTXod.js')));
  const home = await check(host, '/admin');
  console.log(JSON.stringify({ host, adminShellOk: home.shellOk, adminC02: home.shellC02, status: home.status }));
}
