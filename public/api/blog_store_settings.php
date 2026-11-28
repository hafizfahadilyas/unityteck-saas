<?php
/**
 * MySQL-live blog API via store_settings.settings JSON
 * (parity with Laravel BlogController — avoids SQLite-only blog_articles table 500s).
 */
declare(strict_types=1);

function souq_blog_settings_payload(PDO $pdo, string $storeId): array
{
    $payload = [
        'blog_articles' => [],
        'blog_post_settings' => [
            'layout' => 'Large Image + Excerpt',
            'articles_per_page' => 10,
            'order_by' => 'Latest',
            'sort_order' => 'Descending',
        ],
        'blog_seo_settings' => [
            'enabled' => false,
            'meta_title' => '',
            'meta_description' => '',
            'focus_keyword' => '',
        ],
        'featured_article_id' => null,
        'article_commerce_tools' => [],
    ];
    if (!function_exists('souq_table_exists') || !souq_table_exists($pdo, 'store_settings')) {
        return $payload;
    }
    if (function_exists('souq_table_has_column') && !souq_table_has_column($pdo, 'store_settings', 'settings')) {
        return $payload;
    }
    try {
        $st = $pdo->prepare('SELECT settings FROM store_settings WHERE store_id = ? LIMIT 1');
        $st->execute([$storeId]);
        $raw = $st->fetchColumn();
        $settings = is_string($raw) ? (json_decode($raw, true) ?: []) : (is_array($raw) ? $raw : []);
        if (!is_array($settings)) {
            return $payload;
        }
        foreach (array_keys($payload) as $key) {
            if (array_key_exists($key, $settings)) {
                $payload[$key] = $settings[$key];
            }
        }
        if (!is_array($payload['blog_articles'])) {
            $payload['blog_articles'] = [];
        }
        if (!is_array($payload['article_commerce_tools'])) {
            $payload['article_commerce_tools'] = [];
        }
    } catch (Throwable $e) {
        // empty
    }
    return $payload;
}

function souq_blog_settings_persist(PDO $pdo, string $storeId, array $blogKeys): void
{
    if (!function_exists('souq_table_exists') || !souq_table_exists($pdo, 'store_settings')) {
        throw new RuntimeException('store_settings table unavailable');
    }
    $st = $pdo->prepare('SELECT id, settings FROM store_settings WHERE store_id = ? LIMIT 1');
    $st->execute([$storeId]);
    $row = $st->fetch(PDO::FETCH_ASSOC) ?: null;
    $current = [];
    if ($row && isset($row['settings'])) {
        $decoded = is_string($row['settings']) ? json_decode($row['settings'], true) : $row['settings'];
        $current = is_array($decoded) ? $decoded : [];
    }
    $merged = array_merge($current, $blogKeys);
    $json = json_encode($merged, JSON_UNESCAPED_UNICODE);
    $now = date('Y-m-d H:i:s');
    if ($row && !empty($row['id'])) {
        $up = $pdo->prepare('UPDATE store_settings SET settings = ?, updated_at = ? WHERE id = ?');
        $up->execute([$json, $now, $row['id']]);
        return;
    }
    $id = 'sst-' . substr(md5($storeId . microtime(true)), 0, 12);
    $ins = $pdo->prepare('INSERT INTO store_settings (id, store_id, settings, created_at, updated_at) VALUES (?, ?, ?, ?, ?)');
    $ins->execute([$id, $storeId, $json, $now, $now]);
}

