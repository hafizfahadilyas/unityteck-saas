/**
 * Shared FTP / dist deploy lock — prevents deploy:all + deploy:fast + clean-dist races.
 *
 * Env:
 *   DEPLOY_OWNED_LOCK=1  — child process under deploy-fast.mjs (parent holds lock); skip re-acquire
 */
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEPLOY_LOCK_PATH = path.join(rootDir, '.deploy-manifests', '.deploy.lock');

export function readDeployLock() {
  try {
    if (!fs.existsSync(DEPLOY_LOCK_PATH)) return null;
    return JSON.parse(fs.readFileSync(DEPLOY_LOCK_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function pidAlive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * @returns {{ held: boolean, lock: object|null, stale: boolean }}
 */
export function getDeployLockStatus() {
  const lock = readDeployLock();
  if (!lock) return { held: false, lock: null, stale: false };
  const ageMs = Date.now() - Number(lock.startedAt || 0);
  const alive = pidAlive(lock.pid);
  const stale = !alive || ageMs >= 45 * 60 * 1000;
  return { held: alive && !stale, lock, stale };
}

/** True when another alive process owns the deploy lock. */
export function isDeployLockHeldByOther() {
  const { held, lock } = getDeployLockStatus();
  if (!held || !lock) return false;
  return Number(lock.pid) !== process.pid;
}

/**
 * Block dist wipe / conflicting deploys.
 * @param {string} action e.g. "clean-dist"
 */
export function assertDistMutable(action = 'mutate dist') {
  if (process.env.DEPLOY_OWNED_LOCK === '1') return;
  const { held, lock } = getDeployLockStatus();
  if (!held || !lock) return;
  if (Number(lock.pid) === process.pid) return;
  throw new Error(
    `${action} blocked: deploy lock held by pid ${lock.pid} (${lock.label || '?'}). ` +
      `Wait for FTP to finish, or kill that process and delete .deploy-manifests/.deploy.lock`,
  );
}

export function acquireDeployLock(label = 'deploy') {
  // Parent deploy-fast already holds the lock for this tree of children.
  if (process.env.DEPLOY_OWNED_LOCK === '1') {
    return () => {};
  }

  fs.mkdirSync(path.dirname(DEPLOY_LOCK_PATH), { recursive: true });
  if (fs.existsSync(DEPLOY_LOCK_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(DEPLOY_LOCK_PATH, 'utf8'));
      const ageMs = Date.now() - Number(prev.startedAt || 0);
      const alive = pidAlive(prev.pid);
      if (alive && ageMs < 45 * 60 * 1000) {
        if (Number(prev.pid) === process.pid) {
          return () => {};
        }
        throw new Error(
          `Another deploy is running (pid ${prev.pid}, ${prev.label || prev.target || '?'}, ${Math.round(ageMs / 1000)}s ago). Kill it first.`,
        );
      }
      console.warn(`  clearing stale deploy lock (pid ${prev.pid || '?'})`);
    } catch (err) {
      if (String(err.message || '').includes('Another deploy')) throw err;
    }
  }
  fs.writeFileSync(
    DEPLOY_LOCK_PATH,
    JSON.stringify({ pid: process.pid, label, startedAt: Date.now() }, null, 2),
  );
  const release = () => {
    try {
      if (!fs.existsSync(DEPLOY_LOCK_PATH)) return;
      const cur = JSON.parse(fs.readFileSync(DEPLOY_LOCK_PATH, 'utf8'));
      if (cur.pid === process.pid) fs.unlinkSync(DEPLOY_LOCK_PATH);
    } catch {
      /* ignore */
    }
  };
  process.on('exit', release);
  process.on('SIGINT', () => {
    release();
    process.exit(130);
  });
  process.on('SIGTERM', () => {
    release();
    process.exit(143);
  });
  return release;
}
