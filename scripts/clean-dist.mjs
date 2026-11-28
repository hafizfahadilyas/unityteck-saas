/**
 * Clear dist/ before vite build.
 * LIFETIME: refuse wipe while another deploy holds the FTP lock
 * (unless DEPLOY_OWNED_LOCK=1 from deploy-fast.mjs parent).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { assertDistMutable } from './deploy-lock.mjs';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

try {
  assertDistMutable('clean-dist');
} catch (err) {
  console.error(String(err.message || err));
  process.exit(1);
}

if (fs.existsSync(dist)) {
  try {
    fs.rmSync(dist, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    console.log('Cleared dist/ (stale hashed chunks removed)');
  } catch {
    // If locked by Windows process, empty files inside instead
    try {
      for (const file of fs.readdirSync(dist)) {
        fs.rmSync(path.join(dist, file), { recursive: true, force: true, maxRetries: 3 });
      }
      console.log('Emptied dist/ contents');
    } catch {
      console.warn('Notice: dist/ cleanup partially skipped, proceeding with build overwrite');
    }
  }
} else {
  console.log('dist/ already clean');
}
