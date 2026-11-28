<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$files = [
    __DIR__ . '/api/index.php',
    __DIR__ . '/api/router.php',
    __DIR__ . '/api/live_extensions.php',
    __DIR__ . '/api/live_extensions_r2.php',
    __DIR__ . '/api/commerce.php',
];

$out = ['ok' => true, 'opcache' => function_exists('opcache_invalidate')];
if (function_exists('opcache_invalidate')) {
    foreach ($files as $f) {
        if (is_file($f)) {
            $out['invalidated'][basename($f)] = opcache_invalidate($f, true);
        }
    }
}
if (function_exists('opcache_reset')) {
    $out['reset'] = opcache_reset();
}
echo json_encode($out, JSON_UNESCAPED_UNICODE);