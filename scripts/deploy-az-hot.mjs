/**
 * Snapshot-safe BAQI A1–A4 hot deploy (flowers + central).
 * Copies dist → .deploy-snap-az then uploads from the snapshot so parallel
 * clean-dist / other deploys cannot wipe files mid-FTP (lifetime 404 fix).
 *
 *   node scripts/deploy-az-hot.mjs
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(rootDir, '.env') });

const distDir = path.join(rootDir, 'dist');
const snapDir = path.join(rootDir, '.deploy-snap-az');

const targets = [
  {
    name: 'flowers',
    host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
    user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
    password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
    remoteRoot: (process.env.FTP_FLOWERS_DIR || process.env.FTP_REMOTE_DIR || '/').replace(/\/+$/, '') || '/',
    url: process.env.FTP_FLOWERS_URL || process.env.FTP_TARGET_URL || 'https://giftshop-sa.com/',
  },
  {
    name: 'central',
    host: process.env.FTP_CENTRAL_HOST,
    user: process.env.FTP_CENTRAL_USER,
    password: process.env.FTP_CENTRAL_PASSWORD,
    remoteRoot: (process.env.FTP_CENTRAL_DIR || '/').replace(/\/+$/, '') || '/',
    url: process.env.FTP_CENTRAL_URL || 'https://mieraf-ksa.com/',
  },
].filter((t) => t.host && t.user && t.password);

function rmrf(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

function copyRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

function mustExist(p, label) {
  if (!fs.existsSync(p)) throw new Error(`Missing ${label}: ${p}`);
}

async function openClient(target) {
  const client = new ftp.Client(180_000);
  client.ftp.verbose = false;
  await client.access({ host: target.host, user: target.user, password: target.password, secure: false });
  return client;
}

async function resetCwd(client, remoteRoot) {
  try {
    await client.cd(remoteRoot === '/' ? '/' : remoteRoot);
  } catch {
    await client.cd('/');
  }
}

async function uploadFile(client, remoteRoot, localFull, remoteRel) {
  const remotePath = `${remoteRoot}/${remoteRel}`.replace(/\/{2,}/g, '/');
  const parent = path.posix.dirname(remotePath);
  const base = path.posix.basename(remotePath);
  await client.ensureDir(parent);
  await client.uploadFrom(localFull, base);
  console.log(`  ✓ ${remoteRel}`);
}

function collectTransitiveAssets(assetsDir, assetSet, entryNames) {
  const needed = new Set();
  const q = [...entryNames].filter(Boolean);
  const importRe = /["']\.\/([A-Za-z0-9_.@-]+\.(?:js|mjs|css))["']/g;
  while (q.length) {
    const name = q.pop();
    if (!name || needed.has(name) || !assetSet.has(name)) continue;
    needed.add(name);
    if (!/\.(?:js|mjs|css)$/i.test(name)) continue;
    let src = '';
    try {
      src = fs.readFileSync(path.join(assetsDir, name), 'utf8');
    } catch {
      continue;
    }
    importRe.lastIndex = 0;
    let m;
    while ((m = importRe.exec(src))) {
      const dep = m[1];
      if (assetSet.has(dep) && !needed.has(dep)) q.push(dep);
    }
  }
  return [...needed];
}

async function uploadTarget(target, queue, mainJs) {
  console.log(`\n==== ${target.name} (${target.url}) ====`);
  let client = await openClient(target);
  await resetCwd(client, target.remoteRoot);
  let ok = 0;
  for (const file of queue) {
    let done = false;
    for (let attempt = 1; attempt <= 4 && !done; attempt++) {
      try {
        await resetCwd(client, target.remoteRoot);
        await uploadFile(client, target.remoteRoot, file.local, file.rel);
        ok += 1;
        done = true;
      } catch (err) {
        console.warn(`  retry ${attempt} ${file.rel}: ${err.message}`);
        try {
          client.close();
        } catch {
          /* ignore */
        }
        await new Promise((r) => setTimeout(r, 1000 * attempt));
        client = await openClient(target);
        await resetCwd(client, target.remoteRoot);
      }
    }
    if (!done) throw new Error(`Failed ${target.name}: ${file.rel}`);
  }
  try {
    client.close();
  } catch {
    /* ignore */
  }
  console.log(`✓ ${target.name} uploaded ${ok} → ${mainJs}`);
}

