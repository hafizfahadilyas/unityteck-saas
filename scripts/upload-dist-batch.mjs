/**
 * Upload dist/assets batch: --start=N --count=M
 */
import * as ftp from 'basic-ftp';
import * as path from 'path';
import * as fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });
const start = Math.max(0, Number((process.argv.find((a) => a.startsWith('--start=')) || '--start=0').split('=')[1]));
const count = Math.max(1, Number((process.argv.find((a) => a.startsWith('--count=')) || '--count=80').split('=')[1]));

function walk(dir, base = dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, base, out);
    else out.push({ full, rel: 'assets/' + path.relative(base, full).split(path.sep).join('/') });
  }
  return out;
}

const all = walk(path.join(root, 'dist', 'assets')).sort((a, b) => a.rel.localeCompare(b.rel));
const slice = all.slice(start, start + count);
console.log(`Batch ${start}..${start + slice.length - 1} of ${all.length}`);

async function openClient() {
  const opts = {
    host: process.env.FTP_CENTRAL_HOST,
    user: process.env.FTP_CENTRAL_USER,
    password: process.env.FTP_CENTRAL_PASSWORD,
  };
  try {
    const c = new ftp.Client(180000);
    await c.access({ ...opts, secure: true, secureOptions: { rejectUnauthorized: false } });
    return c;
  } catch {
    const c = new ftp.Client(180000);
    await c.access({ ...opts, secure: false });
    return c;
  }
}

let client = await openClient();
await client.ensureDir('/public_html/assets');
let ok = 0;
let fail = 0;
for (let i = 0; i < slice.length; i++) {
  const f = slice[i];
  let done = false;
  for (let a = 1; a <= 3 && !done; a++) {
    try {
      await client.uploadFrom(f.full, '/public_html/' + f.rel);
      ok++;
      done = true;
      if ((i + 1) % 15 === 0) console.log(`OK ${start + i + 1}/${all.length} ${f.rel}`);
    } catch (e) {
      console.warn('retry', f.rel, e.message);
      try {
        client.close();
      } catch {}
      client = await openClient();
      await client.ensureDir('/public_html/assets');
    }
  }
  if (!done) fail++;
}
try {
  client.close();
} catch {}
console.log(JSON.stringify({ ok, fail, nextStart: start + slice.length, total: all.length }));
process.exit(fail ? 1 : 0);
