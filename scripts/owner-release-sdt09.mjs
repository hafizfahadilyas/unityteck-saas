#!/usr/bin/env node
/**
 * Owner Fahad — short release helper (SDT-09 / locked packs)
 *
 * Agent NEVER runs deploy or git push. Owner runs this, then copies commands.
 * After Owner says "ho gaya" → agent ONLY live-verifies (health / URLs).
 *
 *   node scripts/owner-release-sdt09.mjs           # status + copy-paste commands
 *   node scripts/owner-release-sdt09.mjs --gate    # + souq predeploy smoke
 *   npm run owner:sdt09
 *   npm run owner:sdt09:gate
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wantGate = process.argv.includes('--gate');

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    cwd: root,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    ...opts,
  });
  const stdout = String(r.stdout || '').trim();
  const stderr = String(r.stderr || '').trim();
  return {
    ok: (r.status ?? 1) === 0,
    out: stdout,
    err: stderr,
    // Prefer stdout; append stderr only when stdout empty (real errors)
    combined: stdout || stderr,
    status: r.status ?? 1,
  };
}

console.log('');
console.log('══════════════════════════════════════════════');
console.log(' Owner release · SDT-09-08 (agent = NO deploy/push)');
console.log('══════════════════════════════════════════════');
console.log('');

const status = run('git', ['status', '-sb']);
console.log('— git status —');
console.log(status.combined || '(empty)');
console.log('');

const diffNames = run('git', ['diff', '--name-only', 'HEAD']);
const untracked = run('git', ['ls-files', '--others', '--exclude-standard']);
const changed = [
  ...new Set(
    `${diffNames.out}\n${untracked.out}`
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean),
  ),
];

const focus = changed.filter((f) =>
  /MeccaGiftsThemeView|SouqDetailedProducts|SouqProductTabs|owner-fahad-locked|docs\/4[125]|AGENTS\.md|SouqTopBar|topBarConfig/i.test(
    f,
  ),
);
console.log('— focus files (this slice) —');
if (focus.length === 0) console.log('(none matched — see full status above)');
else focus.forEach((f) => console.log(`  • ${f}`));
console.log('');

if (wantGate) {
  console.log('— gate: health + souq smoke (read-only) —');
  const health = run('curl.exe', ['-s', 'https://mieraf-ksa.com/api/health']);
  console.log((health.combined || '').slice(0, 220) || '(no health body)');
  const smokePath = path.join(root, 'scripts', 'smoke-predeploy-souq-default.mjs');
  if (existsSync(smokePath)) {
    const smoke = run('node', [smokePath], { stdio: 'inherit' });
    console.log(smoke.ok ? 'smoke: OK' : `smoke: FAIL (exit ${smoke.status})`);
  } else {
    console.log('smoke script missing — skip');
  }
  console.log('');
}

const commitMsg =
  'feat(souq): SDT-09-08 detailed/custom product showcase + Owner Fahad lifetime lock';

console.log('────────── OWNER STEPS (aap chalao) ──────────');
console.log('');
console.log('1) GitHub push (commit pehle):');
console.log('   git add -A');
console.log(`   git commit -m "${commitMsg}"`);
console.log('   git push origin HEAD');
console.log('');
console.log('2) Hostinger deploy — BOTH hosts (flowers + central):');
console.log('   npm run deploy:fast');
console.log('   # ya alag: npm run deploy:fast:flowers && npm run deploy:fast:central');
console.log('');
console.log('3) Live check:');
console.log('   https://giftshop-sa.com/api/health');
console.log('   https://mieraf-ksa.com/api/health');
console.log('   https://souq-default.mieraf-ksa.com/');
console.log('');
console.log('LOCK: DONE packs mat chheṛna · owner-fahad-locked-done-surfaces.mdc');
console.log('FLOW: Owner push+deploy → bole "ho gaya" → agent live check only');
console.log('      (rule: owner-fahad-deploy-push-verify.mdc)');
console.log('');
process.exit(0);
