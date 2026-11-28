import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const snap = '.deploy-snap-canva';
const host = process.env.FTP_CENTRAL_HOST;
const user = process.env.FTP_CENTRAL_USER;
const password = process.env.FTP_CENTRAL_PASSWORD;
const remoteRoot = (process.env.FTP_CENTRAL_DIR || '/').replace(/\/+$/, '') || '/';

const files = [
  'assets/StoreCanvaStudio-k-tJDmhI.js',
  'assets/canvaPptxPackIndex-Cgn-hUm7.js',
  'assets/canvaPptxPackHydrate-cwordiB7.js',
  'assets/CanvaImageStudioModal-DK8Y2s8C.js',
  'assets/index-D5vtPVRM.js',
  'assets/index-CDJ4v5Ln.css',
  'assets/index-latest-bundle.js',
  'assets/index-latest-bundle.css',
  'index.html',
  'storefront-shell.php',
].filter((rel) => fs.existsSync(path.join(snap, rel)));

async function open() {
  const c = new ftp.Client(300_000);
  c.ftp.verbose = false;
  await c.access({ host, user, password, secure: false });
  try {
    await c.cd(remoteRoot === '/' ? '/' : remoteRoot);
  } catch {
    await c.cd('/');
  }
  return c;
}

let client = await open();
for (const rel of files) {
  const local = path.join(snap, rel);
  let done = false;
  for (let attempt = 1; attempt <= 6 && !done; attempt++) {
    try {
      try {
        await client.cd(remoteRoot === '/' ? '/' : remoteRoot);
      } catch {
        await client.cd('/');
      }
      const remotePath = `${remoteRoot}/${rel}`.replace(/\/{2,}/g, '/');
      const parent = path.posix.dirname(remotePath);
      const base = path.posix.basename(remotePath);
      await client.ensureDir(parent);
      await client.uploadFrom(local, base);
      console.log('OK', rel);
      done = true;
    } catch (err) {
      console.warn('retry', attempt, rel, err.message);
      try {
        client.close();
      } catch {
        /* ignore */
      }
      await new Promise((r) => setTimeout(r, 2000 * attempt));
      client = await open();
    }
  }
  if (!done) {
    console.error('FAIL', rel);
    process.exit(1);
  }
}
try {
  client.close();
} catch {
  /* ignore */
}
console.log('ENTRY_DONE');
