import { spawnSync } from 'node:child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { fileURLToPath } from 'url';
import * as ftp from 'basic-ftp';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

console.log('1) vite build…');
const build = spawnSync('npm', ['run', 'build'], {
  cwd: root,
  stdio: 'inherit',
  shell: true,
  env: process.env,
});
if (build.status !== 0) process.exit(build.status || 1);

const dist = path.join(root, 'dist');
const assets = path.join(dist, 'assets');
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html missing after build');
  process.exit(1);
}

function hashed(prefix, ext) {
  const files = fs
    .readdirSync(assets)
    .filter((f) => f.startsWith(prefix) && f.endsWith(ext) && !f.includes('latest'));
  if (!files.length) throw new Error(`Missing ${prefix}*${ext}`);
  return files[0];
}

const indexJs = hashed('index-', '.js');
const indexCss = hashed('index-', '.css');
const pack = [
  'index.html',
  path.join('assets', indexJs),
  path.join('assets', indexCss),
  path.join('assets', 'index-latest-bundle.js'),
  path.join('assets', 'index-latest-bundle.css'),
  path.join('assets', hashed('StoreArticleCommerceTools-', '.js')),
  path.join('assets', hashed('StoreBlogManagement-', '.js')),
  path.join('assets', hashed('RichTextEditor-', '.js')),
  path.join('assets', hashed('StoreTabComingSoon-', '.js')),
];

fs.copyFileSync(path.join(assets, indexJs), path.join(assets, 'index-latest-bundle.js'));
fs.copyFileSync(path.join(assets, indexCss), path.join(assets, 'index-latest-bundle.css'));

const snap = fs.mkdtempSync(path.join(os.tmpdir(), 'souq-blog-ui-'));
console.log('2) snapshot →', snap);
for (const rel of pack) {
  const src = path.join(dist, rel);
  const dest = path.join(snap, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

const targets = {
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

async function upload(name, cfg) {
  if (!cfg?.host) {
    console.log('skip', name);
    return;
  }
  const client = await openClient(cfg);
  try {
    console.log(`3) upload ${name}…`);
    await client.uploadFrom(path.join(snap, 'index.html'), 'index.html');
    await client.ensureDir('assets');
    for (const rel of pack) {
      if (rel === 'index.html') continue;
      const base = path.basename(rel);
      console.log('  ↑', base);
      await client.uploadFrom(path.join(snap, rel), base);
    }
    console.log('OK', name);
  } finally {
    client.close();
  }
}

await upload('flowers', targets.flowers);
await upload('central', targets.central);
console.log('DONE', { indexJs, indexCss });
