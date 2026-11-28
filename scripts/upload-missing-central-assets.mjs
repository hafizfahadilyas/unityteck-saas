/**
 * Probe live /assets for every local dist asset referenced by index + HTML,
 * upload only HTTP 404 / failed ones. Resilient retries.
 *
 *   node scripts/upload-missing-central-assets.mjs
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(rootDir, '.env') });

const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(distDir, 'assets');
const host = process.env.FTP_CENTRAL_HOST;
const user = process.env.FTP_CENTRAL_USER;
const password = process.env.FTP_CENTRAL_PASSWORD;
const remoteRoot = (process.env.FTP_CENTRAL_DIR || '/').replace(/\/+$/, '') || '/';
const LIVE = 'https://mieraf-ksa.com';

async function liveStatus(rel) {
  try {
    const res = await fetch(`${LIVE}/${rel.replace(/^\//, '')}`, {
      method: 'HEAD',
      cache: 'no-store',
    });
    return res.status;
  } catch {
    return 0;
  }
}

function collectTransitive(entryNames, assetSet) {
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

async function main() {
  if (!host || !user || !password) throw new Error('FTP_CENTRAL_* missing');
  if (!fs.existsSync(path.join(distDir, 'index.html'))) throw new Error('dist/index.html missing');

  const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const jsMatch = html.match(/src=["']\/assets\/(index-[A-Za-z0-9_-]+\.js)/i);
  const cssMatch = html.match(/href=["']\/assets\/(index-[A-Za-z0-9_-]+\.css)/i);
  if (!jsMatch) throw new Error('No index js in dist/index.html');
  const mainJs = jsMatch[1];
  const mainCss = cssMatch?.[1];

  const assetFiles = fs.readdirSync(assetsDir);
  const assetSet = new Set(assetFiles);
  const canvaExtra = assetFiles.filter((f) =>
    /^(StoreCanvaStudio-|canvaPptxPack|CanvaImageStudioModal-|canvaPptImport-|masterCanvaDistribute-|canvaTemplateAccess-|vendor-ag-psd-|vendor-jszip-|vendor-html2canvas-)/.test(
      f,
    ),
  );

  const deps = collectTransitive([mainJs, mainCss, ...canvaExtra], assetSet);
  console.log(`Checking ${deps.length} deps for ${mainJs}…`);

  const missing = [];
  for (const f of deps) {
    const st = await liveStatus(`assets/${f}`);
    if (st !== 200) {
      console.log(`  MISS ${st} assets/${f}`);
      missing.push(f);
    }
  }

  // Always ensure entrypoints
  const pin = await liveStatus('index.html');
  console.log(`index.html live=${pin} · missing assets=${missing.length}`);

  if (missing.length === 0) {
    // still re-pin index.html to match dist
    const client = new ftp.Client(180_000);
    await client.access({ host, user, password, secure: false });
    await client.cd(remoteRoot === '/' ? '/' : remoteRoot);
    await client.uploadFrom(path.join(distDir, 'index.html'), 'index.html');
    if (fs.existsSync(path.join(distDir, 'storefront-shell.php'))) {
      await client.uploadFrom(path.join(distDir, 'storefront-shell.php'), 'storefront-shell.php');
    }
    client.close();
    console.log('DONE no missing assets · index.html re-pinned');
    return;
  }

  let client = new ftp.Client(180_000);
  client.ftp.verbose = false;
  await client.access({ host, user, password, secure: false });
  const remoteAssets = `${remoteRoot}/assets`.replace(/\/{2,}/g, '/');
  await client.ensureDir(remoteAssets);

  let ok = 0;
  for (const f of missing) {
    let done = false;
    for (let attempt = 1; attempt <= 5 && !done; attempt++) {
      try {
        await client.cd(remoteAssets);
        await client.uploadFrom(path.join(assetsDir, f), f);
        console.log(`  ✓ assets/${f}`);
        ok += 1;
        done = true;
      } catch (err) {
        console.warn(`  retry ${attempt} ${f}: ${err.message}`);
        try {
          client.close();
        } catch {
          /* ignore */
        }
        await new Promise((r) => setTimeout(r, 900 * attempt));
        client = new ftp.Client(180_000);
        await client.access({ host, user, password, secure: false });
        await client.ensureDir(remoteAssets);
      }
    }
    if (!done) throw new Error(`Failed ${f}`);
  }

  await client.cd(remoteRoot === '/' ? '/' : remoteRoot);
  await client.uploadFrom(path.join(distDir, 'index.html'), 'index.html');
  console.log('  ✓ index.html');
  ok += 1;
  try {
    client.close();
  } catch {
    /* ignore */
  }
  console.log(`DONE uploaded ${ok} missing · pin ${mainJs}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
