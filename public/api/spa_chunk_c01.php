<?php
/**
 * Serve Vite lazy chunks via /api (bypasses hCDN 404 + stale spa-bundle edge cache).
 * GET /api/spa_chunk.php?f=StoreBlogManagement-xxxxx.js
 */
declare(strict_types=1);

$f = basename((string) ($_GET['f'] ?? ''));
if ($f === '' || !preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]*\.js$/', $f)) {
    http_response_code(400);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    echo 'bad chunk';
    exit;
}

// Prefer api/chunks (open_basedir-safe on some Hostinger nodes), then ../assets.
$candidates = [
    __DIR__ . DIRECTORY_SEPARATOR . 'chunks' . DIRECTORY_SEPARATOR . $f,
    dirname(__DIR__) . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . $f,
];
$path = null;
foreach ($candidates as $try) {
    if (is_file($try) && filesize($try) >= 1) {
        $path = $try;
        break;
    }
}
if ($path === null) {
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    $sample = [];
    $chunkDir = __DIR__ . DIRECTORY_SEPARATOR . 'chunks';
    if (is_dir($chunkDir)) {
        foreach (scandir($chunkDir) ?: [] as $name) {
            if (str_starts_with($name, 'StoreBlogManagement-')) {
                $sample[] = $name;
            }
            if (count($sample) >= 8) {
                break;
            }
        }
    }
    echo json_encode([
        'error' => 'chunk_missing',
        'f' => $f,
        'tried' => $candidates,
        'chunks_dir_ok' => is_dir($chunkDir),
        'blog_samples' => $sample,
    ], JSON_UNESCAPED_SLASHES);
    exit;
}

$mtime = (string) (filemtime($path) ?: time());
$size = (string) filesize($path);

header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');
header('X-LiteSpeed-Cache-Control: no-cache');
header('CDN-Cache-Control: no-store');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, HEAD, OPTIONS');
header('X-Souq-Api-Chunk: ' . $f);
header('ETag: "' . md5($f . ':' . $mtime . ':' . $size) . '"');
header('Content-Length: ' . $size);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

readfile($path);
