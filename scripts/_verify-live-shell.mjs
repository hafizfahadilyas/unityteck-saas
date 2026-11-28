import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();

async function check(name, cfg) {
  const c = new ftp.Client(60000);
  await c.access({ ...cfg, secure: false });
  await c.downloadTo(`tmp-verify-shell-${name}.php`, 'storefront-shell.php');
  await c.cd('api');
  await c.downloadTo(`tmp-verify-bust-${name}.php`, 'opcache-bust.php');
  c.close();
  const shell = fs.readFileSync(`tmp-verify-shell-${name}.php`, 'utf8');
  const bust = fs.readFileSync(`tmp-verify-bust-${name}.php`, 'utf8');
  console.log(name, {
    shellLen: shell.length,
    shellVer: shell.includes('vendor-resolve-1'),
    shellResolve: shell.includes('vite-chunk-resolve'),
    bustShell: bust.includes('storefront-shell.php'),
    firstHeaderLine: shell.split('\n').slice(7, 12).join(' | ').slice(0, 200),
  });
}

await check('central', {
  host: process.env.FTP_CENTRAL_HOST,
  user: process.env.FTP_CENTRAL_USER,
  password: process.env.FTP_CENTRAL_PASSWORD,
});
await check('flowers', {
  host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
  user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
  password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
});
