/**
 * Ultra-fast critical upload for Store Growth Advisor nav fix.
 * Uploads only index bundle + GrowthAdvisor chunk + aliases + entry HTML.
 * Usage: node scripts/deploy-growth-critical.js --target=all|flowers|central
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(root, '.env') });

const targetArg = (process.argv.find((a) => a.startsWith('--target=')) || '--target=all')
  .split('=')[1]
  .toLowerCase();

function pickLatest(dir, re) {
  const files = fs
    .readdirSync(dir)
    .filter((n) => re.test(n))
    .map((n) => ({ n, t: fs.statSync(path.join(dir, n)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  return files[0]?.n || null;
}

const assetsDir = path.join(root, 'dist', 'assets');
if (!fs.existsSync(path.join(root, 'dist', 'index.html'))) {
  console.error('dist/index.html missing — run vite build first');
  process.exit(1);
}

const js = pickLatest(assetsDir, /^index-[A-Za-z0-9_-]+\.js$/);
const css = pickLatest(assetsDir, /^index-[A-Za-z0-9_-]+\.css$/);
const ga = pickLatest(assetsDir, /^StoreGrowthAdvisor-[A-Za-z0-9_-]+\.js$/);
if (!js || !css || !ga) {
  console.error('Missing bundles', { js, css, ga });
  process.exit(1);
}

const pairs = [
  ['dist/index.html', '/index.html'],
  ['dist/storefront-shell.php', '/storefront-shell.php'],
  [`dist/assets/${ga}`, `/assets/${ga}`],
  [`dist/assets/${css}`, `/assets/${css}`],
  [`dist/assets/${css}`, `/assets/index-latest-bundle.css`],
  [`dist/assets/${js}`, `/assets/${js}`],
  [`dist/assets/${js}`, `/assets/index-latest-bundle.js`],
];
if (fs.existsSync(path.join(root, 'dist', '.htaccess'))) {
  pairs.push(['dist/.htaccess', '/.htaccess']);
} else if (fs.existsSync(path.join(root, 'public', '.htaccess'))) {
  pairs.push(['public/.htaccess', '/.htaccess']);
}

function account(name, source) {
  if (!source.host || !source.user || !source.password) return null;
  return { name, ...source };
}

const catalog = {
  central: account('central', {
    label: 'Central',
    host: process.env.FTP_CENTRAL_HOST,
    user: process.env.FTP_CENTRAL_USER,
    password: process.env.FTP_CENTRAL_PASSWORD,
    dir: process.env.FTP_CENTRAL_DIR || '/',
  }),
  flowers: account('flowers', {
    label: 'Flowers',
    host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
    user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
    password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
    dir: process.env.FTP_FLOWERS_DIR || process.env.FTP_REMOTE_DIR || '/',
  }),
};

const selected = targetArg === 'all' ? ['flowers', 'central'] : [targetArg];

async function openClient(target) {
  const client = new ftp.Client(180000);
  try {
    await client.access({
      host: target.host,
      user: target.user,
      password: target.password,
      secure: true,
      secureOptions: { rejectUnauthorized: false },
    });
    return client;
  } catch {
    client.close();
    const plain = new ftp.Client(180000);
    await plain.access({
      host: target.host,
      user: target.user,
      password: target.password,
      secure: false,
    });
    return plain;
  }
}

async function upload(target) {
  const remoteRoot = (target.dir.startsWith('/') ? target.dir : `/${target.dir}`).replace(/\/$/, '') || '';
  console.log(`\n==== ${target.label} growth-critical → ${remoteRoot || '/'} ====`);
  console.log(`bundles: ${js} | ${css} | ${ga}`);
  // Reconnect per file — Hostinger often resets long multi-file TLS sessions.
  for (const [localRel, remoteRel] of pairs) {
    const localAbs = path.join(root, localRel);
    if (!fs.existsSync(localAbs)) {
      console.warn(`skip missing ${localRel}`);
      continue;
    }
    const remote = `${remoteRoot}${remoteRel}`.replace(/\/{2,}/g, '/');
    let attempts = 0;
    while (attempts < 3) {
      attempts += 1;
      const client = await openClient(target);
      try {
        await client.ensureDir(`${remoteRoot}/assets`.replace(/\/{2,}/g, '/'));
        await client.uploadFrom(localAbs, remote);
        console.log(`✓ ${remote}`);
        break;
      } catch (err) {
        console.warn(`retry ${attempts}/3 ${remote}: ${err?.message || err}`);
        if (attempts >= 3) throw err;
        await new Promise((r) => setTimeout(r, 1500 * attempts));
      } finally {
        client.close();
      }
    }
  }
}

for (const name of selected) {
  const t = catalog[name];
  if (!t) {
    console.warn(`skip ${name}: no FTP creds`);
    continue;
  }
  await upload(t);
}
console.log('\nGrowth-critical deploy done.');
