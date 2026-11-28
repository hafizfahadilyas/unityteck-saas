/**
 * Flowers web root = FTP `/` (NOT nested `/public_html`).
 * Hot-fix lifetime chunk rewrite + baked index/theme chunks.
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

const spaRes = await fetch(`${base}/assets/spa-bundle.php?dl=${Date.now()}`, {
  signal: AbortSignal.timeout(60000),
});
let liveJs = await spaRes.text();
// If already rewritten, keep; else bake
if (!liveJs.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer')) {
  liveJs = rewriteViteChunkUrls(liveJs);
}
const bakedIndex = liveJs.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer')
  ? liveJs
  : rewriteViteChunkUrls(liveJs);

// Prefer downloading raw index from disk via resolve of current bundle name
const bundleName = spaRes.headers.get('x-souq-bundle') || 'index-3Ixkre8b.js';
console.log('bundle', bundleName, 'spa', spaRes.headers.get('x-souq-spa-ver'), 'baked?', bakedIndex.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer'));

const spaPhp = fs.readFileSync(path.join(root, 'public', 'spa-bundle.php'), 'utf8');
const resolvePhp = fs.readFileSync(path.join(root, 'public', 'assets', 'vite-chunk-resolve.php'));
const assetsHt = fs.readFileSync(path.join(root, 'public', 'assets', '.htaccess'));
const rootHt = fs.readFileSync(path.join(root, 'public', '.htaccess'));
let shell = fs.readFileSync(path.join(root, 'public', 'storefront-shell.php'), 'utf8');
// Keep shell on /assets/spa-bundle.php (now c02 on real web root)
shell = shell.split('/spa-bundle-c02.php').join('/assets/spa-bundle.php');
shell = shell.split('/assets/spa-bundle-c02.php').join('/assets/spa-bundle.php');

const distAssets = path.join(root, 'dist', 'assets');
const themeBufs = {};
for (const name of fs.existsSync(distAssets) ? fs.readdirSync(distAssets) : []) {
  if (!/^(DynamicThemeRenderer|themeSettingsStore)-.*\.js$/.test(name)) continue;
  themeBufs[name] = Buffer.from(rewriteViteChunkUrls(fs.readFileSync(path.join(distAssets, name), 'utf8')), 'utf8');
}
// Also bake the live requested hashes from any local copy under .deploy-snap
const snap = path.join(root, '.deploy-snap', 'assets');
for (const name of ['DynamicThemeRenderer-BXXW5LEB.js', 'themeSettingsStore-DEvlTXod.js']) {
  for (const dir of [distAssets, snap]) {
    const full = path.join(dir, name);
    if (fs.existsSync(full)) {
      themeBufs[name] = Buffer.from(rewriteViteChunkUrls(fs.readFileSync(full, 'utf8')), 'utf8');
      break;
    }
  }
}

const client = await openClient();
try {
  // CRITICAL: real web root is FTP `/`
  await client.cd('/');
  console.log('webroot', await client.pwd());

  await client.uploadFrom(Readable.from(rootHt), '.htaccess');
  console.log('↑ /.htaccess');
  await client.uploadFrom(Readable.from(Buffer.from(shell, 'utf8')), 'storefront-shell.php');
  console.log('↑ /storefront-shell.php');
  await client.uploadFrom(Readable.from(Buffer.from(spaPhp, 'utf8')), 'spa-bundle.php');
  console.log('↑ /spa-bundle.php');

  await client.cd('/assets');
  await client.uploadFrom(Readable.from(Buffer.from(spaPhp, 'utf8')), 'spa-bundle.php');
  await client.uploadFrom(Readable.from(resolvePhp), 'vite-chunk-resolve.php');
  await client.uploadFrom(Readable.from(assetsHt), '.htaccess');
  await client.uploadFrom(Readable.from(Buffer.from(bakedIndex, 'utf8')), 'index-latest-bundle.js');
  await client.uploadFrom(Readable.from(Buffer.from(bakedIndex, 'utf8')), 'index-SouqC02fix.js');
  if (bundleName.startsWith('index-')) {
    await client.uploadFrom(Readable.from(Buffer.from(bakedIndex, 'utf8')), bundleName);
  }
  console.log('↑ assets spa/resolve/index');

  for (const [name, buf] of Object.entries(themeBufs)) {
    await client.uploadFrom(Readable.from(buf), name);
    console.log('↑ assets', name, buf.length);
  }
  const dyn = Object.keys(themeBufs).find((n) => n.startsWith('DynamicThemeRenderer-'));
  const th = Object.keys(themeBufs).find((n) => n.startsWith('themeSettingsStore-'));
  if (dyn) await client.uploadFrom(Readable.from(themeBufs[dyn]), 'DynamicThemeRenderer-latest.js');
  if (th) await client.uploadFrom(Readable.from(themeBufs[th]), 'themeSettingsStore-latest.js');
} finally {
  client.close();
}

// opcache bust
const bust = await fetch(`${base}/api/opcache-bust.php?t=${Date.now()}`);
console.log('bust', bust.status, (await bust.text()).slice(0, 120));

const spa = await fetch(`${base}/assets/spa-bundle.php?t=${Date.now()}`, { signal: AbortSignal.timeout(45000) });
const h = {};
spa.headers.forEach((v, k) => {
  h[k] = v;
});
const body = await spa.text();
console.log(
  JSON.stringify({
    spa: h['x-souq-spa-ver'],
    rewrite: h['x-souq-chunk-rewrite'],
    bundle: h['x-souq-bundle'],
    len: body.length,
    hasResolveDyn: body.includes('vite-chunk-resolve.php?f=DynamicThemeRenderer'),
    hasDirectDyn: /import\(["']\.\/DynamicThemeRenderer/.test(body),
  }),
);

const dyn = await fetch(`${base}/assets/vite-chunk-resolve.php?f=DynamicThemeRenderer-BXXW5LEB.js&t=${Date.now()}`);
const dh = {};
dyn.headers.forEach((v, k) => {
  dh[k] = v;
});
const db = await dyn.text();
console.log(
  JSON.stringify({
    resolve: dh['x-souq-chunk-resolve'],
    rewrite: dh['x-souq-chunk-rewrite'],
    nestedTh: db.includes('vite-chunk-resolve.php?f=themeSettingsStore'),
    directTh: /from["']\.\/themeSettingsStore/.test(db),
  }),
);

console.log('FLOWERS_WEBROOT_FIX_DONE');
