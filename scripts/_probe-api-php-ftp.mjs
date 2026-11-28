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
    await c.downloadTo(`tmp-sc-${name}.php`, '/public_html/api/spa_chunk.php');
    await c.downloadTo(`tmp-ob-${name}.php`, '/public_html/api/opcache-bust.php');
    await c.downloadTo(`tmp-rt-${name}.php`, '/public_html/api/router.php');
    const sc = fs.readFileSync(`tmp-sc-${name}.php`, 'utf8');
    const ob = fs.readFileSync(`tmp-ob-${name}.php`, 'utf8');
    const rt = fs.readFileSync(`tmp-rt-${name}.php`, 'utf8');
    console.log(name, 'spa_chunk.chunks=', sc.includes('chunks'), 'len', sc.length);
    console.log(name, 'opcache.router=', ob.includes('router.php'), 'len', ob.length);
    console.log(
      name,
      'router.early=',
      rt.includes('souq_chunk'),
      'samples=',
      rt.includes('souqSamples'),
      'len',
      rt.length,
    );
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