function souq_blog_normalize_article(array $article, string $storeId): array
{
    $author = $article['author'] ?? ['name' => '', 'avatar' => '', 'role' => ''];
    if (!is_array($author)) {
        $author = ['name' => (string) $author, 'avatar' => '', 'role' => ''];
    }
    $seo = $article['seo'] ?? [];
    if (!is_array($seo)) {
        $seo = [];
    }
    return [
        'id' => (string) ($article['id'] ?? ''),
        'store_id' => (string) ($article['store_id'] ?? $storeId),
        'storeId' => (string) ($article['store_id'] ?? $storeId),
        'title' => (string) ($article['title'] ?? ''),
        'slug' => (string) ($article['slug'] ?? ''),
        'excerpt' => (string) ($article['excerpt'] ?? ''),
        'content' => (string) ($article['content'] ?? ''),
        'category' => (string) ($article['category'] ?? ''),
        'author' => [
            'name' => (string) ($author['name'] ?? ''),
            'avatar' => (string) ($author['avatar'] ?? ''),
            'role' => (string) ($author['role'] ?? ''),
        ],
        'status' => (string) ($article['status'] ?? 'draft'),
        'views' => (int) ($article['views'] ?? 0),
        'comments' => (int) ($article['comments'] ?? 0),
        'published_at' => (string) ($article['published_at'] ?? ''),
        'updated_at' => (string) ($article['updated_at'] ?? ''),
        'thumbnail' => (string) ($article['thumbnail'] ?? $article['image'] ?? ''),
        'featured' => (bool) ($article['featured'] ?? false),
        'seo' => $seo,
    ];
}

function souq_blog_metrics(array $articles): array
{
    $published = 0;
    $drafts = 0;
    $views = 0;
    $comments = 0;
    foreach ($articles as $a) {
        if (($a['status'] ?? '') === 'published') {
            $published++;
        } else {
            $drafts++;
        }
        $views += (int) ($a['views'] ?? 0);
        $comments += (int) ($a['comments'] ?? 0);
    }
    return [
        'total_articles' => count($articles),
        'total_views' => $views,
        'total_comments' => $comments,
        'published' => $published,
        'drafts' => $drafts,
        'weekly_articles_growth' => '0',
        'weekly_views_growth' => '0%',
        'weekly_comments_growth' => '0%',
    ];
}

function souq_blog_slugify(string $title, string $fallbackId = ''): string
{
    $slug = strtolower(trim($title));
    // Keep Latin slug when possible; Arabic-only titles fall back to id (SEO-safe).
    $slug = preg_replace('/[^a-z0-9_-]+/', '-', $slug) ?: '';
    $slug = trim((string) $slug, '-');
    if ($slug === '' || $slug === 'article') {
        $slug = $fallbackId !== '' ? preg_replace('/[^a-z0-9_-]+/', '-', strtolower($fallbackId)) : ('post-' . substr(md5($title . microtime(true)), 0, 8));
    }
    return trim((string) $slug, '-') ?: ('post-' . substr(md5($title), 0, 8));
}

/**
 * @return bool true if request handled (caller must exit)
 */