async function main() {
  if (!targets.length) throw new Error('No FTP targets. Check .env FTP_* credentials.');

  const useExistingSnap = process.env.USE_SNAP === '1' && fs.existsSync(path.join(snapDir, 'index.html'));

  if (useExistingSnap) {
    console.log('1) USE_SNAP=1 — reuse frozen .deploy-snap-az (no rebuild/recopy)');
  } else if (process.env.SKIP_BUILD === '1') {
    console.log('1) skip build (SKIP_BUILD=1) — using existing dist/');
  } else {
    console.log('1) vite build…');
    execSync('npm run build', { cwd: rootDir, stdio: 'inherit' });
  }

  const sourceDir = useExistingSnap ? snapDir : distDir;
  mustExist(path.join(sourceDir, 'index.html'), `${useExistingSnap ? 'snap' : 'dist'}/index.html`);
  const html = fs.readFileSync(path.join(sourceDir, 'index.html'), 'utf8');
  const jsMatch = html.match(/src=["']\/assets\/(index-[A-Za-z0-9_-]+\.js)/i);
  const cssMatch = html.match(/href=["']\/assets\/(index-[A-Za-z0-9_-]+\.css)/i);
  if (!jsMatch) throw new Error('No index-*.js in index.html');
  const mainJs = jsMatch[1];
  const mainCss = cssMatch?.[1];

  if (!useExistingSnap) {
    console.log(`2) snapshot bundle=${mainJs}`);
    rmrf(snapDir);
    copyRecursive(distDir, snapDir);
  } else {
    console.log(`2) frozen snap bundle=${mainJs}`);
  }

  const assetsDir = path.join(snapDir, 'assets');
  const assetFiles = fs.readdirSync(assetsDir);
  const assetSet = new Set(assetFiles);

  // Critical admin chunks must exist in snapshot (BAQI A1–A3)
  for (const prefix of ['StoreProducts-', 'StoreOrders-', 'StoreDashboard-']) {
    const hit = assetFiles.find((f) => f.startsWith(prefix) && f.endsWith('.js'));
    if (!hit) throw new Error(`Missing critical chunk ${prefix}* in snapshot`);
    console.log(`  gate ${prefix} → ${hit}`);
  }
  // LIFETIME: vendor-lucide must ship with every hot deploy (all stores)
  const lucideHit = assetFiles.find((f) => f.startsWith('vendor-lucide-') && f.endsWith('.js'));
  if (!lucideHit) throw new Error('Missing critical chunk vendor-lucide-* in snapshot');
  console.log(`  gate vendor-lucide- → ${lucideHit}`);

  const entryDeps = collectTransitiveAssets(assetsDir, assetSet, [mainJs, mainCss]);
  // Force-include critical BAQI chunks even if graph walk misses dynamic import forms
  for (const prefix of [
    'StoreProducts-',
    'StoreOrders-',
    'StoreDashboard-',
    'OrderFilters-',
    'vendor-lucide-',
    'SaudiaTransportThemeView-',
  ]) {
    for (const f of assetFiles) {
      if (f.startsWith(prefix) && f.endsWith('.js') && !entryDeps.includes(f)) entryDeps.push(f);
    }
  }
  const mainSrcEarly = fs.readFileSync(path.join(assetsDir, mainJs), 'utf8');
  // Only chunks referenced by live index (ignore stale sibling hashes in snap)
  const indexReferenced = new Set(
    [...mainSrcEarly.matchAll(/(StoreProducts|StoreOrders|StoreDashboard)-[A-Za-z0-9_-]+\.js/g)].map((m) => m[0]),
  );
  const priorityNames = [mainJs, mainCss, lucideHit, ...indexReferenced].filter(Boolean);

  const criticalOnly = process.env.CRITICAL_ONLY === '1';
  const restDeps = criticalOnly ? [] : entryDeps.filter((f) => !priorityNames.includes(f));
  const queue = [
    ...priorityNames.map((f) => ({
      local: path.join(assetsDir, f),
      rel: `assets/${f}`,
    })),
    ...restDeps.map((f) => ({
      local: path.join(assetsDir, f),
      rel: `assets/${f}`,
    })),
    { local: path.join(snapDir, 'assets', mainJs), rel: 'assets/index-latest-bundle.js' },
    ...(mainCss
      ? [{ local: path.join(snapDir, 'assets', mainCss), rel: 'assets/index-latest-bundle.css' }]
      : []),
    { local: path.join(snapDir, 'index.html'), rel: 'index.html' },
  ];
  // LIFETIME chunk resolver + htaccess (all stores)
  for (const extra of [
    { local: path.join(assetsDir, 'vite-chunk-resolve.php'), rel: 'assets/vite-chunk-resolve.php' },
    { local: path.join(assetsDir, 'spa-bundle.php'), rel: 'assets/spa-bundle.php' },
    { local: path.join(assetsDir, 'stale-bundle-fallback.js'), rel: 'assets/stale-bundle-fallback.js' },
    { local: path.join(snapDir, '.htaccess'), rel: '.htaccess' },
  ]) {
    queue.push(extra);
  }
  if (!criticalOnly && fs.existsSync(path.join(snapDir, 'storefront-shell.php'))) {
    queue.push({ local: path.join(snapDir, 'storefront-shell.php'), rel: 'storefront-shell.php' });
  }
  // Dedupe by rel (priority may overlap entryDeps)
  const seen = new Set();
  const finalQueue = queue.filter((f) => {
    if (!fs.existsSync(f.local) || seen.has(f.rel)) return false;
    seen.add(f.rel);
    return true;
  });
  console.log(
    `3) queue=${finalQueue.length} files (${criticalOnly ? 'CRITICAL_ONLY' : 'priority+transitive'})`,
  );

  // Marker gate on snapshot (before FTP)
  const prod = assetFiles.find((f) => f.startsWith('StoreProducts-') && f.endsWith('.js'));
  const ord = assetFiles.find((f) => f.startsWith('StoreOrders-') && f.endsWith('.js'));
  const dash = assetFiles.find((f) => f.startsWith('StoreDashboard-') && f.endsWith('.js'));
  const prodSrc = fs.readFileSync(path.join(assetsDir, prod), 'utf8');
  const ordSrc = fs.readFileSync(path.join(assetsDir, ord), 'utf8');
  const dashSrc = fs.readFileSync(path.join(assetsDir, dash), 'utf8');
  const mainSrc = fs.readFileSync(path.join(assetsDir, mainJs), 'utf8');
  const cssSrc = mainCss ? fs.readFileSync(path.join(assetsDir, mainCss), 'utf8') : '';
  const gates = [
    ['A1 Import Products', prodSrc.includes('Import Products')],
    ['A1 Selection Operations', prodSrc.includes('Selection Operations')],
    ['A2 Payment Failed', ordSrc.includes('Payment Failed')],
    ['A2 Telegram', mainSrc.includes('Telegram') || ordSrc.includes('Telegram')],
    ['A3 home-dashboard', dashSrc.includes('home-dashboard')],
    ['A3 CSS min-height:280', cssSrc.includes('min-height:280px')],
    ['A4 object-contain', mainSrc.includes('object-contain')],
  ];
  for (const [label, ok] of gates) {
    if (!ok) throw new Error(`Marker gate failed: ${label}`);
    console.log(`  ✓ marker ${label}`);
  }

  for (const target of targets) {
    await uploadTarget(target, finalQueue, mainJs);
  }

  console.log(`\nFast AZ hot deploy finished → ${mainJs}`);
  console.log('Verify chunks 200 on both hosts before claiming Ho gaya.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
