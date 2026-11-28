<?php
/**
 * Serve a Vite lazy chunk from disk with no-store headers.
 * Hostinger hCDN often 404s brand-new hashed /assets/*.js until edge catch-up;
 * PHP bypass keeps admin tabs (Blog / Customizer) open after hot upload.
 *
 * Usage: /assets/lazy-chunk.php?f=StoreBlogManagement-xxxxx.js
 */
declare(strict_types=1);

$f = basename((string) ($_GET['f'] ?? ''));
if ($f === '' || !preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]*\.js$/', $f)) {
    http_response_code(400);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'bad chunk';
    exit;
}

$path = __DIR__ . DIRECTORY_SEPARATOR . $f;
if (!is_file($path) || filesize($path) < 1) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'chunk missing';
    exit;
}

header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');
header('X-LiteSpeed-Cache-Control: no-cache');
header('CDN-Cache-Control: no-store');
header('Cloudflare-CDN-Cache-Control: no-store');
header('Surrogate-Control: no-store');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, HEAD, OPTIONS');
header('X-Content-Type-Options: nosniff');
header('ETag: W/"' . sha1($f . (string) filemtime($path) . (string) filesize($path)) . '"');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

readfile($path);
