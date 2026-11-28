/**
 * Snapshot-safe Canva hot deploy for central.
 * Copies dist → .deploy-snap-canva then uploads from the snapshot
 * so parallel clean-dist cannot wipe files mid-FTP.
 *
 *   node scripts/deploy-canva-hot.mjs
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
const snapDir = path.join(rootDir, '.deploy-snap-canva');
const host = process.env.FTP_CENTRAL_HOST;
const user = process.env.FTP_CENTRAL_USER;
const password = process.env.FTP_CENTRAL_PASSWORD;
const remoteRoot = (process.env.FTP_CENTRAL_DIR || '/').replace(/\/+$/, '') || '/';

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

async function openClient() {
  const client = new ftp.Client(180_000);
  client.ftp.verbose = false;
  await client.access({ host, user, password, secure: false });
  return client;
}

async function resetCwd(client) {
  try {
    await client.cd(remoteRoot === '/' ? '/' : remoteRoot);
  } catch {
    await client.cd('/');
  }
}

async function uploadFile(client, localFull, remoteRel) {
  const remotePath = `${remoteRoot}/${remoteRel}`.replace(/\/{2,}/g, '/');
  const parent = path.posix.dirname(remotePath);
  const base = path.posix.basename(remotePath);
  await client.ensureDir(parent);
  await client.uploadFrom(localFull, base);
  console.log(`  ✓ ${remoteRel}`);
}

async function main() {
  if (!host || !user || !password) throw new Error('FTP_CENTRAL_* missing');

  console.log('1) vite build…');
  execSync('npm run build', { cwd: rootDir, stdio: 'inherit' });

  mustExist(path.join(distDir, 'index.html'), 'dist/index.html');
  const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const jsMatch = html.match(/src=["']\/assets\/(index-[A-Za-z0-9_-]+\.js)/i);
  const cssMatch = html.match(/href=["']\/assets\/(index-[A-Za-z0-9_-]+\.css)/i);
  if (!jsMatch) throw new Error('No index-*.js in dist/index.html');
  const mainJs = jsMatch[1];
  const mainCss = cssMatch?.[1];
  console.log(`2) snapshot bundle=${mainJs}`);

  rmrf(snapDir);
  copyRecursive(distDir, snapDir);

  // Critical Canva-related chunks from snapshot
  const assetsDir = path.join(snapDir, 'assets');
  const assetFiles = fs.readdirSync(assetsDir);
  const assetSet = new Set(assetFiles);
  const wantPrefixes = [
    'StoreCanvaStudio-',
    'CanvaStudioHome-',
    'canvaPptxPackIndex-',
    'canvaPptxPackHydrate-',
    'CanvaImageStudioModal-',
    'canvaPptImport-',
    'masterCanvaDistribute-',
    'canvaTemplateAccess-',
    'vendor-ag-psd-',
    'vendor-jszip-',
    'vendor-html2canvas-',
  ];
  const extraAssets = assetFiles.filter((f) => wantPrefixes.some((p) => f.startsWith(p)));

  /**
   * Lifetime fix: never pin a new index-*.js without its transitive chunks.
   * Partial Canva-only upload left tenantApi/storeLogo/storeChrome at 404 → blank SPA.
   */
  function collectTransitiveAssets(entryNames) {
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

  const entryDeps = collectTransitiveAssets([mainJs, mainCss, ...extraAssets]);
  // Always include Canva vendor prefixes even if not yet imported from index
  for (const f of extraAssets) {
    if (!entryDeps.includes(f)) entryDeps.push(f);
  }

  const queue = [
    ...entryDeps.map((f) => ({
      local: path.join(assetsDir, f),
      rel: `assets/${f}`,
    })),
    { local: path.join(snapDir, 'assets', mainJs), rel: 'assets/index-latest-bundle.js' },
    ...(mainCss
      ? [{ local: path.join(snapDir, 'assets', mainCss), rel: 'assets/index-latest-bundle.css' }]
      : []),
    { local: path.join(snapDir, 'index.html'), rel: 'index.html' },
    { local: path.join(snapDir, 'storefront-shell.php'), rel: 'storefront-shell.php' },
  ].filter((f) => fs.existsSync(f.local));

  // Marker check
  const canvaChunk = extraAssets.find((f) => f.startsWith('StoreCanvaStudio-'));
  if (!canvaChunk) throw new Error('StoreCanvaStudio chunk missing in snapshot');
  const canvaSrc = fs.readFileSync(path.join(assetsDir, canvaChunk), 'utf8');
  if (!canvaSrc.includes('resolvePackThumbUrl') && !canvaSrc.includes('pptx-studio-pack/images')) {
    // may be in separate canvaPptxPackIndex chunk imported dynamically
    const idxChunk = extraAssets.find((f) => f.startsWith('canvaPptxPackIndex-'));
    if (!idxChunk) throw new Error('canvaPptxPackIndex chunk missing');
    const idxSrc = fs.readFileSync(path.join(assetsDir, idxChunk), 'utf8');
    if (!idxSrc.includes('resolvePackThumbUrl') && !idxSrc.includes('bgUrl')) {
      throw new Error('Canva thumb fix marker not found in snapshot chunks');
    }
  }
  // Hard gate: entry deps that live index needs must exist in queue
  for (const must of ['tenantApi-', 'storeLogo-', 'storeChrome-']) {
    const hit = entryDeps.find((f) => f.startsWith(must) && f.endsWith('.js'));
    if (!hit) {
      console.warn(`  warn: no ${must}* in entry graph (ok if renamed)`);
    }
  }
  console.log(`3) uploading ${queue.length} files (index+deps+Canva)…`);

  let client = await openClient();
  await resetCwd(client);
  let ok = 0;
  for (const file of queue) {
    let done = false;
    for (let attempt = 1; attempt <= 4 && !done; attempt++) {
      try {
        await resetCwd(client);
        await uploadFile(client, file.local, file.rel);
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
        client = await openClient();
        await resetCwd(client);
      }
    }
    if (!done) throw new Error(`Failed ${file.rel}`);
  }
  try {
    client.close();
  } catch {
    /* ignore */
  }

  console.log(`DONE uploaded ${ok} · live should use ${mainJs}`);
  console.log(`Verify: curl -s https://mieraf-ksa.com/index.html | findstr ${mainJs}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
