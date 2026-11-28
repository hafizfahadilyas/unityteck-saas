import * as ftp from 'basic-ftp';
import * as fs from 'fs';
import { Readable } from 'stream';
import dotenv from 'dotenv';
dotenv.config();

const diag = `<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$root = dirname(__DIR__);
$htmlFile = $root . '/index.html';
$shell = $root . '/storefront-shell.php';
$html = is_file($htmlFile) ? file_get_contents($htmlFile) : '';
preg_match_all('/href="([^"]*(?:vendor-lucide|vite-chunk)[^"]*)"/', $html, $m);
echo json_encode([
  'html_file' => $htmlFile,
  'html_realpath' => realpath($htmlFile) ?: null,
  'html_mtime' => is_file($htmlFile) ? filemtime($htmlFile) : null,
  'html_size' => is_file($htmlFile) ? filesize($htmlFile) : null,
  'shell_mtime' => is_file($shell) ? filemtime($shell) : null,
  'shell_has_resolve' => is_file($shell) && str_contains((string) file_get_contents($shell), 'vite-chunk-resolve'),
  'shell_ver' => is_file($shell) && str_contains((string) file_get_contents($shell), 'vendor-resolve-1'),
  'matches' => $m[1] ?? [],
], JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
`;

const targets = {
  flowers: {
    host: process.env.FTP_FLOWERS_HOST || process.env.FTP_HOST,
    user: process.env.FTP_FLOWERS_USER || process.env.FTP_USER,
    password: process.env.FTP_FLOWERS_PASSWORD || process.env.FTP_PASSWORD,
    url: 'https://giftshop-sa.com/api/_souq_index_diag.php',
  },
  central: {
    host: process.env.FTP_CENTRAL_HOST,
    user: process.env.FTP_CENTRAL_USER,
    password: process.env.FTP_CENTRAL_PASSWORD,
    url: 'https://mieraf-ksa.com/api/_souq_index_diag.php',
  },
};

async function open(cfg) {
  const c = new ftp.Client(60000);
  try {
    await c.access({ ...cfg, secure: true, secureOptions: { rejectUnauthorized: false } });
    return c;
  } catch {
    c.close();
    const p = new ftp.Client(60000);
    await p.access({ ...cfg, secure: false });
    return p;
  }
}

for (const [name, cfg] of Object.entries(targets)) {
  const c = await open(cfg);
  try {
    await c.cd('/public_html/api');
    await c.uploadFrom(Readable.from(Buffer.from(diag, 'utf8')), '_souq_index_diag.php');
    console.log('uploaded', name);
  } finally {
    c.close();
  }
  const res = await fetch(cfg.url + '?t=' + Date.now());
  const text = await res.text();
  console.log(name, 'HTTP', res.status);
  console.log(text.slice(0, 1200));
}
