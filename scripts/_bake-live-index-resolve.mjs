/**
 * Download live spa-bundle JS → bake resolve URLs → upload as newest index + theme chunks.
 * Also ship spa-bundle-c02.php + shell/htaccess pointing at it.
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });
const base = 'https://giftshop-sa.com';

function rewriteViteChunkUrls(js) {
  let out = js;
  out = out.replace(
    /((?:import\s*\(|from)\s*)(["'])\.\/([A-Za-z0-9][A-Za-z0-9._-]*-[A-Za-z0-9_-]{6,}\.js)\2/g,
    (_m, lead, q, file) => `${lead}${q}/assets/vite-chunk-resolve.php?f=${file}${q}`,
  );
  out = out.replace(
    /(["'])(?:\.\/|\/)?assets\/([A-Za-z0-9][A-Za-z0-9._-]*-[A-Za-z0-9_-]{6,}\.js)\1/g,
    (_m, q, file) => `${q}/assets/vite-chunk-resolve.php?f=${file}${q}`,
  );
  return out;
}

async function openClient() {
  const cfg = {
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

const spaRes = await fetch(`${base}/assets/spa-bundle.php?__dl=${Date.now()}`, {
  signal: AbortSignal.timeout(60000),
});
const liveBundleName = spaRes.headers.get('x-souq-bundle') || 'index-unknown.js';
const liveJs = await spaRes.text();
console.log('live bundle', liveBundleName, 'len', liveJs.length, 'spaVer', spaRes.headers.get('x-souq-spa-ver'));

const bakedIndex = rewriteViteChunkUrls(liveJs);
console.log('baked index resolve refs', (bakedIndex.match(/vite-chunk-resolve\.php\?f=DynamicThemeRenderer/g) || []).length);

const assetsDir = path.join(root, 'dist', 'assets');
const themeNames = [
  'DynamicThemeRenderer-BXXW5LEB.js',
  'themeSettingsStore-DEvlTXod.js',
  'DynamicThemeRenderer-DBvu1_kq.js',
  'themeSettingsStore-DIXSxIOL.js',
];

const buffers = new Map();
// New hashed name so spa-bundle mtime sort picks it first
const newIndexName = `index-SouqC02fix.js`;
buffers.set(`assets/${newIndexName}`, Buffer.from(bakedIndex, 'utf8'));
buffers.set('assets/index-latest-bundle.js', Buffer.from(bakedIndex, 'utf8'));
// Also overwrite the live hash name if we know it
if (liveBundleName && liveBundleName.startsWith('index-')) {
  buffers.set(`assets/${liveBundleName}`, Buffer.from(bakedIndex, 'utf8'));
}

for (const name of themeNames) {
  const full = path.join(assetsDir, name);
  if (!fs.existsSync(full)) continue;
  const baked = rewriteViteChunkUrls(fs.readFileSync(full, 'utf8'));
  buffers.set(`assets/${name}`, Buffer.from(baked, 'utf8'));
  console.log('baked theme', name, baked.includes('vite-chunk-resolve.php'));
}
buffers.set(
  'assets/DynamicThemeRenderer-latest.js',
  buffers.get('assets/DynamicThemeRenderer-DBvu1_kq.js') ||
    buffers.get('assets/DynamicThemeRenderer-BXXW5LEB.js'),
);
buffers.set(
  'assets/themeSettingsStore-latest.js',
  buffers.get('assets/themeSettingsStore-DIXSxIOL.js') ||
    buffers.get('assets/themeSettingsStore-DEvlTXod.js'),
);

const spaC02 = fs.readFileSync(path.join(root, 'public', 'spa-bundle.php'));
buffers.set('assets/spa-bundle-c02.php', spaC02);
buffers.set('spa-bundle-c02.php', spaC02);
buffers.set('assets/vite-chunk-resolve.php', fs.readFileSync(path.join(root, 'public', 'assets', 'vite-chunk-resolve.php')));
buffers.set('assets/.htaccess', fs.readFileSync(path.join(root, 'public', 'assets', '.htaccess')));

let shell = fs.readFileSync(path.join(root, 'public', 'storefront-shell.php'), 'utf8');
shell = shell.split('/assets/spa-bundle.php').join('/assets/spa-bundle-c02.php');
buffers.set('storefront-shell.php', Buffer.from(shell, 'utf8'));

let ht = fs.readFileSync(path.join(root, 'public', '.htaccess'), 'utf8');
if (!ht.includes('_chunk_diag')) {
  ht = ht.replace(
    'RewriteRule ^_opcache_bust\\.php$ - [L]',
    'RewriteRule ^_opcache_bust\\.php$ - [L]\n  RewriteRule ^_chunk_diag\\.php$ - [L]\n  RewriteRule ^spa-bundle-c02\\.php$ - [L]',
  );
}
ht = ht.replace(
  /RewriteRule \^assets\/index-\[A-Za-z0-9_-\]\+\\.js\$ \/assets\/spa-bundle(?:-c02)?\.php \[L,QSA\]/,
  'RewriteRule ^assets/index-[A-Za-z0-9_-]+\\.js$ /assets/spa-bundle-c02.php [L,QSA]',
);
buffers.set('.htaccess', Buffer.from(ht, 'utf8'));
buffers.set('_chunk_diag.php', fs.readFileSync(path.join(root, 'public', '_chunk_diag.php')));

const client = await openClient();
try {
  for (const [key, dir, name] of [
    ['.htaccess', '/public_html', '.htaccess'],
    ['storefront-shell.php', '/public_html', 'storefront-shell.php'],
    ['spa-bundle-c02.php', '/public_html', 'spa-bundle-c02.php'],
    ['_chunk_diag.php', '/public_html', '_chunk_diag.php'],
  ]) {
    await client.cd(dir);
    await client.uploadFrom(Readable.from(buffers.get(key)), name);
    console.log('↑', `${dir}/${name}`, buffers.get(key).length);
  }
  await client.cd('/public_html/assets');
  for (const [key, buf] of buffers) {
    if (!key.startsWith('assets/') || !buf) continue;
    await client.uploadFrom(Readable.from(buf), path.basename(key));
    console.log('↑', key, buf.length);
  }
} finally {
  client.close();
}

console.log('DONE', { liveBundleName, newIndexName, files: buffers.size });
