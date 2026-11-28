import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();
const c = new ftp.Client(60000);
await c.access({
  host: process.env.FTP_CENTRAL_HOST,
  user: process.env.FTP_CENTRAL_USER,
  password: process.env.FTP_CENTRAL_PASSWORD,
  secure: false,
});
await c.downloadTo('tmp-live-index-central.html', 'index.html');
c.close();
const html = fs.readFileSync('tmp-live-index-central.html', 'utf8');
const m = [...html.matchAll(/href="(\/assets\/vendor-[^"]+)"/g)].map((x) => x[1]);
console.log('vendors', JSON.stringify(m));
