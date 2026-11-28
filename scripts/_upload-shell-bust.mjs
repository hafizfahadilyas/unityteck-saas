import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import { Readable } from 'stream';
import dotenv from 'dotenv';
dotenv.config();

const files = {
  'storefront-shell.php': fs.readFileSync('public/storefront-shell.php'),
  'api/opcache-bust.php': fs.readFileSync('public/api/opcache-bust.php'),
  'assets/vite-chunk-resolve.php': fs.readFileSync('public/assets/vite-chunk-resolve.php'),
  '.htaccess': fs.readFileSync('public/.htaccess'),
};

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
    console.log('==', name, await c.pwd());
    await c.uploadFrom(Readable.from(files['.htaccess']), '.htaccess');
    await c.uploadFrom(Readable.from(files['storefront-shell.php']), 'storefront-shell.php');
    await c.ensureDir('assets');
    await c.uploadFrom(Readable.from(files['assets/vite-chunk-resolve.php']), 'vite-chunk-resolve.php');
    await c.cd('/public_html/api');
    await c.uploadFrom(Readable.from(files['api/opcache-bust.php']), 'opcache-bust.php');
    console.log('OK', name, 'shellBytes', files['storefront-shell.php'].length);
  } finally {
    c.close();
  }
}
console.log('SHELL_BUST_UPLOADED');
