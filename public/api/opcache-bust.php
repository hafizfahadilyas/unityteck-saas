<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$files = [
    __DIR__ . '/index.php',
    __DIR__ . '/router.php',
    __DIR__ . '/live_extensions.php',
    __DIR__ . '/commerce.php',
    __DIR__ . '/blog_store_settings.php',
    __DIR__ . '/spa_chunk.php',
    __DIR__ . '/opcache-bust.php',
    dirname(__DIR__) . '/spa-bundle.php',
    dirname(__DIR__) . '/assets/spa-bundle.php',
    dirname(__DIR__) . '/assets/vite-chunk-resolve.php',
    dirname(__DIR__) . '/storefront-shell.php',
];

$out = ['ok' => true, 'invalidated' => [], 'opcache' => function_exists('opcache_invalidate')];
if (function_exists('opcache_invalidate')) {
    foreach ($files as $f) {
        if (is_file($f)) {
            $out['invalidated'][$f] = opcache_invalidate($f, true);
        }
    }
}
if (function_exists('opcache_reset')) {
    $out['reset'] = opcache_reset();
}
echo json_encode($out, JSON_UNESCAPED_UNICODE);
