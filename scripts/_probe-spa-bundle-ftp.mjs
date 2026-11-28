import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();

async function dl(name, cfg) {
  const c = new ftp.Client(120000);
  try {
    try {
      await c.access({
        host: cfg.host,
        user: cfg.user,
        password: cfg.password,
        secure: true,
        secureOptions: { rejectUnauthorized: false },
      });
    } catch {
      const p = new ftp.Client(120000);
      await p.access({
        host: cfg.host,
        user: cfg.user,
        password: cfg.password,
        secure: false,
      });
      Object.assign(c, p);
    }
    await c.downloadTo(`tmp-spa-${name}.php`, '/public_html/assets/spa-bundle.php');
    await c.downloadTo(`tmp-spa-root-${name}.php`, '/public_html/spa-bundle.php');
    const a = fs.readFileSync(`tmp-spa-${name}.php`, 'utf8');
    const b = fs.readFileSync(`tmp-spa-root-${name}.php`, 'utf8');
    console.log(name, 'assets X-Souq-Chunk=', a.includes('X-Souq-Chunk'), 'len', a.length);
    console.log(name, 'root X-Souq-Chunk=', b.includes('X-Souq-Chunk'), 'len', b.length);
    console.log(name, 'assets head:', a.slice(0, 220).replace(/\n/g, ' | '));
  } finally {
    c.close();
  }
}

await dl('central', {
  host: process.env.FTP_CENTRAL_HOST,
  user: process.env.FTP_CENTRAL_USER,
  password: process.env.FTP_CENTRAL_PASSWORD,
});
await dl('flowers', {
  host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
  user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
  password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
});
