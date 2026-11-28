/**
 * Lifetime deploy snapshot helper.
 * FTP must NEVER read from live dist/ — concurrent clean-dist / vite / second
 * deploy used to wipe hashed chunks mid-upload → live 404.
 *
 * Frozen tree: .deploy-snap/  (gitignored)
 */
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SNAP_DIR = path.join(rootDir, '.deploy-snap');
export const DIST_DIR = path.join(rootDir, 'dist');

export function rmrf(p) {
  if (fs.existsSync(p)) {
    fs.rmSync(p, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
  }
}

export function copyRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

/**
 * Copy dist → .deploy-snap (replace previous snap).
 * Returns absolute snap path. Throws if dist/index.html missing.
 */
export function freezeDistSnapshot(distDir = DIST_DIR, snapDir = SNAP_DIR) {
  const indexHtml = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtml)) {
    throw new Error(`Cannot freeze snapshot: missing ${indexHtml}. Run vite build first.`);
  }
  const assets = path.join(distDir, 'assets');
  if (!fs.existsSync(assets)) {
    throw new Error(`Cannot freeze snapshot: missing ${assets}`);
  }

  // Write to a temp folder then rename — never leave a half-copied snap as the live snap.
  const tmp = `${snapDir}.tmp-${process.pid}-${Date.now()}`;
  rmrf(tmp);
  copyRecursive(distDir, tmp);

  const snapIndex = path.join(tmp, 'index.html');
  const snapAssets = path.join(tmp, 'assets');
  if (!fs.existsSync(snapIndex) || !fs.existsSync(snapAssets)) {
    rmrf(tmp);
    throw new Error('Snapshot copy incomplete — aborted without replacing .deploy-snap');
  }

  rmrf(snapDir);
  // Windows AV / indexer often locks freshly-copied trees → EPERM on rename.
  let snapped = false;
  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      fs.renameSync(tmp, snapDir);
      snapped = true;
      break;
    } catch (err) {
      const code = err && err.code;
      if (code !== 'EPERM' && code !== 'EACCES' && code !== 'EBUSY') throw err;
      const waitMs = 200 + attempt * 150;
      const until = Date.now() + waitMs;
      while (Date.now() < until) {
        /* sync backoff for Windows file lock */
      }
    }
  }
  if (!snapped) {
    copyRecursive(tmp, snapDir);
    rmrf(tmp);
  }

  const html = fs.readFileSync(path.join(snapDir, 'index.html'), 'utf8');
  const js = (html.match(/src=["']\/assets\/(index-[A-Za-z0-9_-]+\.js)/i) || [])[1] || '?';
  const css = (html.match(/href=["']\/assets\/(index-[A-Za-z0-9_-]+\.css)/i) || [])[1] || '?';
  const assetCount = fs.readdirSync(path.join(snapDir, 'assets')).length;
  console.log(`Frozen deploy snapshot → .deploy-snap/ (${assetCount} assets, js=${js}, css=${css})`);
  console.log('  FTP will read ONLY from .deploy-snap (live dist/ wipe-safe).');
  return snapDir;
}

export function assertSnapReady(snapDir = SNAP_DIR) {
  if (!fs.existsSync(path.join(snapDir, 'index.html'))) {
    throw new Error(`Frozen snapshot missing: ${snapDir}/index.html`);
  }
  if (!fs.existsSync(path.join(snapDir, 'assets'))) {
    throw new Error(`Frozen snapshot missing: ${snapDir}/assets`);
  }
}
