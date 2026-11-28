<?php
declare(strict_types=1);
$htmlFile = $argv[1] ?? 'tmp-live-index-central.html';
$html = file_get_contents($htmlFile);
if ($html === false) {
    fwrite(STDERR, "missing $htmlFile\n");
    exit(1);
}
$esc = static function (string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
};
$buildStamp = 'TESTSTAMP';
$html2 = preg_replace_callback(
    '/\b(src|href)=["\'](\/assets\/[^"\']+)["\']/i',
    static function (array $m) use ($esc, $buildStamp): string {
        $url = $m[2];
        $base = preg_replace('/\?.*$/', '', $url) ?? $url;
        echo "MATCH url=$url base=$base\n";
        if (preg_match('#^/assets/(vendor-[A-Za-z0-9._-]+\.js)$#', $base, $vm)) {
            echo "  → RESOLVE {$vm[1]}\n";
            return $m[1] . '="/assets/vite-chunk-resolve.php?f=' . $esc($vm[1]) . '&v=' . $esc($buildStamp) . '"';
        }
        echo "  → plain\n";
        return $m[1] . '="' . $base . '?v=' . $esc($buildStamp) . '"';
    },
    $html
) ?? $html;
echo str_contains($html2, 'vite-chunk-resolve') ? "RESULT: HAS RESOLVE\n" : "RESULT: NO RESOLVE\n";
if (preg_match('/href="([^"]*vendor-lucide[^"]*)"/', $html2, $mm)) {
    echo "lucide href: {$mm[1]}\n";
}
