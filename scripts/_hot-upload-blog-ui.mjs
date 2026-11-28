/**
 * Minimal FTP upload for Commerce Tools unlock + blog editor chunks.
 */
import * as ftp from 'basic-ftp';
import * as path from 'path';
import * as fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });
const dist = path.join(root, 'dist');
const assetsDir = path.join(dist, 'assets');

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

function hashed(prefix, ext) {
  const files = fs
    .readdirSync(assetsDir)
    .filter((f) => f.startsWith(prefix) && f.endsWith(ext) && !f.includes('latest'));
  if (!files.length) throw new Error(`Missing ${prefix}*${ext}`);
  return files.sort((a, b) => fs.statSync(path.join(assetsDir, b)).mtimeMs - fs.statSync(path.join(assetsDir, a)).mtimeMs)[0];
}

const indexJs = hashed('index-', '.js');
const indexCss = hashed('index-', '.css');
const commerce = hashed('StoreArticleCommerceTools-', '.js');
const blog = hashed('StoreBlogManagement-', '.js');
const rte = hashed('RichTextEditor-', '.js');
const soon = hashed('StoreTabComingSoon-', '.js');
const customizer = hashed('WordPressThemeCustomizer-', '.js');

fs.copyFileSync(path.join(assetsDir, indexJs), path.join(assetsDir, 'index-latest-bundle.js'));
fs.copyFileSync(path.join(assetsDir, indexCss), path.join(assetsDir, 'index-latest-bundle.css'));

const assetFiles = [
  indexJs,
  indexCss,
  'index-latest-bundle.js',
  'index-latest-bundle.css',
  commerce,
  blog,
  rte,
  soon,
  customizer,
];

const spaBundleSrc = path.join(root, 'public', 'assets', 'spa-bundle.php');
const spaBundleRoot = path.join(root, 'public', 'spa-bundle.php');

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
  } catch (e) {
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

async function uploadTarget(name, cfg) {
  if (!cfg?.host || !cfg.user || !cfg.password) {
    console.log(`skip ${name}: missing FTP creds`);
    return;
  }
  const client = await openClient(cfg);
  try {
    console.log(`\n== ${name} pwd=${await client.pwd()} ==`);
    console.log(`  ↑ index.html`);
    await client.uploadFrom(path.join(dist, 'index.html'), 'index.html');
    if (fs.existsSync(spaBundleRoot)) {
      console.log(`  ↑ spa-bundle.php`);
      await client.uploadFrom(spaBundleRoot, 'spa-bundle.php');
    }
    await client.ensureDir('assets');
    // ensureDir leaves us in assets/
    for (const file of assetFiles) {
      const full = path.join(assetsDir, file);
      console.log(`  ↑ assets/${file}`);
      await client.uploadFrom(full, file);
    }
    if (fs.existsSync(spaBundleSrc)) {
      console.log(`  ↑ assets/spa-bundle.php`);
      await client.uploadFrom(spaBundleSrc, 'spa-bundle.php');
    }
    console.log(`OK ${name}`);
  } finally {
    client.close();
  }
}

const want = (process.argv.find((a) => a.startsWith('--target=')) || '--target=all').split('=')[1];
const list = want === 'all' ? ['flowers', 'central'] : [want];
console.log('Bundles:', { indexJs, indexCss, commerce, blog, rte, customizer });
for (const name of list) {
  await uploadTarget(name, targets[name]);
}
console.log('HOT_UI_DONE');
