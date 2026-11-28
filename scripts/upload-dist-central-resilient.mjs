/**
 * Resilient central upload: reuse FTP session, reconnect on fail.
 * Uploads dist entry + assets/* + souq placeholders + api/index.php
 */
import * as ftp from 'basic-ftp';
import * as path from 'path';
import * as fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });
const dist = path.join(root, 'dist');

function walk(dir, base = dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, base, out);
    else out.push({ full, rel: path.relative(base, full).split(path.sep).join('/') });
  }
  return out;
}

async function openClient() {
  const opts = {
    host: process.env.FTP_CENTRAL_HOST,
    user: process.env.FTP_CENTRAL_USER,
    password: process.env.FTP_CENTRAL_PASSWORD,
  };
  try {
    const c = new ftp.Client(180000);
    c.ftp.verbose = false;
    await c.access({ ...opts, secure: true, secureOptions: { rejectUnauthorized: false } });
    return c;
  } catch {
    const c = new ftp.Client(180000);
    c.ftp.verbose = false;
    await c.access({ ...opts, secure: false });
    return c;
  }
}

const files = [];
for (const name of ['index.html', 'storefront-shell.php', '.htaccess']) {
  const full = path.join(dist, name);
  if (fs.existsSync(full)) files.push({ full, rel: name });
}
files.push(...walk(path.join(dist, 'assets')).map((f) => ({ full: f.full, rel: 'assets/' + f.rel })));
for (const name of ['souq-placeholder-hero.svg', 'souq-placeholder-media.svg']) {
  const full = path.join(root, 'public', 'images', name);
  if (fs.existsSync(full)) files.push({ full, rel: 'images/' + name });
}
const apiIndex = path.join(root, 'public', 'api', 'index.php');
if (fs.existsSync(apiIndex)) files.push({ full: apiIndex, rel: 'api/index.php' });

const priority = (rel) => {
  if (rel === 'index.html' || rel === 'storefront-shell.php' || rel === '.htaccess') return 0;
  if (/assets\/index-|index-latest|stale-bundle/.test(rel)) return 1;
  if (/MeccaGifts|DynamicTheme|tenantApi|storeChrome|storeLogo|isSouq|souq/i.test(rel)) return 2;
  if (rel.startsWith('images/') || rel.startsWith('api/')) return 3;
  return 4;
};
files.sort((a, b) => priority(a.rel) - priority(b.rel) || a.rel.localeCompare(b.rel));

console.log('Queue', files.length, 'files');

let client = await openClient();
await client.cd('/public_html');
let ok = 0;
let fail = 0;
const failed = [];

async function ensureClient() {
  try {
    await client.pwd();
  } catch {
    try {
      client.close();
    } catch {}
    client = await openClient();
    await client.cd('/public_html');
  }
}

for (let i = 0; i < files.length; i++) {
  const f = files[i];
  let done = false;
  for (let attempt = 1; attempt <= 4 && !done; attempt++) {
    try {
      await ensureClient();
      const dir = path.posix.dirname(f.rel);
      if (dir && dir !== '.') {
        await client.ensureDir('/public_html/' + dir);
      }
      await client.uploadFrom(f.full, '/public_html/' + f.rel);
      ok++;
      done = true;
      if ((i + 1) % 20 === 0 || priority(f.rel) <= 2) {
        console.log(`[${i + 1}/${files.length}] OK ${f.rel}`);
      }
    } catch (e) {
      console.warn(`[${i + 1}/${files.length}] retry ${attempt} ${f.rel}:`, e.message || e);
      try {
        client.close();
      } catch {}
      client = await openClient();
      await client.cd('/public_html');
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  if (!done) {
    fail++;
    failed.push(f.rel);
  }
}

try {
  client.close();
} catch {}

console.log(JSON.stringify({ ok, fail, failed: failed.slice(0, 30) }, null, 2));
process.exit(fail ? 1 : 0);
