import fs from 'fs';

function inspect(name) {
  const t = fs.readFileSync(`dist/assets/${name}`, 'utf8');
  const from = [...new Set([...t.matchAll(/from["']\.\/([^"']+)["']/g)].map((m) => m[1]))];
  const dyn = [...new Set([...t.matchAll(/import\(["']\.\/([^"']+)["']\)/g)].map((m) => m[1]))];
  const assets = [...new Set([...t.matchAll(/["']assets\/([^"']+\.js)["']/g)].map((m) => m[1]))];
  console.log(JSON.stringify({ name, from, dyn, assets: assets.slice(0, 40), hasMapDeps: t.includes('__vite__mapDeps') }, null, 2));
}

inspect('DynamicThemeRenderer-BXXW5LEB.js');
inspect('themeSettingsStore-DEvlTXod.js');
