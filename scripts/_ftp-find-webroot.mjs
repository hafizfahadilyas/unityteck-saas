import * as ftp from 'basic-ftp';
import dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { Readable } from 'stream';
import * as fs from 'fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

async function open() {
  const cfg = {
    host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
    user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
    password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
  };
  const client = new ftp.Client(120000);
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
    const plain = new ftp.Client(120000);
    await plain.access({
      host: cfg.host,
      user: cfg.user,
      password: cfg.password,
      secure: false,
    });
    return plain;
  }
}

const stamp = `C02_LIVE_${Date.now()}`;
const probePhp = `<?php header('Content-Type: text/plain'); header('Cache-Control: no-store'); echo '${stamp}'; echo \"\\n\"; echo __DIR__;`;

const client = await open();
try {
  console.log('start', await client.pwd());
  // go to absolute root
  await client.cd('/');
  console.log('root', await client.pwd());
  const top = await client.list();
  console.log(
    'root list',
    top.map((e) => `${e.isDirectory ? 'D' : 'F'}:${e.name}`).slice(0, 50),
  );

  const candidates = ['/', '/public_html', '/domains/giftshop-sa.com/public_html'];
  // Also try cdup from start
  await client.cd('/');
  if (top.some((e) => e.name === 'public_html')) {
    candidates.push('/public_html');
  }

  for (const dir of ['/', '/public_html']) {
    try {
      await client.cd(dir);
      const name = `_souq_rootprobe.php`;
      await client.uploadFrom(Readable.from(Buffer.from(probePhp)), name);
      console.log('uploaded', dir, name, 'pwd', await client.pwd());
    } catch (e) {
      console.log('fail', dir, e.message);
    }
  }

  // Also upload spa-bundle.php with c02 to BOTH / and /public_html and /public_html/assets
  const spa = fs.readFileSync(path.join(root, 'public', 'spa-bundle.php'));
  for (const dir of ['/', '/public_html', '/public_html/assets', '/assets']) {
    try {
      await client.cd(dir.startsWith('/') ? dir : '/' + dir);
      await client.uploadFrom(Readable.from(spa), 'spa-bundle.php');
      console.log('spa→', await client.pwd(), spa.length);
    } catch (e) {
      console.log('spa fail', dir, e.message);
    }
  }
} finally {
  client.close();
}

console.log('stamp', stamp);
console.log('Now probe HTTP for _souq_rootprobe.php at site root');
const r = await fetch(`https://giftshop-sa.com/_souq_rootprobe.php?t=${Date.now()}`, {
  signal: AbortSignal.timeout(15000),
});
const t = await r.text();
console.log('HTTP', r.status, t.slice(0, 200));

const r2 = await fetch(`https://giftshop-sa.com/spa-bundle.php?t=${Date.now()}`, {
  signal: AbortSignal.timeout(15000),
});
console.log('spa', r2.status, r2.headers.get('x-souq-spa-ver'));
