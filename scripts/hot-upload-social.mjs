/**
 * Short sequential FTP upload for Social Publishing UI only.
 * Reads from .deploy-hold (stable snapshot) so concurrent clean-dist cannot wipe mid-upload.
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import https from 'https';
import http from 'http';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

const hold = path.join(root, '.deploy-hold');
const assetsDir = path.join(hold, 'assets');
if (!fs.existsSync(assetsDir)) {
  console.error('Missing .deploy-hold/assets — run build + copy first');
  process.exit(1);
}

const html = fs.readFileSync(path.join(hold, 'index.html'), 'utf8');
const mainJs = (html.match(/src=["']\/assets\/(index-[A-Za-z0-9_-]+\.js)["']/i) || [])[1];
const mainCss = (html.match(/href=["']\/assets\/(index-[A-Za-z0-9_-]+\.css)["']/i) || [])[1];
const social = fs.readdirSync(assetsDir).find((f) => f.startsWith('StoreSocialPublisher-') && f.endsWith('.js'));
if (!mainJs || !mainCss || !social) {
  console.error('Could not resolve main/social bundles', { mainJs, mainCss, social });
  process.exit(1);
}

const must = new Set([
  mainJs,
  mainCss,
  social,
  'index-latest-bundle.js',
  'index-latest-bundle.css',
  'stale-bundle-fallback.js',
  'PortalHubCard-BAlk9IRK.js',
  'GlobalModal-B7c1WlHk.js',
  'rolldown-runtime-BNNRdYrd.js',
  'preload-helper-DJOHtlyM.js',
  'vendor-react-CGa5btKd.js',
  'vendor-lucide-DtndFDOz.js',
  'vendor-motion-CfhjLY6E.js',
  'vendor-clerk-BDw9bFqM.js',
]);

// Pull import deps from social + index chunks when present in hold
for (const name of [social, mainJs]) {
  const full = path.join(assetsDir, name);
  if (!fs.existsSync(full)) continue;
  const txt = fs.readFileSync(full, 'utf8');
  for (const m of txt.matchAll(/\.\/([A-Za-z0-9_.@-]+\.(?:js|css))/g)) {
    if (fs.existsSync(path.join(assetsDir, m[1]))) must.add(m[1]);
  }
}

const files = [
  ...[...must].map((f) => ({ local: path.join(assetsDir, f), remoteDir: '/assets', remoteName: f })),
];
if (fs.existsSync(path.join(hold, 'index.html'))) {
  files.push({ local: path.join(hold, 'index.html'), remoteDir: '/', remoteName: 'index.html' });
}
if (fs.existsSync(path.join(hold, '.htaccess'))) {
  files.push({ local: path.join(hold, '.htaccess'), remoteDir: '/', remoteName: '.htaccess' });
}
if (fs.existsSync(path.join(hold, 'storefront-shell.php'))) {
  files.push({
    local: path.join(hold, 'storefront-shell.php'),
    remoteDir: '/',
    remoteName: 'storefront-shell.php',
  });
}

const existing = files.filter((f) => fs.existsSync(f.local));
console.log(`Hot social upload: ${existing.length} files (social=${social}, js=${mainJs}, css=${mainCss})`);

const targets = [
  {
    name: 'flowers',
    host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
    user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
    password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
    url: process.env.FTP_FLOWERS_URL || 'https://giftshop-sa.com/',
  },
  {
    name: 'central',
    host: process.env.FTP_CENTRAL_HOST,
    user: process.env.FTP_CENTRAL_USER,
    password: process.env.FTP_CENTRAL_PASSWORD,
    url: process.env.FTP_CENTRAL_URL || 'https://mieraf-ksa.com/',
  },
].filter((t) => t.host && t.user && t.password);

async function uploadTarget(t) {
  const client = new ftp.Client(60_000);
  client.ftp.verbose = false;
  await client.access({
    host: t.host,
    user: t.user,
    password: t.password,
    secure: false,
  });
  try {
    await client.ensureDir('/assets');
    await client.cd('/');
    let sent = 0;
    for (const f of existing) {
      await client.ensureDir(f.remoteDir);
      await client.uploadFrom(f.local, f.remoteName);
      sent += 1;
      if (sent % 5 === 0 || sent === existing.length) {
        console.log(`  [${t.name}] ${sent}/${existing.length}`);
      }
    }
    console.log(`✓ ${t.name}: uploaded ${sent}`);
  } finally {
    client.close();
  }
}

function head(url) {
  return new Promise((resolve) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.request(url, { method: 'HEAD', timeout: 15000 }, (res) => {
      resolve(res.statusCode || 0);
      res.resume();
    });
    req.on('error', () => resolve(0));
    req.on('timeout', () => {
      req.destroy();
      resolve(0);
    });
    req.end();
  });
}

for (const t of targets) {
  await uploadTarget(t);
  const base = t.url.replace(/\/$/, '');
  const socialCode = await head(`${base}/assets/${social}`);
  const jsCode = await head(`${base}/assets/${mainJs}`);
  console.log(`  live ${t.name}: social=${socialCode} index=${jsCode}`);
}

console.log('Hot social upload finished.');
