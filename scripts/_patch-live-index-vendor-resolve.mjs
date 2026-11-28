/**
 * Patch live index.html: /assets/vendor-*.js → vite-chunk-resolve.php?f=…
 * Survives host drift when storefront-shell opcache/CDN lags.
 */
import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import { Readable } from 'stream';
import dotenv from 'dotenv';
dotenv.config();

function patchHtml(html) {
  return html.replace(
    /\b(href|src)=(["'])\/assets\/(vendor-[A-Za-z0-9._-]+\.js)(?:\?[^"']*)?\2/gi,
    (_m, attr, q, file) => `${attr}=${q}/assets/vite-chunk-resolve.php?f=${file}${q}`,
  );
}

const targets = {
  flowers: {
    host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
    user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
    password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
  },
  central: {
    host: process.env.FTP_CENTRAL_HOST,
    user: process.env.FTP_CENTRAL_USER,
    password: process.env.FTP_CENTRAL_PASSWORD,
  },
};

async function open(cfg) {
  const c = new ftp.Client(120000);
  try {
    await c.access({ ...cfg, secure: true, secureOptions: { rejectUnauthorized: false } });
    return c;
  } catch {
    c.close();
    const p = new ftp.Client(120000);
    await p.access({ ...cfg, secure: false });
    return p;
  }
}

for (const [name, cfg] of Object.entries(targets)) {
  const c = await open(cfg);
  try {
    const local = `tmp-patch-index-${name}.html`;
    await c.downloadTo(local, 'index.html');
    const before = fs.readFileSync(local, 'utf8');
    const after = patchHtml(before);
    const changed = before !== after;
    console.log(name, 'changed=', changed, 'hasResolve=', after.includes('vite-chunk-resolve.php'));
    if (changed) {
      await c.uploadFrom(Readable.from(Buffer.from(after, 'utf8')), 'index.html');
      console.log('  ↑ patched index.html');
    }
    // Also ensure resolver present
    const resolve = fs.readFileSync('public/assets/vite-chunk-resolve.php');
    await c.ensureDir('assets');
    await c.uploadFrom(Readable.from(resolve), 'vite-chunk-resolve.php');
    console.log('  ↑ vite-chunk-resolve.php');
  } finally {
    c.close();
  }
}
console.log('INDEX_VENDOR_PATCH_DONE');
