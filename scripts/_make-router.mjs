import fs from 'fs';

let idx = fs.readFileSync('public/api/index.php', 'utf8');
idx = idx.replaceAll(
  "require_once __DIR__ . '/live_extensions.php';",
  "require_once __DIR__ . '/live_extensions_r2.php';",
);
fs.writeFileSync('public/api/router.php', idx);
fs.copyFileSync('public/api/live_extensions.php', 'public/api/live_extensions_r2.php');

const r = fs.readFileSync('public/api/router.php', 'utf8');
console.log({
  routerBytes: r.length,
  r2requires: (r.match(/live_extensions_r2/g) || []).length,
  oldLiveRequire: (r.match(/live_extensions\.php/g) || []).length,
  hasBust: r.includes('opcache-bust'),
  hasBodyStore: r.includes('mutating APIs'),
});
