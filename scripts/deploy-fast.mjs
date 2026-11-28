/**
 * Lifetime-safe deploy:fast entry.
 * Holds ONE lock across clean → build → freeze snap → FTP so:
 *  - concurrent clean-dist cannot wipe mid-upload
 *  - FTP always reads .deploy-snap (never live dist/)
 *
 *   node scripts/deploy-fast.mjs --target=all|flowers|central
 */
import { execSync } from 'child_process';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { acquireDeployLock } from './deploy-lock.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const getArg = (key, fallback) => {
  const found = args.find((a) => a.startsWith(`--${key}=`));
  if (found) return found.split('=').slice(1).join('=');
  return fallback;
};
const target = String(getArg('target', 'all')).toLowerCase();

const release = acquireDeployLock(`deploy:fast:${target}`);
const childEnv = {
  ...process.env,
  DEPLOY_OWNED_LOCK: '1',
};

function run(cmd) {
  console.log(`\n» ${cmd}`);
  execSync(cmd, { cwd: rootDir, stdio: 'inherit', env: childEnv, shell: true });
}

try {
  run('node scripts/clean-dist.mjs');
  run('npx vite build');
  // deploy-delta freezes .deploy-snap then uploads from snap only
  run(`node scripts/deploy-delta.js --target=${target}`);
  console.log('\ndeploy:fast finished (lock released).');
} catch (err) {
  console.error(err?.message || err);
  process.exit(1);
} finally {
  release();
}
