import * as ftp from 'basic-ftp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();
const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const uploads = [
  ['public/spa-bundle.php', 'spa-bundle.php'],
  ['public/assets/spa-bundle.php', 'assets/spa-bundle.php'],
  ['public/storefront-shell.php', 'storefront-shell.php'],
  ['public/.htaccess', '.htaccess'],
];

const client = new ftp.Client(180_000);
await client.access({
  host: process.env.FTP_CENTRAL_HOST,
  user: process.env.FTP_CENTRAL_USER,
  password: process.env.FTP_CENTRAL_PASSWORD,
  secure: false,
});

for (const [rel, remote] of uploads) {
  const local = path.join(rootDir, rel);
  await client.uploadFrom(local, remote);
  console.log('OK', remote, fs.statSync(local).size);
}
client.close();
console.log('Hot upload done');