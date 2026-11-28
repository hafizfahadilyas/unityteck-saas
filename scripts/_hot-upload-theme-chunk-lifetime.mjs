/**
 * Lifetime hot-fix: DynamicThemeRenderer / themeSettingsStore hCDN 404.
 * Uploads spa-bundle rewrite + vite-chunk-resolve + htaccess + exact/latest chunks.
 *
 * Usage: node scripts/_hot-upload-theme-chunk-lifetime.mjs [--target=flowers|central|all]
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

const want = (process.argv.find((a) => a.startsWith('--target=')) || '--target=flowers').split('=')[1];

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

function pickAssetsDir() {
  for (const dir of [path.join(root, 'dist', 'assets'), path.join(root, '.deploy-snap', 'assets')]) {
    if (!fs.existsSync(dir)) continue;
    if (fs.readdirSync(dir).some((f) => f.startsWith('DynamicThemeRenderer-') && f.endsWith('.js'))) {
      return dir;
    }
  }
  return null;
}

function latest(prefix, assetsDir) {
  const files = fs
    .readdirSync(assetsDir)
    .filter((f) => f.startsWith(prefix) && f.endsWith('.js') && !f.includes('latest'));
  if (!files.length) return null;
  return files.sort(
    (a, b) => fs.statSync(path.join(assetsDir, b)).mtimeMs - fs.statSync(path.join(assetsDir, a)).mtimeMs,
  )[0];
}

const assetsDir = pickAssetsDir();
if (!assetsDir) {
  console.error('No DynamicThemeRenderer in dist/.deploy-snap. Build first.');
  process.exit(1);
}

const dynExact = 'DynamicThemeRenderer-BXXW5LEB.js';
const thExact = 'themeSettingsStore-DEvlTXod.js';
const dynLatest = latest('DynamicThemeRenderer-', assetsDir);
const thLatest = latest('themeSettingsStore-', assetsDir);

const buffers = new Map();
const add = (rel, full) => {
  if (!fs.existsSync(full)) {
    console.warn('skip missing', rel, full);
    return;
  }
  buffers.set(rel, fs.readFileSync(full));
};

add('.htaccess', path.join(root, 'public', '.htaccess'));
add('spa-bundle.php', path.join(root, 'public', 'spa-bundle.php'));
add('assets/.htaccess', path.join(root, 'public', 'assets', '.htaccess'));
add('assets/spa-bundle.php', path.join(root, 'public', 'assets', 'spa-bundle.php'));
add('assets/vite-chunk-resolve.php', path.join(root, 'public', 'assets', 'vite-chunk-resolve.php'));
add('api/router.php', path.join(root, 'public', 'api', 'router.php'));
add('api/index.php', path.join(root, 'public', 'api', 'index.php'));

for (const name of [dynExact, thExact, dynLatest, thLatest].filter(Boolean)) {
  add(`assets/${name}`, path.join(assetsDir, name));
}
if (dynLatest) {
  buffers.set(
    'assets/DynamicThemeRenderer-latest.js',
    fs.readFileSync(path.join(assetsDir, dynLatest)),
  );
}
if (thLatest) {
  buffers.set(
    'assets/themeSettingsStore-latest.js',
    fs.readFileSync(path.join(assetsDir, thLatest)),
  );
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

async function uploadTarget(name, cfg) {
  if (!cfg?.host || !cfg.user || !cfg.password) {
    console.log(`skip ${name}: missing FTP creds`);
    return;
  }
  const client = await openClient(cfg);
  try {
    console.log(`\n== ${name} pwd=${await client.pwd()} files=${buffers.size} ==`);
    // Flowers/central web root = FTP `/` (nested `/public_html` is a decoy — do not upload there)
    await client.cd('/');

    if (buffers.has('.htaccess')) {
      await putBuf(client, buffers.get('.htaccess'), '.htaccess');
      console.log('  ↑ .htaccess');
    }
    if (buffers.has('spa-bundle.php')) {
      await putBuf(client, buffers.get('spa-bundle.php'), 'spa-bundle.php');
      console.log('  ↑ spa-bundle.php');
    }

    await client.ensureDir('assets');
    await client.cd('/assets');
    for (const [key, buf] of buffers) {
      if (!key.startsWith('assets/')) continue;
      await putBuf(client, buf, path.basename(key));
      console.log(`  ↑ ${key} (${buf.length})`);
    }

    await client.cd('/api');
    if (buffers.has('api/router.php')) {
      await putBuf(client, buffers.get('api/router.php'), 'router.php');
      console.log('  ↑ api/router.php');
    }
    if (buffers.has('api/index.php')) {
      await putBuf(client, buffers.get('api/index.php'), 'index.php');
      console.log('  ↑ api/index.php');
    }

    console.log(`OK ${name}`);
  } finally {
    client.close();
  }
}

console.log('Source assets:', assetsDir);
console.log('Buffered:', [...buffers.keys()].join(', '));
const list = want === 'all' ? ['flowers', 'central'] : [want];
for (const name of list) {
  await uploadTarget(name, targetsFtp[name]);
}
console.log('THEME_CHUNK_LIFETIME_HOT_DONE', { dynLatest, thLatest });
