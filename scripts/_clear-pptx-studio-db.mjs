/**
 * One-shot: delete old PPTX studio design rows before fresh import.
 * Usage: node scripts/_clear-pptx-studio-db.mjs
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadEnvFile(p) {
  if (!fs.existsSync(p)) return {};
  const out = {};
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 0) continue;
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[t.slice(0, i).trim()] = v;
  }
  return out;
}

const env = {
  ...loadEnvFile(path.join(ROOT, '.env')),
  ...loadEnvFile(path.join(ROOT, 'apps/api/.env')),
};

const mysql = require('mysql2/promise');
const conn = await mysql.createConnection({
  host: env.DB_HOST || env.MYSQL_HOST,
  user: env.DB_USERNAME || env.DB_USER || env.MYSQL_USER,
  password: env.DB_PASSWORD || env.MYSQL_PASSWORD || '',
  database: env.DB_DATABASE || env.MYSQL_DATABASE,
  port: Number(env.DB_PORT || 3306),
  charset: 'utf8mb4',
});

const [before] = await conn.query(
  `SELECT COUNT(*) AS c FROM store_studio_designs
   WHERE id LIKE 'dsd-pptx-%'
      OR design_json LIKE '%fromPptxPack%'
      OR design_json LIKE '%"source":"pptx"%'`,
);
console.log('BEFORE_PPTX_ROWS', before[0].c);

const [r1] = await conn.query(
  `DELETE FROM store_studio_designs WHERE id LIKE 'dsd-pptx-%'`,
);
console.log('DELETED_BY_ID', r1.affectedRows);

const [r2] = await conn.query(
  `DELETE FROM store_studio_designs
   WHERE design_json LIKE '%fromPptxPack%'
      OR design_json LIKE '%"source":"pptx"%'`,
);
console.log('DELETED_BY_JSON', r2.affectedRows);

const [after] = await conn.query(
  `SELECT COUNT(*) AS c FROM store_studio_designs
   WHERE id LIKE 'dsd-pptx-%'
      OR design_json LIKE '%fromPptxPack%'`,
);
console.log('AFTER_PPTX_ROWS', after[0].c);

await conn.end();
console.log('DB_CLEAR_OK');
