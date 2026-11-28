/**
 * Bake vite-chunk-resolve.php?f= into index + theme chunks, upload to flowers.
 * Works even when Hostinger keeps a stale spa-bundle.php in OPcache.
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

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

function latest(dir, prefix) {
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(prefix) && f.endsWith('.js') && !f.includes('latest') && !f.includes('spa'));
  if (!files.length) return null;
  return files.sort(
    (a, b) => fs.statSync(path.join(dir, b)).mtimeMs - fs.statSync(path.join(dir, a)).mtimeMs,
  )[0];
}

const assetsDir = path.join(root, 'dist', 'assets');
const stage = path.join(root, '.deploy-chunk-proxy');
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });

// Prefer the LIVE entry hash from spa-bundle if present locally; else newest index
const liveIndexHint = 'index-BHF0WghC.js'; // may not exist locally
const indexName =
  (fs.existsSync(path.join(assetsDir, liveIndexHint)) && liveIndexHint) ||
  latest(assetsDir, 'index-');
if (!indexName) {
  console.error('No index-*.js in dist/assets');
  process.exit(1);
}

const themeFiles = [
  'DynamicThemeRenderer-BXXW5LEB.js',
  'DynamicThemeRenderer-DBvu1_kq.js',
  'themeSettingsStore-DEvlTXod.js',
  'themeSettingsStore-DIXSxIOL.js',
].filter((f) => fs.existsSync(path.join(assetsDir, f)));

const toBake = [indexName, ...themeFiles];
const buffers = new Map();

for (const name of toBake) {
  const raw = fs.readFileSync(path.join(assetsDir, name), 'utf8');
  const baked = rewriteViteChunkUrls(raw);
  fs.writeFileSync(path.join(stage, name), baked);
  buffers.set(`assets/${name}`, Buffer.from(baked, 'utf8'));
  console.log('baked', name, raw.length, '→', baked.length, 'resolve?', baked.includes('vite-chunk-resolve.php'));
}

// Always publish as index-latest-bundle.js (spa-bundle prefers this / newest)
const indexBaked = buffers.get(`assets/${indexName}`);
buffers.set('assets/index-latest-bundle.js', indexBaked);
buffers.set('assets/DynamicThemeRenderer-latest.js', buffers.get(`assets/${themeFiles.find((f) => f.startsWith('DynamicThemeRenderer'))}`));
buffers.set('assets/themeSettingsStore-latest.js', buffers.get(`assets/${themeFiles.find((f) => f.startsWith('themeSettingsStore'))}`));

// New spa entry filename (bypass stuck spa-bundle.php)
const spaC02 = fs.readFileSync(path.join(root, 'public', 'spa-bundle.php'));
buffers.set('assets/spa-bundle-c02.php', spaC02);
buffers.set('spa-bundle-c02.php', spaC02);

// Point shell + htaccess at c02
let shell = fs.readFileSync(path.join(root, 'public', 'storefront-shell.php'), 'utf8');
shell = shell.split('/assets/spa-bundle.php').join('/assets/spa-bundle-c02.php');
buffers.set('storefront-shell.php', Buffer.from(shell, 'utf8'));

let ht = fs.readFileSync(path.join(root, 'public', '.htaccess'), 'utf8');
ht = ht.replace(
  'RewriteRule ^assets/index-[A-Za-z0-9_-]+\\.js$ /assets/spa-bundle.php [L,QSA]',
  'RewriteRule ^assets/index-[A-Za-z0-9_-]+\\.js$ /assets/spa-bundle-c02.php [L,QSA]',
);
buffers.set('.htaccess', Buffer.from(ht, 'utf8'));

buffers.set('assets/vite-chunk-resolve.php', fs.readFileSync(path.join(root, 'public', 'assets', 'vite-chunk-resolve.php')));
buffers.set('assets/.htaccess', fs.readFileSync(path.join(root, 'public', 'assets', '.htaccess')));
buffers.set('_chunk_diag.php', fs.readFileSync(path.join(root, 'public', '_chunk_diag.php')));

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

const client = await openClient();
try {
  const uploads = [
    ['.htaccess', '/public_html', '.htaccess'],
    ['storefront-shell.php', '/public_html', 'storefront-shell.php'],
    ['spa-bundle-c02.php', '/public_html', 'spa-bundle-c02.php'],
    ['_chunk_diag.php', '/public_html', '_chunk_diag.php'],
  ];
  for (const [key, dir, name] of uploads) {
    await client.cd(dir);
    await client.uploadFrom(Readable.from(buffers.get(key)), name);
    console.log('↑', dir + '/' + name, buffers.get(key).length);
  }
  await client.cd('/public_html/assets');
  for (const [key, buf] of buffers) {
    if (!key.startsWith('assets/')) continue;
    await client.uploadFrom(Readable.from(buf), path.basename(key));
    console.log('↑ /public_html/' + key, buf.length);
  }
} finally {
  client.close();
}

console.log('BAKE_UPLOAD_DONE', { indexName, themeFiles: themeFiles.length });
