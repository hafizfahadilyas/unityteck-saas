<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$root = __DIR__;
$files = [
    'spa-bundle.php' => $root . '/spa-bundle.php',
    'assets/spa-bundle.php' => $root . '/assets/spa-bundle.php',
    'assets/vite-chunk-resolve.php' => $root . '/assets/vite-chunk-resolve.php',
    'assets/DynamicThemeRenderer-BXXW5LEB.js' => $root . '/assets/DynamicThemeRenderer-BXXW5LEB.js',
    'assets/themeSettingsStore-DEvlTXod.js' => $root . '/assets/themeSettingsStore-DEvlTXod.js',
    'assets/DynamicThemeRenderer-latest.js' => $root . '/assets/DynamicThemeRenderer-latest.js',
    'assets/.htaccess' => $root . '/assets/.htaccess',
];

$out = ['host' => $_SERVER['HTTP_HOST'] ?? '', 'root' => $root, 'files' => []];
foreach ($files as $label => $path) {
    $exists = is_file($path);
    $row = [
        'exists' => $exists,
        'size' => $exists ? filesize($path) : null,
        'mtime' => $exists ? gmdate('c', filemtime($path) ?: 0) : null,
    ];
    if ($exists && str_ends_with($path, '.php')) {
        $head = (string) file_get_contents($path, false, null, 0, 400);
        $row['has_c02'] = str_contains($head, 'c02-chunk-resolve-rewrite');
        $row['has_c01'] = str_contains($head, 'c01-chunk-3');
        $row['has_rewrite_fn'] = str_contains($head, 'souqRewriteViteChunkUrls') || str_contains((string) file_get_contents($path), 'souqRewriteViteChunkUrls');
    }
    if ($exists && str_ends_with($path, '.htaccess')) {
        $txt = (string) file_get_contents($path);
        $row['always_hashed'] = str_contains($txt, '-[A-Za-z0-9_-]{6,}\\.js');
    }
    $out['files'][$label] = $row;
}
echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
