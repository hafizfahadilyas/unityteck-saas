import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

async function openClient(cfg) {
  const client = new ftp.Client(180000);
  try {
    await client.access({
      host: cfg.host,
      user: cfg.user,
      password: cfg.password,
      secure: true,
      secureOptions: { rejectUnauthorized: false },
    });
    return client;
  } catch {
    client.close();
    const plain = new ftp.Client(180000);
    await plain.access({
      host: cfg.host,
      user: cfg.user,
      password: cfg.password,
      secure: false,
    });
    return plain;
  }
}

const cfg = {
  host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
  user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
  password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
};

const files = [
  ['public/_chunk_diag.php', '/public_html', '_chunk_diag.php'],
  ['public/spa-bundle.php', '/public_html', 'spa-bundle.php'],
  ['public/assets/spa-bundle.php', '/public_html/assets', 'spa-bundle.php'],
  ['public/assets/vite-chunk-resolve.php', '/public_html/assets', 'vite-chunk-resolve.php'],
  ['public/assets/.htaccess', '/public_html/assets', '.htaccess'],
  ['public/.htaccess', '/public_html', '.htaccess'],
  ['public/api/opcache-bust.php', '/public_html/api', 'opcache-bust.php'],
];

const client = await openClient(cfg);
try {
  console.log('pwd', await client.pwd());
  for (const [local, dir, name] of files) {
    const full = path.join(root, local);
    const buf = fs.readFileSync(full);
    await client.cd(dir);
    await client.uploadFrom(Readable.from(buf), name);
    console.log('↑', dir + '/' + name, buf.length, 'localHasC02=', buf.toString('utf8').includes('c02-chunk-resolve-rewrite'));
  }
} finally {
  client.close();
}
console.log('DONE');
