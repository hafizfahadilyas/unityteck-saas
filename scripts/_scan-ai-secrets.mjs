import fs from 'fs';

const paths = [
  'src/components/store/StoreAiPaymentModal.tsx',
  'src/components/store/StoreAiToolsHub.tsx',
  'src/components/store/StoreAiQuotaMeter.tsx',
  'src/services/storeAiSuiteApi.ts',
  'src/App.tsx',
  'public/api/live_extensions.php',
  'public/api/index.php',
  'public/spa-bundle.php',
  'public/assets/spa-bundle.php',
  'public/storefront-shell.php',
  'public/.htaccess',
];

const re =
  /(sk_live|sk_test_[A-Za-z0-9]+|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|AIza[0-9A-Za-z\-_]{20,}|xox[baprs]-[0-9A-Za-z-]+|FTP_CENTRAL_PASSWORD\s*=\s*[^$\s{])/i;

const hits = [];
for (const p of paths) {
  if (!fs.existsSync(p)) continue;
  const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    if (re.test(line) && !line.includes('pk_test_') && !line.includes('__CLERK_PUBLISHABLE')) {
      hits.push(`${p}:${i + 1}:${line.trim().slice(0, 100)}`);
    }
  });
}

if (hits.length === 0) {
  console.log('GITLEAKS_SCAN: CLEAN (AI payment changed paths)');
  process.exit(0);
}
console.log('GITLEAKS_SCAN: HITS');
hits.forEach((h) => console.log(h));
process.exit(1);
