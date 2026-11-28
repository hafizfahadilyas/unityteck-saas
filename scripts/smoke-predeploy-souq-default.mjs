/**
 * Pre-deploy gate for Souq default theme pack (read-only live + local files).
 * Exit 0 = code/MySQL ready; prints BLOCKERS that need deploy or human pixel pass.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const blockers = [];
const ok = [];

function mustExist(rel) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) blockers.push(`missing file ${rel}`);
  else ok.push(`file ${rel}`);
}

async function main() {
  mustExist('public/images/souq-placeholder-hero.svg');
  mustExist('public/images/souq-placeholder-media.svg');
  mustExist('public/images/souq-placeholder-product.svg');
  mustExist('public/images/souq-placeholder-category.svg');
  mustExist('public/images/souq-placeholder-video.svg');
  mustExist('public/images/souq-placeholder-banner.svg');
  mustExist('public/images/souq-placeholder-blog.svg');
  mustExist('src/themes/souqCommon/souqSettingsBridge.ts');
  mustExist('src/themes/souqCommon/souqSectionStyleVariants.tsx');
  mustExist('src/themes/souqCommon/defaultHomeBlocks.ts');
  mustExist('apps/api/app/Support/SouqCommonSettingsDefaults.php');

  const base = 'https://mieraf-ksa.com';
  const [health, theme, products, resolve, ph] = await Promise.all([
    fetch(`${base}/api/health`).then((r) => r.json()),
    fetch(`${base}/api/storefront/theme?store_id=store-souq-default`).then((r) => r.json()),
    fetch(`${base}/api/products?store_id=store-souq-default&per_page=4`).then((r) => r.json()),
    fetch(`${base}/api/storefront/resolve-domain?domain=souq-default.mieraf-ksa.com`).then((r) =>
      r.json(),
    ),
    fetch(`${base}/images/souq-placeholder-hero.svg`).then((r) => r.status),
  ]);

  if (health.database !== 'active_live_mysql') blockers.push(`health ${health.database}`);
  else ok.push('health mysql');

  if (theme.theme?.id !== 'theme-souq-common-retail') {
    blockers.push(`theme ${theme.theme?.id}`);
  } else ok.push('theme retail');

  const blocks = theme.theme?.settings?.builder?.published_blocks || [];
  if (blocks.length < 21) blockers.push(`blocks ${blocks.length}`);
  else ok.push(`${blocks.length} live blocks (code pack is 23 after SDT-09; live updates after apply-sdt08 + deploy)`);

  const tsBlocks = fs.readFileSync(path.join(root, 'src/themes/souqCommon/defaultHomeBlocks.ts'), 'utf8');
  if (!tsBlocks.includes('SOUQ_DEFAULT_HOME_BLOCK_COUNT = 23')) {
    blockers.push('local defaultHomeBlocks count is not 23');
  } else ok.push('local pack 23 blocks');

  if (JSON.stringify(theme).includes('unsplash')) blockers.push('theme JSON has unsplash');
  else ok.push('theme no unsplash');

  if (resolve.active_theme_id !== 'theme-souq-common-retail') {
    blockers.push(`resolve theme ${resolve.active_theme_id}`);
  } else ok.push('resolve retail');

  const imgs = (products.data || []).map((p) => p.image_url || p.image);
  if (imgs.some((u) => String(u).includes('unsplash'))) blockers.push('product unsplash');
  else ok.push('products placeholders/paths clean');

  if (ph !== 200) {
    blockers.push(
      `LIVE placeholder SVG HTTP ${ph} — needs deploy:fast:central (public/images/souq-placeholder-*.svg)`,
    );
  } else ok.push('placeholder SVG live');

  console.log(JSON.stringify({ ok, blockers }, null, 2));
  if (blockers.length) {
    console.log('\nPRE-DEPLOY: NOT CLEAR — fix blockers / deploy assets then re-run');
    process.exitCode = 1;
  } else {
    console.log('\nPRE-DEPLOY: LIVE+CODE CLEAR — still do human pixel UI pass, then ask deploy if needed');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