function souq_blog_dispatch_store_settings(
    PDO $pdo,
    string $uri,
    string $method,
    array $inputData,
    string $fallbackStoreId = ''
): bool {
    try {
        // Bulk
        if (preg_match('#^/stores/([^/]+)/blog/articles/bulk$#', $uri, $m) && $method === 'POST') {
            $storeId = $m[1];
            $payload = souq_blog_settings_payload($pdo, $storeId);
            $articles = is_array($payload['blog_articles']) ? $payload['blog_articles'] : [];
            $action = (string) ($inputData['action'] ?? '');
            $ids = $inputData['ids'] ?? [];
            if (!is_array($ids)) {
                $ids = [];
            }
            $idSet = array_fill_keys(array_map('strval', $ids), true);
            if ($action === 'delete') {
                $articles = array_values(array_filter($articles, static function ($a) use ($idSet) {
                    return !isset($idSet[(string) ($a['id'] ?? '')]);
                }));
            } elseif ($action === 'publish' || $action === 'draft') {
                foreach ($articles as &$a) {
                    if (isset($idSet[(string) ($a['id'] ?? '')])) {
                        $a['status'] = $action === 'publish' ? 'published' : 'draft';
                        $a['updated_at'] = date('Y-m-d H:i:s');
                    }
                }
                unset($a);
            }
            $payload['blog_articles'] = $articles;
            souq_blog_settings_persist($pdo, $storeId, [
                'blog_articles' => $articles,
                'featured_article_id' => $payload['featured_article_id'] ?? null,
            ]);
            echo json_encode(['success' => true, 'count' => count($ids), 'message' => 'Bulk action completed']);
            return true;
        }

        // Commerce tools
        if (preg_match('#^/stores/([^/]+)/blog/commerce-tools/([^/]+)$#', $uri, $m)) {
            $storeId = $m[1];
            $articleId = $m[2];
            $payload = souq_blog_settings_payload($pdo, $storeId);
            $toolsMap = is_array($payload['article_commerce_tools'] ?? null) ? $payload['article_commerce_tools'] : [];
            if (in_array($method, ['PUT', 'POST', 'PATCH'], true)) {
                $config = $inputData['config'] ?? $inputData;
                if (!is_array($config)) {
                    $config = ['article_id' => $articleId];
                }
                $config['article_id'] = $articleId;
                $toolsMap[$articleId] = $config;
                souq_blog_settings_persist($pdo, $storeId, ['article_commerce_tools' => $toolsMap]);
                echo json_encode(['success' => true, 'data' => $config, 'message' => 'Article commerce tools configuration saved successfully.']);
                return true;
            }
            $data = $toolsMap[$articleId] ?? ['article_id' => $articleId];
            echo json_encode(['success' => true, 'data' => $data, 'article_id' => $articleId]);
            return true;
        }

        // Settings
        if (preg_match('#^/stores/([^/]+)/blog/settings$#', $uri, $m)) {
            $storeId = $m[1];
            $payload = souq_blog_settings_payload($pdo, $storeId);
            if (in_array($method, ['PUT', 'POST', 'PATCH'], true)) {
                $keys = [];
                if (isset($inputData['post_settings']) && is_array($inputData['post_settings'])) {
                    $keys['blog_post_settings'] = $inputData['post_settings'];
                }
                if (isset($inputData['seo_settings']) && is_array($inputData['seo_settings'])) {
                    $keys['blog_seo_settings'] = $inputData['seo_settings'];
                }
                if (array_key_exists('featured_article_id', $inputData)) {
                    $keys['featured_article_id'] = $inputData['featured_article_id'];
                }
                if ($keys !== []) {
                    souq_blog_settings_persist($pdo, $storeId, $keys);
                    $payload = souq_blog_settings_payload($pdo, $storeId);
                }
            }
            echo json_encode([
                'success' => true,
                'post_settings' => $payload['blog_post_settings'],
                'seo_settings' => $payload['blog_seo_settings'],
                'featured_article_id' => $payload['featured_article_id'],
            ]);
            return true;
        }

        // Single article
        if (preg_match('#^/stores/([^/]+)/blog/articles/([^/]+)$#', $uri, $m)) {
            $storeId = $m[1];
            $articleId = $m[2];
            $payload = souq_blog_settings_payload($pdo, $storeId);
            $articles = is_array($payload['blog_articles']) ? $payload['blog_articles'] : [];

            if ($method === 'GET') {
                foreach ($articles as $a) {
                    if ((string) ($a['id'] ?? '') === $articleId) {
                        echo json_encode(['success' => true, 'data' => souq_blog_normalize_article($a, $storeId)]);
                        return true;
                    }
                }
                http_response_code(404);
                echo json_encode(['message' => 'Article not found']);
                return true;
            }

            if ($method === 'DELETE') {
                $articles = array_values(array_filter($articles, static function ($a) use ($articleId) {
                    return (string) ($a['id'] ?? '') !== $articleId;
                }));
                if (($payload['featured_article_id'] ?? null) === $articleId) {
                    $payload['featured_article_id'] = $articles[0]['id'] ?? null;
                }
                souq_blog_settings_persist($pdo, $storeId, [
                    'blog_articles' => $articles,
                    'featured_article_id' => $payload['featured_article_id'],
                ]);
                echo json_encode(['success' => true, 'message' => 'Article deleted successfully.']);
                return true;
            }

            if (in_array($method, ['PUT', 'PATCH', 'POST'], true)) {
                $found = false;
                foreach ($articles as &$a) {
                    if ((string) ($a['id'] ?? '') !== $articleId) {
                        continue;
                    }
                    $found = true;
                    if (isset($inputData['title'])) {
                        $a['title'] = (string) $inputData['title'];
                        $a['slug'] = souq_blog_slugify((string) $inputData['title'], $articleId);
                    }
                    if (array_key_exists('excerpt', $inputData)) {
                        $a['excerpt'] = (string) $inputData['excerpt'];
                    }
                    if (array_key_exists('content', $inputData)) {
                        $a['content'] = (string) $inputData['content'];
                    }
                    if (isset($inputData['category'])) {
                        $a['category'] = (string) $inputData['category'];
                    }
                    if (isset($inputData['status'])) {
                        $a['status'] = (string) $inputData['status'];
                    }
                    if (array_key_exists('thumbnail', $inputData)) {
                        $a['thumbnail'] = (string) $inputData['thumbnail'];
                    }
                    if (array_key_exists('featured', $inputData)) {
                        $a['featured'] = (bool) $inputData['featured'];
                    }
                    if (!empty($inputData['author_name']) || isset($inputData['author'])) {
                        $prev = is_array($a['author'] ?? null) ? $a['author'] : [];
                        $a['author'] = [
                            'name' => (string) ($inputData['author_name'] ?? $inputData['author']['name'] ?? ($prev['name'] ?? '')),
                            'avatar' => (string) ($inputData['author_avatar'] ?? $inputData['author']['avatar'] ?? ($prev['avatar'] ?? '')),
                            'role' => (string) ($prev['role'] ?? 'Store Staff'),
                        ];
                    }
                    $seo = is_array($a['seo'] ?? null) ? $a['seo'] : [];
                    if (isset($inputData['meta_title'])) {
                        $seo['meta_title'] = (string) $inputData['meta_title'];
                    }
                    if (isset($inputData['meta_description'])) {
                        $seo['meta_description'] = (string) $inputData['meta_description'];
                    }
                    if (isset($inputData['focus_keyword'])) {
                        $seo['focus_keyword'] = (string) $inputData['focus_keyword'];
                    }
                    $a['seo'] = $seo;
                    $a['updated_at'] = date('Y-m-d H:i:s');
                    break;
                }
                unset($a);
                if (!$found) {
                    http_response_code(404);
                    echo json_encode(['message' => 'Article not found']);
                    return true;
                }
                if (!empty($inputData['featured'])) {
                    $payload['featured_article_id'] = $articleId;
                }
                souq_blog_settings_persist($pdo, $storeId, [
                    'blog_articles' => $articles,
                    'featured_article_id' => $payload['featured_article_id'] ?? null,
                ]);
                $updated = null;
                foreach ($articles as $a) {
                    if ((string) ($a['id'] ?? '') === $articleId) {
                        $updated = souq_blog_normalize_article($a, $storeId);
                        break;
                    }
                }
                echo json_encode(['success' => true, 'data' => $updated, 'message' => 'Article updated successfully.']);
                return true;
            }
        }

        // List / create
        if (preg_match('#^/stores/([^/]+)/blog/articles$#', $uri, $m) || $uri === '/blog/articles') {
            $storeId = !empty($m[1]) ? $m[1] : $fallbackStoreId;
            if ($storeId === '') {
                http_response_code(422);
                echo json_encode(['message' => 'store_id required']);
                return true;
            }
            $payload = souq_blog_settings_payload($pdo, $storeId);
            $articles = is_array($payload['blog_articles']) ? $payload['blog_articles'] : [];

            if ($method === 'POST') {
                $title = trim((string) ($inputData['title'] ?? ''));
                if ($title === '') {
                    http_response_code(422);
                    echo json_encode(['message' => 'title is required']);
                    return true;
                }
                $newId = 'art-' . substr(md5(uniqid((string) mt_rand(), true)), 0, 8);
                $now = date('Y-m-d H:i:s');
                $newArticle = [
                    'id' => $newId,
                    'store_id' => $storeId,
                    'title' => $title,
                    'slug' => souq_blog_slugify($title, $newId),
                    'excerpt' => (string) ($inputData['excerpt'] ?? ''),
                    'content' => (string) ($inputData['content'] ?? ''),
                    'category' => (string) ($inputData['category'] ?? 'General'),
                    'author' => [
                        'name' => (string) ($inputData['author_name'] ?? 'Admin'),
                        'avatar' => (string) ($inputData['author_avatar'] ?? ''),
                        'role' => 'Store Staff',
                    ],
                    'status' => (string) ($inputData['status'] ?? 'draft'),
                    'views' => 0,
                    'comments' => 0,
                    'published_at' => $now,
                    'updated_at' => $now,
                    'thumbnail' => (string) ($inputData['thumbnail'] ?? ''),
                    'featured' => !empty($inputData['featured']),
                    'seo' => [
                        'meta_title' => (string) ($inputData['meta_title'] ?? $title),
                        'meta_description' => (string) ($inputData['meta_description'] ?? ($inputData['excerpt'] ?? '')),
                        'focus_keyword' => (string) ($inputData['focus_keyword'] ?? ''),
                    ],
                ];
                array_unshift($articles, $newArticle);
                $featuredId = $payload['featured_article_id'] ?? null;
                if (!empty($inputData['featured'])) {
                    $featuredId = $newId;
                }
                souq_blog_settings_persist($pdo, $storeId, [
                    'blog_articles' => $articles,
                    'featured_article_id' => $featuredId,
                ]);
                echo json_encode([
                    'success' => true,
                    'data' => souq_blog_normalize_article($newArticle, $storeId),
                    'message' => 'Article created successfully.',
                ]);
                return true;
            }

            // GET list + filters
            $q = trim((string) ($_GET['q'] ?? ''));
            $cat = trim((string) ($_GET['category'] ?? ''));
            $status = trim((string) ($_GET['status'] ?? ''));
            $filtered = [];
            foreach ($articles as $a) {
                $norm = souq_blog_normalize_article(is_array($a) ? $a : [], $storeId);
                if ($q !== '') {
                    $hay = strtolower($norm['title'] . ' ' . $norm['excerpt'] . ' ' . $norm['category'] . ' ' . $norm['content']);
                    if (!str_contains($hay, strtolower($q))) {
                        continue;
                    }
                }
                if ($cat !== '' && strcasecmp($cat, 'All') !== 0 && strcasecmp($cat, 'All Categories') !== 0) {
                    if (strcasecmp($norm['category'], $cat) !== 0) {
                        continue;
                    }
                }
                if ($status !== '' && strcasecmp($status, 'All') !== 0 && strcasecmp($status, 'All Statuses') !== 0) {
                    if (strcasecmp($norm['status'], $status) !== 0) {
                        continue;
                    }
                }
                $filtered[] = $norm;
            }

            $featured = null;
            $featuredId = $payload['featured_article_id'] ?? null;
            foreach ($filtered as $a) {
                if ($featuredId && $a['id'] === $featuredId) {
                    $featured = $a;
                    break;
                }
                if (!$featured && !empty($a['featured'])) {
                    $featured = $a;
                }
            }
            if (!$featured && isset($filtered[0])) {
                $featured = $filtered[0];
            }

            echo json_encode([
                'success' => true,
                'data' => $filtered,
                'metrics' => souq_blog_metrics($filtered),
                'featured_article' => $featured,
                'post_settings' => $payload['blog_post_settings'],
                'seo_settings' => $payload['blog_seo_settings'],
                'store_id' => $storeId,
            ]);
            return true;
        }
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Blog API error',
            'error' => $e->getMessage(),
        ]);
        return true;
    }

    return false;
}
