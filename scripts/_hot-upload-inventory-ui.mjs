/**
 * Hot-upload Inventory UI critical files (flowers + central) from dist/.
 * Skips huge vendor-ag-psd that often ECONNRESET mid-delta.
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
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const jsMatch = html.match(/src=["']\/assets\/(index-[A-Za-z0-9_-]+\.js)/i);
const cssMatch = html.match(/href=["']\/assets\/(index-[A-Za-z0-9_-]+\.css)/i);
if (!jsMatch) throw new Error('No index-*.js in dist/index.html');
const mainJs = jsMatch[1];
const mainCss = cssMatch?.[1];

const assetFiles = fs.readdirSync(assetsDir);
const pick = (prefix) => { const hits = assetFiles.filter((f) => f.startsWith(prefix) && f.endsWith('.js')); hits.sort((a,b)=> (fs.statSync(path.join(assetsDir,b)).mtimeMs||0)-(fs.statSync(path.join(assetsDir,a)).mtimeMs||0)); return hits[0]; };
const storeInventory = pick('StoreInventory-');
if (!storeInventory) throw new Error('Missing StoreInventory-*.js in dist/assets');

const relFiles = [
  'index.html',
  'storefront-shell.php',
  '.htaccess',
  `assets/${mainJs}`,
  mainCss ? `assets/${mainCss}` : null,
  `assets/${storeInventory}`,
  'assets/index-latest-bundle.js',
  'assets/index-latest-bundle.css',
  'spa-bundle.php',
  'assets/spa-bundle.php',
].filter(Boolean).filter((rel) => fs.existsSync(path.join(dist, rel)));

// Also pull dynamic import deps of StoreInventory from main index string refs
const mainSrc = fs.readFileSync(path.join(assetsDir, mainJs), 'utf8');
const invRefs = [...mainSrc.matchAll(/StoreInventory-[A-Za-z0-9_-]+\.js/g)].map((m) => m[0]);
for (const r of invRefs) {
  const rel = `assets/${r}`;
  if (!relFiles.includes(rel) && fs.existsSync(path.join(dist, rel))) relFiles.push(rel);
}

const targets = [
  {
    name: 'flowers',
    host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
    user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
    password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
    root: (process.env.FTP_FLOWERS_DIR || process.env.FTP_REMOTE_DIR || '/').replace(/\/+$/, '') || '/',
  },
  {
    name: 'central',
    host: process.env.FTP_CENTRAL_HOST,
    user: process.env.FTP_CENTRAL_USER,
    password: process.env.FTP_CENTRAL_PASSWORD,
    root: (process.env.FTP_CENTRAL_DIR || '/').replace(/\/+$/, '') || '/',
  },
].filter((t) => t.host && t.user && t.password);

async function open(t) {
  const c = new ftp.Client(180000);
  try {
    await c.access({ host: t.host, user: t.user, password: t.password, secure: true, secureOptions: { rejectUnauthorized: false } });
  } catch {
    c.close();
    const p = new ftp.Client(180000);
    await p.access({ host: t.host, user: t.user, password: t.password, secure: false });
    return p;
  }
  return c;
}

async function uploadTarget(t) {
  console.log(`\n==== ${t.name} inventory UI hot ====`);
  let client = await open(t);
  let ok = 0;
  for (const rel of relFiles) {
    const local = path.join(dist, rel);
    let done = false;
    for (let attempt = 1; attempt <= 4 && !done; attempt++) {
      try {
        const remote = `${t.root}/${rel}`.replace(/\/{2,}/g, '/');
        const parent = path.posix.dirname(remote);
        await client.ensureDir(parent === '/' ? '/' : parent);
        await client.uploadFrom(local, path.posix.basename(remote));
        console.log(`  ✓ ${rel}`);
        ok += 1;
        done = true;
      } catch (e) {
        console.warn(`  retry ${attempt} ${rel}: ${e.message}`);
        try { client.close(); } catch { /* */ }
        await new Promise((r) => setTimeout(r, 800 * attempt));
        client = await open(t);
      }
    }
    if (!done) throw new Error(`Failed ${t.name}: ${rel}`);
  }
  try { client.close(); } catch { /* */ }
  console.log(`✓ ${t.name} ${ok} files · bundle ${mainJs} · ${storeInventory}`);
}

console.log('Files:', relFiles.join(', '));
for (const t of targets) await uploadTarget(t);
console.log('\nInventory UI hot upload done.');
