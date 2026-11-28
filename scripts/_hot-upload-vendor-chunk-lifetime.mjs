/**
 * Lifetime hot-fix: vendor-* 404 across hosts.
 * Uploads .htaccess + vite-chunk-resolve.php + spa-bundle + all vendor-*.js
 * (hashed + *-latest) to flowers + central so stale HTML hashes never hard-404.
 *
 * Prefers isolated .deploy-vendor-lifetime/ (not wiped by deploy-snap freeze).
 *
 * Usage: node scripts/_hot-upload-vendor-chunk-lifetime.mjs [--target=all|flowers|central]
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

function pickRoot() {
  for (const dir of [
    path.join(root, '.deploy-vendor-lifetime'),
    path.join(root, '.deploy-snap'),
    path.join(root, 'dist'),
  ]) {
    const assets = path.join(dir, 'assets');
    if (!fs.existsSync(assets)) continue;
    const hasLucide = fs.readdirSync(assets).some((f) => f.startsWith('vendor-lucide-') && f.endsWith('.js'));
    if (hasLucide) return dir;
  }
  return null;
}

const srcRoot = pickRoot();
if (!srcRoot) {
  console.error('No vendor-lucide in .deploy-vendor-lifetime / .deploy-snap / dist. Build first.');
  process.exit(1);
}
const assetsDir = path.join(srcRoot, 'assets');

const pubResolve = path.join(root, 'public', 'assets', 'vite-chunk-resolve.php');
if (fs.existsSync(pubResolve)) {
  fs.copyFileSync(pubResolve, path.join(assetsDir, 'vite-chunk-resolve.php'));
}
const pubHt = path.join(root, 'public', '.htaccess');
if (fs.existsSync(pubHt)) {
  fs.copyFileSync(pubHt, path.join(srcRoot, '.htaccess'));
}
const pubSpa = path.join(root, 'public', 'spa-bundle.php');
if (fs.existsSync(pubSpa)) {
  fs.copyFileSync(pubSpa, path.join(assetsDir, 'spa-bundle.php'));
  fs.copyFileSync(pubSpa, path.join(srcRoot, 'spa-bundle.php'));
}
const pubStale = path.join(root, 'public', 'assets', 'stale-bundle-fallback.js');
if (fs.existsSync(pubStale)) {
  fs.copyFileSync(pubStale, path.join(assetsDir, 'stale-bundle-fallback.js'));
}

const targetsFtp = {
  flowers: {
    host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
    user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
    password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
  },
  central: {
    host: process.env.FTP_CENTRAL_HOST,
    user: process.env.FTP_CENTRAL_USER,
    password: process.env.FTP_CENTRAL_PASSWORD,
  },
};

function pickVendors() {
  return fs
    .readdirSync(assetsDir)
    .filter((f) => /^vendor-.+\.js$/i.test(f))
    .sort();
}

/** Read all upload payloads into memory so concurrent snap wipe cannot ENOENT mid-FTP. */
function loadBuffers() {
  const map = new Map();
  const add = (rel, full) => {
    if (!fs.existsSync(full)) return;
    map.set(rel, fs.readFileSync(full));
  };
  add('.htaccess', path.join(srcRoot, '.htaccess'));
  add('spa-bundle.php', path.join(srcRoot, 'spa-bundle.php'));
  for (const name of ['vite-chunk-resolve.php', 'spa-bundle.php', 'stale-bundle-fallback.js']) {
    add(`assets/${name}`, path.join(assetsDir, name));
  }
  for (const f of pickVendors()) {
    add(`assets/${f}`, path.join(assetsDir, f));
  }
  return map;
}

async function openClient(cfg) {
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

async function putBuf(client, buf, remoteName) {
  await client.uploadFrom(Readable.from(buf), remoteName);
}

async function uploadTarget(name, cfg, buffers) {
  if (!cfg?.host || !cfg.user || !cfg.password) {
    console.log(`skip ${name}: missing FTP creds`);
    return;
  }
  const client = await openClient(cfg);
  try {
    console.log(`\n== ${name} pwd=${await client.pwd()} files=${buffers.size} ==`);
    if (buffers.has('.htaccess')) {
      await putBuf(client, buffers.get('.htaccess'), '.htaccess');
      console.log('  ↑ .htaccess');
    }
    await client.ensureDir('assets');
    for (const key of ['assets/vite-chunk-resolve.php', 'assets/spa-bundle.php', 'assets/stale-bundle-fallback.js']) {
      if (!buffers.has(key)) continue;
      await putBuf(client, buffers.get(key), path.basename(key));
      console.log(`  ↑ ${key}`);
    }
    // Web root = FTP `/` (nested `/public_html` is decoy — never upload only there)
    await client.cd('/');
    if (buffers.has('spa-bundle.php')) {
      await putBuf(client, buffers.get('spa-bundle.php'), 'spa-bundle.php');
      console.log('  ↑ spa-bundle.php (root)');
    }
    await client.ensureDir('assets');
    await client.cd('/assets');
    for (const [key, buf] of buffers) {
      if (!key.startsWith('assets/vendor-') && !key.startsWith('assets/vite-') && !key.startsWith('assets/spa-') && !key.startsWith('assets/stale-')) continue;
      await putBuf(client, buf, path.basename(key));
      console.log(`  ↑ ${key}`);
    }
    await client.cd('/api');
    await client.ensureDir('chunks');
    await client.cd('/api/chunks');
    for (const [key, buf] of buffers) {
      if (!key.includes('vendor-lucide')) continue;
      await putBuf(client, buf, path.basename(key));
      console.log(`  ↑ api/chunks/${path.basename(key)}`);
    }
    console.log(`OK ${name}`);
  } finally {
    client.close();
  }
}

const want = (process.argv.find((a) => a.startsWith('--target=')) || '--target=all').split('=')[1];
const list = want === 'all' ? ['flowers', 'central'] : [want];
const buffers = loadBuffers();
console.log('Source:', srcRoot);
console.log('Buffered:', [...buffers.keys()].join(', '));
for (const name of list) {
  await uploadTarget(name, targetsFtp[name], buffers);
}
console.log('VENDOR_LIFETIME_HOT_DONE');
