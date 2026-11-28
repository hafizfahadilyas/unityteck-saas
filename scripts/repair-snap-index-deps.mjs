/**
 * Emergency: upload transitive assets for snapshot index-*.js
 * so live SPA is not blank after a partial Canva hot pin.
 *
 *   node scripts/repair-snap-index-deps.mjs
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(rootDir, '.env') });

const snapDir = path.join(rootDir, '.deploy-snap-canva');
const host = process.env.FTP_CENTRAL_HOST;
const user = process.env.FTP_CENTRAL_USER;
const password = process.env.FTP_CENTRAL_PASSWORD;
const remoteRoot = (process.env.FTP_CENTRAL_DIR || '/').replace(/\/+$/, '') || '/';

async function main() {
  if (!host || !user || !password) throw new Error('FTP_CENTRAL_* missing');
  const assetsDir = path.join(snapDir, 'assets');
  if (!fs.existsSync(assetsDir)) throw new Error('Missing .deploy-snap-canva/assets — rebuild first');

  const htmlPath = path.join(snapDir, 'index.html');
  const html = fs.existsSync(htmlPath)
    ? fs.readFileSync(htmlPath, 'utf8')
    : '';
  const jsMatch = html.match(/src=["']\/assets\/(index-[A-Za-z0-9_-]+\.js)/i);
  const cssMatch = html.match(/href=["']\/assets\/(index-[A-Za-z0-9_-]+\.css)/i);
  const mainJs = jsMatch?.[1] || 'index-DhbN5dB6.js';
  const mainCss = cssMatch?.[1];

  const assetFiles = fs.readdirSync(assetsDir);
  const assetSet = new Set(assetFiles);
  const importRe = /["']\.\/([A-Za-z0-9_.@-]+\.(?:js|mjs|css))["']/g;

  function collect(entryNames) {
    const needed = new Set();
    const q = [...entryNames].filter(Boolean);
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

  const deps = collect([mainJs, mainCss]);
  console.log(`Repair upload ${deps.length} deps for ${mainJs}`);

  const client = new ftp.Client(180_000);
  client.ftp.verbose = false;
  await client.access({ host, user, password, secure: false });
  const remoteAssets = `${remoteRoot}/assets`.replace(/\/{2,}/g, '/');
  await client.ensureDir(remoteAssets);

  let ok = 0;
  for (const f of deps) {
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        await client.cd(remoteAssets);
        await client.uploadFrom(path.join(assetsDir, f), f);
        console.log(`  ✓ assets/${f}`);
        ok += 1;
        break;
      } catch (err) {
        console.warn(`  retry ${attempt} ${f}: ${err.message}`);
        if (attempt === 4) throw err;
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }

  // Re-pin index.html from snapshot
  if (fs.existsSync(htmlPath)) {
    await client.cd(remoteRoot === '/' ? '/' : remoteRoot);
    await client.uploadFrom(htmlPath, 'index.html');
    console.log('  ✓ index.html');
    ok += 1;
  }

  client.close();
  console.log(`DONE repaired ${ok} files · pin ${mainJs}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
