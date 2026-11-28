/**
 * Remove duplicate .pptx in a folder — keep newest / highest "_N" variant per design family.
 *
 *   node scripts/dedupe-pptx-folder.mjs --dir=D:/sueman/pptx
 */
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    return m ? [m[1], m[2] ?? 'true'] : [a, 'true'];
  }),
);
const DIR = path.resolve(String(args.dir || 'D:/sueman/pptx'));
const QUARANTINE = path.join(DIR, '_duplicates_removed');

function familyKey(baseName) {
  let n = baseName.replace(/\.pptx$/i, '').trim();
  n = n.replace(/\s+$/g, '').replace(/\s+/g, '_');
  const m = n.match(/^(.*)_(\d+)$/);
  if (m) return m[1].toLowerCase();
  return n.toLowerCase();
}

function suffixNum(baseName) {
  const n = baseName.replace(/\.pptx$/i, '');
  const m = n.match(/_(\d+)$/);
  return m ? Number(m[1]) : 0;
}

function score(entry) {
  const suffix = suffixNum(entry.name);
  const mtime = entry.mtimeMs;
  const size = entry.size;
  return suffix * 1e15 + mtime * 1e3 + size;
}

if (!fs.existsSync(DIR)) {
  console.error('Missing dir:', DIR);
  process.exit(1);
}

const files = fs
  .readdirSync(DIR)
  .filter((f) => f.toLowerCase().endsWith('.pptx'))
  .map((name) => {
    const full = path.join(DIR, name);
    const st = fs.statSync(full);
    return { name, full, size: st.size, mtimeMs: st.mtimeMs };
  });

const byFamily = new Map();
for (const f of files) {
  const key = familyKey(f.name);
  if (!byFamily.has(key)) byFamily.set(key, []);
  byFamily.get(key).push(f);
}

fs.mkdirSync(QUARANTINE, { recursive: true });
let kept = 0;
let removed = 0;

for (const [family, group] of byFamily) {
  if (group.length === 1) {
    kept += 1;
    continue;
  }
  group.sort((a, b) => score(b) - score(a));
  const winner = group[0];
  kept += 1;
  console.log(`KEEP [${family}] → ${winner.name}`);
  for (const loser of group.slice(1)) {
    const dest = path.join(QUARANTINE, loser.name);
    let finalDest = dest;
    let i = 1;
    while (fs.existsSync(finalDest)) {
      finalDest = path.join(QUARANTINE, `${path.parse(loser.name).name}_${i}.pptx`);
      i += 1;
    }
    fs.renameSync(loser.full, finalDest);
    removed += 1;
    console.log(`  REMOVE duplicate → ${loser.name}`);
  }
}

console.log(`\nDone. unique=${kept} removed=${removed} quarantine=${QUARANTINE}`);