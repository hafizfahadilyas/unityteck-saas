<?php
/**
 * Lifetime Vite hashed-chunk resolver (ALL stores / ALL hosts).
 *
 * Problem: cached HTML or partial FTP can request vendor-lucide-OLDHASH.js (404)
 * while vendor-lucide-NEWHASH.js exists — SPA freezes with red console forever.
 * Hostinger hCDN also poisons missing /assets/{Name}-{hash}.js with hard HTML 404
 * before Apache !-f rewrites run.
 *
 * Fix: missing /assets/{prefix}-{hash}.js → serve newest matching {prefix}-*.js
 * on disk; if none → stale-bundle-fallback.js (hard refresh once).
 * Served body rewrites nested ./Chunk-hash.js → this resolver (CDN-safe chain).
 *
 * GET /assets/vite-chunk-resolve.php?f=vendor-lucide-CMP1y3nf.js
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

$assetsDir = __DIR__;
$exact = $assetsDir . DIRECTORY_SEPARATOR . $f;

$souqRewriteViteChunkUrls = static function (string $js): string {
    $js = preg_replace_callback(
        '#((?:import\s*\(|from)\s*)(["\'])\./([A-Za-z0-9][A-Za-z0-9._-]*-[A-Za-z0-9_-]{6,}\.js)\2#',
        static function (array $m): string {
            return $m[1] . $m[2] . '/assets/vite-chunk-resolve.php?f=' . $m[3] . $m[2];
        },
        $js
    ) ?? $js;

    $js = preg_replace_callback(
        '#(["\'])(?:\./|/)?assets/([A-Za-z0-9][A-Za-z0-9._-]*-[A-Za-z0-9_-]{6,}\.js)\1#',
        static function (array $m): string {
            return $m[1] . '/assets/vite-chunk-resolve.php?f=' . $m[2] . $m[1];
        },
        $js
    ) ?? $js;

    return $js;
};

$serve = static function (string $path, string $label) use ($f, $souqRewriteViteChunkUrls): void {
    $raw = file_get_contents($path);
    if ($raw === false || strlen($raw) < 1) {
        http_response_code(404);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode(['error' => 'chunk_unreadable', 'f' => $f], JSON_UNESCAPED_SLASHES);
        exit;
    }
    // Do not rewrite the tiny stale-refresh bootstrap (keeps it tiny + stable).
    $body = str_contains($path, 'stale-bundle-fallback')
        ? $raw
        : $souqRewriteViteChunkUrls($raw);
    $mtime = (string) (filemtime($path) ?: time());
    $size = (string) strlen($body);
    header('Content-Type: application/javascript; charset=utf-8');
    header('Cache-Control: no-cache, no-store, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    header('Expires: 0');
    header('X-LiteSpeed-Cache-Control: no-cache');
    header('CDN-Cache-Control: no-store');
    header('Cloudflare-CDN-Cache-Control: no-store');
    header('Access-Control-Allow-Origin: *');
    header('X-Souq-Chunk-Resolve: ' . $label);
    header('X-Souq-Chunk-Requested: ' . $f);
    header('X-Souq-Chunk-Rewrite: 1');
    header('ETag: "' . md5('c02:' . $label . ':' . $mtime . ':' . $size) . '"');
    header('Content-Length: ' . $size);
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
    echo $body;
    exit;
};

if (is_file($exact) && filesize($exact) >= 1) {
    $serve($exact, 'exact');
}

// vendor-lucide-AbCdEfGh.js → prefix vendor-lucide
// StoreBlogManagement-AbCd.js → prefix StoreBlogManagement
$prefix = null;
if (preg_match('/^(.+)-[A-Za-z0-9_-]{6,}\.js$/', $f, $m)) {
    $prefix = $m[1];
}

if ($prefix !== null) {
    $latestAlias = $assetsDir . DIRECTORY_SEPARATOR . $prefix . '-latest.js';
    if (is_file($latestAlias) && filesize($latestAlias) >= 1) {
        $serve($latestAlias, 'latest:' . $prefix);
    }
}

if ($prefix !== null && is_dir($assetsDir)) {
    $best = null;
    $bestMtime = -1;
    foreach (scandir($assetsDir) ?: [] as $name) {
        if (!str_starts_with($name, $prefix . '-') || !str_ends_with($name, '.js')) {
            continue;
        }
        if (
            $name === $prefix . '-latest.js'
            || $name === 'index-latest-bundle.js'
            || str_contains($name, 'spa-bundle')
            || str_contains($name, 'vite-chunk-resolve')
        ) {
            continue;
        }
        $path = $assetsDir . DIRECTORY_SEPARATOR . $name;
        if (!is_file($path) || filesize($path) < 1) {
            continue;
        }
        $mt = (int) (filemtime($path) ?: 0);
        if ($mt >= $bestMtime) {
            $bestMtime = $mt;
            $best = $path;
        }
    }
    if ($best !== null) {
        $serve($best, 'prefix:' . $prefix);
    }
}

$fallback = $assetsDir . DIRECTORY_SEPARATOR . 'stale-bundle-fallback.js';
if (is_file($fallback) && filesize($fallback) >= 16) {
    $serve($fallback, 'stale-fallback');
}

http_response_code(404);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
echo json_encode([
    'error' => 'chunk_missing',
    'f' => $f,
    'prefix' => $prefix,
], JSON_UNESCAPED_SLASHES);
