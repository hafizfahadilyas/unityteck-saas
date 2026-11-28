import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

function rewriteViteChunkUrls(js) {
  let out = js;
  out = out.replace(
    /((?:import\s*\(|from)\s*)(["'])\.\/([A-Za-z0-9][A-Za-z0-9._-]*-[A-Za-z0-9_-]{6,}\.js)\2/g,
    (_m, lead, q, file) => `${lead}${q}/assets/vite-chunk-resolve.php?f=${file}${q}`,
  );
  out = out.replace(
    /(["'])(?:\.\/|\/)?assets\/([A-Za-z0-9][A-Za-z0-9._-]*-[A-Za-z0-9_-]{6,}\.js)\1/g,
    (_m, q, file) => `${q}/assets/vite-chunk-resolve.php?f=${file}${q}`,
  );
  return out;
}

const assetsDir = path.join(root, 'dist', 'assets');
const names = fs
  .readdirSync(assetsDir)
  .filter(
    (f) =>
      (f.startsWith('DynamicThemeRenderer-') || f.startsWith('themeSettingsStore-')) &&
      f.endsWith('.js'),
  );

const buffers = new Map();
for (const name of names) {
  const baked = rewriteViteChunkUrls(fs.readFileSync(path.join(assetsDir, name), 'utf8'));
  buffers.set(name, Buffer.from(baked, 'utf8'));
  console.log('bake', name, baked.includes('vite-chunk-resolve.php?f='));
}
const dyn = [...buffers.keys()].find((n) => n.startsWith('DynamicThemeRenderer-') && !n.includes('latest'));
const th = [...buffers.keys()].find((n) => n.startsWith('themeSettingsStore-') && !n.includes('latest'));
if (dyn) buffers.set('DynamicThemeRenderer-latest.js', buffers.get(dyn));
if (th) buffers.set('themeSettingsStore-latest.js', buffers.get(th));
buffers.set('vite-chunk-resolve.php', fs.readFileSync(path.join(root, 'public', 'assets', 'vite-chunk-resolve.php')));
buffers.set('spa-bundle-c02.php', fs.readFileSync(path.join(root, 'public', 'spa-bundle.php')));

async function openClient() {
  const cfg = {
    host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
    user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
    password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
  };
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

const client = await openClient();
try {
  await client.cd('/public_html/assets');
  for (const [name, buf] of buffers) {
    await client.uploadFrom(Readable.from(buf), name);
    console.log('↑', name, buf.length);
  }
} finally {
  client.close();
}
console.log('THEME_BAKED_UP');
