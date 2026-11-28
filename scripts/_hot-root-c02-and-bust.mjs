/**
 * Hostinger hCDN poisons /assets/* new paths (even when FTP file exists).
 * Serve spa rewrite from ROOT /spa-bundle-c02.php (already edge-warm pattern for root PHP).
 * Also drop a fresh opcache reset + bake-check marker.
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

// Fresh root PHP: opcache reset + confirm disk
const bustPhp = `<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-LiteSpeed-Cache-Control: no-cache');
\$out = ['t' => time(), 'opcache' => function_exists('opcache_reset')];
if (function_exists('opcache_reset')) { \$out['reset'] = opcache_reset(); }
foreach ([
  __DIR__ . '/spa-bundle.php',
  __DIR__ . '/spa-bundle-c02.php',
  __DIR__ . '/assets/spa-bundle.php',
  __DIR__ . '/assets/spa-bundle-c02.php',
  __DIR__ . '/assets/vite-chunk-resolve.php',
  __DIR__ . '/assets/index-SouqC02fix.js',
  __DIR__ . '/assets/index-3Ixkre8b.js',
  __DIR__ . '/assets/DynamicThemeRenderer-BXXW5LEB.js',
] as \$f) {
  \$out['files'][basename(dirname(\$f)) . '/' . basename(\$f)] = is_file(\$f)
    ? ['size' => filesize(\$f), 'mtime' => gmdate('c', filemtime(\$f) ?: 0), 'c02' => str_contains((string)@file_get_contents(\$f, false, null, 0, 500), 'c02-chunk-resolve-rewrite')]
    : null;
}
echo json_encode(\$out, JSON_UNESCAPED_SLASHES);
`;

// Pull live JS once more and bake into files spa-bundle-c02 will prefer
const spaRes = await fetch(`${base}/assets/spa-bundle.php?dl=${Date.now()}`, {
  signal: AbortSignal.timeout(60000),
});
const liveJs = await spaRes.text();
const baked = rewriteViteChunkUrls(liveJs);
console.log('baked len', baked.length, 'resolve dyn', (baked.match(/vite-chunk-resolve\.php\?f=DynamicThemeRenderer/g) || []).length);

const spaSrc = fs.readFileSync(path.join(root, 'public', 'spa-bundle.php'), 'utf8');
// Prefer baked index-SouqC02fix.js first
const spaPatched = spaSrc.replace(
  "$candidates = [\n    $assetsDir . '/index-latest-bundle.js',\n];",
  "$candidates = [\n    $assetsDir . '/index-SouqC02fix.js',\n    $assetsDir . '/index-latest-bundle.js',\n];",
);

let shell = fs.readFileSync(path.join(root, 'public', 'storefront-shell.php'), 'utf8');
// Force ROOT spa-bundle-c02 (assets path is hCDN-poisoned for new names)
shell = shell.split('/assets/spa-bundle-c02.php').join('/spa-bundle-c02.php');
shell = shell.split('/assets/spa-bundle.php').join('/spa-bundle-c02.php');

let ht = fs.readFileSync(path.join(root, 'public', '.htaccess'), 'utf8');
ht = ht.replace(
  /RewriteRule \^assets\/index-\[A-Za-z0-9_-\]\+\\.js\$ \/assets\/spa-bundle(?:-c02)?\.php \[L,QSA\]/,
  'RewriteRule ^assets/index-[A-Za-z0-9_-]+\\.js$ /spa-bundle-c02.php [L,QSA]',
);
if (!ht.includes('RewriteRule ^spa-bundle-c02')) {
  ht = ht.replace(
    'RewriteRule ^_opcache_bust\\.php$ - [L]',
    'RewriteRule ^_opcache_bust\\.php$ - [L]\n  RewriteRule ^_souq_bust_c02\\.php$ - [L]\n  RewriteRule ^spa-bundle-c02\\.php$ - [L]',
  );
}

const assetsDir = path.join(root, 'dist', 'assets');
function bakeFile(name) {
  const full = path.join(assetsDir, name);
  if (!fs.existsSync(full)) return null;
  return Buffer.from(rewriteViteChunkUrls(fs.readFileSync(full, 'utf8')), 'utf8');
}

const client = await openClient();
try {
  await client.cd('/public_html');
  const rootUploads = {
    'spa-bundle-c02.php': Buffer.from(spaPatched, 'utf8'),
    '_souq_bust_c02.php': Buffer.from(bustPhp, 'utf8'),
    'storefront-shell.php': Buffer.from(shell, 'utf8'),
    '.htaccess': Buffer.from(ht, 'utf8'),
  };
  for (const [name, buf] of Object.entries(rootUploads)) {
    await client.uploadFrom(Readable.from(buf), name);
    console.log('↑ root', name, buf.length);
  }

  await client.cd('/public_html/assets');
  const assetUploads = {
    'index-SouqC02fix.js': Buffer.from(baked, 'utf8'),
    'index-latest-bundle.js': Buffer.from(baked, 'utf8'),
    'index-3Ixkre8b.js': Buffer.from(baked, 'utf8'),
    'vite-chunk-resolve.php': fs.readFileSync(path.join(root, 'public', 'assets', 'vite-chunk-resolve.php')),
    'spa-bundle-c02.php': Buffer.from(spaPatched, 'utf8'),
  };
  for (const name of [
    'DynamicThemeRenderer-BXXW5LEB.js',
    'DynamicThemeRenderer-DBvu1_kq.js',
    'themeSettingsStore-DEvlTXod.js',
    'themeSettingsStore-DIXSxIOL.js',
  ]) {
    const buf = bakeFile(name);
    if (buf) assetUploads[name] = buf;
  }
  if (assetUploads['DynamicThemeRenderer-DBvu1_kq.js']) {
    assetUploads['DynamicThemeRenderer-latest.js'] = assetUploads['DynamicThemeRenderer-DBvu1_kq.js'];
  }
  if (assetUploads['themeSettingsStore-DIXSxIOL.js']) {
    assetUploads['themeSettingsStore-latest.js'] = assetUploads['themeSettingsStore-DIXSxIOL.js'];
  }
  for (const [name, buf] of Object.entries(assetUploads)) {
    await client.uploadFrom(Readable.from(buf), name);
    console.log('↑ assets', name, buf.length);
  }
} finally {
  client.close();
}

// Persist local shell/htaccess to root spa-bundle-c02
fs.writeFileSync(path.join(root, 'public', 'storefront-shell.php'), shell);
fs.writeFileSync(path.join(root, 'public', '.htaccess'), ht);
fs.writeFileSync(path.join(root, 'public', 'spa-bundle-c02.php'), spaPatched);
fs.writeFileSync(path.join(root, 'public', 'assets', 'spa-bundle-c02.php'), spaPatched);

console.log('UPLOAD_DONE');
