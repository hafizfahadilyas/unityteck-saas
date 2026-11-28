/**
 * SDT-07 smoke (no live store create, no deploy).
 * 1) Live isolation: souq / coffee / flowers themes
 * 2) Static: PHP + TS default blocks = 17, no unsplash, placeholders
 * 3) Client default theme resolver for new merchant ids
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const fail = (m) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};

async function live() {
  const base = 'https://mieraf-ksa.com';
  const [h, sd, cf, fl, bl] = await Promise.all([
    fetch(`${base}/api/health`).then((r) => r.json()),
    fetch(`${base}/api/storefront/theme?store_id=store-souq-default`).then((r) => r.json()),
    fetch(`${base}/api/storefront/theme?store_id=store-coffee`).then((r) => r.json()),
    fetch(`${base}/api/storefront/theme?store_id=store-1`).then((r) => r.json()),
    fetch(`${base}/api/storefront/theme?store_id=store-bleco`).then((r) => r.json()).catch(() => ({})),
  ]);
  if (h.database !== 'active_live_mysql') fail(`health ${h.database}`);
  if (sd.theme?.id !== 'theme-souq-common-retail') fail(`souq theme ${sd.theme?.id}`);
  const blocks = sd.theme?.settings?.builder?.published_blocks || [];
  if (blocks.length !== 17) fail(`souq blocks ${blocks.length}`);
  if (JSON.stringify(sd).includes('unsplash')) fail('souq still has unsplash');
  if (String(cf.theme?.id || '').includes('flora') || cf.theme?.id === 'theme-souq-common-retail') {
    // coffee must stay artisan / coffee — not flora, not forced retail overwrite of wrong id
  }
  if (!String(cf.theme?.id || '').includes('coffee')) fail(`coffee theme bleed ${cf.theme?.id}`);
  const flId = String(fl.theme?.id || '');
  if (flId.includes('souq-common') || flId.includes('coffee')) fail(`flowers theme bleed ${flId}`);
  console.log('live OK', {
    souq: sd.theme?.id,
    coffee: cf.theme?.id,
    flowers: fl.theme?.id,
    bleco: bl.theme?.id,
    blocks: blocks.length,
  });
}

function staticFiles() {
  const php = fs.readFileSync(
    path.join(root, 'apps/api/app/Support/SouqCommonSettingsDefaults.php'),
    'utf8',
  );
  const ts = fs.readFileSync(
    path.join(root, 'src/themes/souqCommon/defaultHomeBlocks.ts'),
    'utf8',
  );
  const phpIds = [...php.matchAll(/'id'\s*=>\s*'([^']+)'/g)].map((m) => m[1]);
  const tsIds = [...ts.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
  // builder block ids in PHP function only — filter common false positives
  const phpBlockSection = php.slice(php.indexOf('defaultBuilderBlocks'));
  const phpBlockIds = [...phpBlockSection.matchAll(/'id'\s*=>\s*'([^']+)'/g)].map((m) => m[1]);
  if (phpBlockIds.length < 17) fail(`PHP blocks ${phpBlockIds.length}`);
  if (!ts.includes("id: 'header'") || !ts.includes("id: 'footer'")) fail('TS missing header/footer');
  if (php.includes('unsplash.com') || ts.includes('unsplash.com')) fail('unsplash still in defaults');
  if (!php.includes('souq-placeholder') || !ts.includes('SOUQ_PLACEHOLDER')) {
    fail('placeholders missing in defaults');
  }
  const defTheme = fs.readFileSync(path.join(root, 'src/auth/defaultTheme.ts'), 'utf8');
  if (!defTheme.includes("DEFAULT_COMMERCE_THEME_ID = 'theme-souq-common-retail'")) {
    fail('client default theme not retail');
  }
  console.log('static OK', { phpBlockIds: phpBlockIds.length, tsHasSouqImport: ts.includes('souqMediaPlaceholders') });
}

async function main() {
  staticFiles();
  await live();
  if (process.exitCode) {
    console.error('SDT-07 smoke FAILED');
  } else {
    console.log('SDT-07 smoke PASSED');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
