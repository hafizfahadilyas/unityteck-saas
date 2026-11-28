/**
 * Hot-upload Blog + Theme Customizer chunks through lazy-chunk.php (hCDN bypass).
 * Usage: node scripts/_hot-upload-blog-chunk-proxy.mjs --target=all|flowers|central
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

const dist = path.join(root, 'dist');
const assetsDir = path.join(dist, 'assets');
const stage = path.join(root, '.deploy-chunk-proxy');

const prefixes = [
  'StoreBlogManagement-',
  'StoreArticleCommerceTools-',
  'WordPressThemeCustomizer-',
  'RichTextEditor-',
  'vendor-lucide-',
];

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

function hashed(prefix) {
  const files = fs
    .readdirSync(assetsDir)
    .filter((f) => f.startsWith(prefix) && f.endsWith('.js') && !f.includes('latest'));
  if (!files.length) throw new Error(`Missing ${prefix}*.js`);
  return files.sort(
    (a, b) => fs.statSync(path.join(assetsDir, b)).mtimeMs - fs.statSync(path.join(assetsDir, a)).mtimeMs,
  )[0];
}

function isProxiedChunk(name) {
  return prefixes.some((p) => name.startsWith(p));
}

function proxyify(code) {
  let out = code;
  // Absolutize relative JS imports so modules served from /api/* still resolve.
  // index.php is consistently opcache-busted on both hosts; router may stay sticky.
  const apiChunk = (file) => `/api/index.php?souq_chunk=${file}`;
  out = out.replace(/from(["'])\.\/([^"']+\.js)\1/g, (_full, q, file) => {
    const abs = isProxiedChunk(file) ? apiChunk(file) : `/assets/${file}`;
    return `from${q}${abs}${q}`;
  });
  out = out.replace(/import\((["'])\.\/([^"']+\.js)\1\)/g, (_full, q, file) => {
    const abs = isProxiedChunk(file) ? apiChunk(file) : `/assets/${file}`;
    return `import(${q}${abs}${q})`;
  });
  // Bare hashed chunk filenames in vite mapDeps / preload strings
  for (const prefix of prefixes) {
    const re = new RegExp(`(^|[^\\w\\/?=])(${prefix.replace(/-/g, '\\-')}[A-Za-z0-9_-]+\\.js)`, 'g');
    out = out.replace(re, (m, lead, file) => {
      if (lead.endsWith('=') || lead.endsWith('/')) return m;
      return `${lead}${apiChunk(file)}`;
    });
  }
  out = out.split('/api/spa-chunk?souq_chunk=/api/spa-chunk?souq_chunk=').join('/api/spa-chunk?souq_chunk=');
  out = out.split('/api/spa_chunk.php?f=').join('/api/spa-chunk?souq_chunk=');
  out = out.split('/api/spa_chunk_c01.php?f=').join('/api/spa-chunk?souq_chunk=');
  out = out.split('spa-bundle.php?chunk=').join('/api/spa-chunk?souq_chunk=');
  out = out.split('lazy-chunk.php?f=').join('/api/spa-chunk?souq_chunk=');
  return out;
}

const indexJs = hashed('index-');
const blog = hashed('StoreBlogManagement-');
const commerce = hashed('StoreArticleCommerceTools-');
const customizer = hashed('WordPressThemeCustomizer-');
const rte = hashed('RichTextEditor-');
const lucide = hashed('vendor-lucide-');

fs.copyFileSync(path.join(assetsDir, indexJs), path.join(assetsDir, 'index-latest-bundle.js'));

fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });

const filesToPatch = [indexJs, blog, commerce, customizer, rte, 'index-latest-bundle.js'];
for (const name of filesToPatch) {
  const raw = fs.readFileSync(path.join(assetsDir, name), 'utf8');
  const patched = proxyify(raw);
  fs.writeFileSync(path.join(stage, name), patched);
  console.log('patched', name, 'bytes', patched.length);
}

const uploadRaw = [blog, commerce, customizer, rte, lucide];
const spaAssets = path.join(root, 'public', 'assets', 'spa-bundle.php');
const spaRoot = path.join(root, 'public', 'spa-bundle.php');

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

async function uploadTarget(name, cfg) {
  if (!cfg?.host || !cfg.user || !cfg.password) {
    console.log(`skip ${name}: missing FTP creds`);
    return;
  }
  const client = await openClient(cfg);
  try {
    console.log(`\n== ${name} pwd=${await client.pwd()} ==`);
    await client.uploadFrom(path.join(dist, 'index.html'), 'index.html');
    if (fs.existsSync(spaRoot)) {
      await client.uploadFrom(spaRoot, 'spa-bundle.php');
      console.log('  ↑ spa-bundle.php (root)');
    }
    await client.ensureDir('assets');
    if (fs.existsSync(spaAssets)) {
      await client.uploadFrom(spaAssets, 'spa-bundle.php');
      console.log('  ↑ assets/spa-bundle.php');
    }
    // Raw vendor-lucide (and any unpatched) must exist for ?chunk= / assets reads.
    for (const f of uploadRaw) {
      await client.uploadFrom(path.join(assetsDir, f), f);
      console.log(`  raw ${f}`);
    }
    // Patched index + lazy modules.
    for (const f of filesToPatch) {
      await client.uploadFrom(path.join(stage, f), f);
      console.log(`  patched ${f}`);
    }
    // open_basedir-safe mirror under /api/chunks for spa_chunk.php
    await client.cd('/public_html/api');
    await client.ensureDir('chunks');
    for (const f of [...uploadRaw, ...filesToPatch.filter((x) => x !== indexJs && x !== 'index-latest-bundle.js')]) {
      const local = fs.existsSync(path.join(stage, f)) ? path.join(stage, f) : path.join(assetsDir, f);
      await client.uploadFrom(local, f);
      console.log(`  api/chunks ${f}`);
    }
    console.log(`OK ${name}`);
  } finally {
    client.close();
  }
}

const want = (process.argv.find((a) => a.startsWith('--target=')) || '--target=all').split('=')[1];
const list = want === 'all' ? ['flowers', 'central'] : [want];
console.log('Bundles:', { indexJs, blog, commerce, customizer, rte, lucide });
for (const name of list) {
  await uploadTarget(name, targetsFtp[name]);
}
console.log('PROXY_HOT_DONE');
