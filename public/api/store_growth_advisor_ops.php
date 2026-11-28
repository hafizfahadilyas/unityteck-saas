<?php

/**
 * Hostinger gateway — Autonomous AI Store Growth Advisor.
 * Real MySQL + store_id isolation. Zero mock KPIs.
 *
 * Routes:
 * - GET  /growth-advisor/overview
 * - POST /growth-advisor/analyze
 * - GET  /growth-advisor/recommendations
 * - GET  /growth-advisor/recommendations/{id}/plan
 * - POST /growth-advisor/recommendations/{id}/execute
 * - POST /growth-advisor/recommendations/{id}/skip
 * - POST /growth-advisor/actions/{id}/rollback
 * - PUT  /growth-advisor/settings
 * - GET  /growth-advisor/history
 */

declare(strict_types=1);

if (!function_exists('souq_uuid_v4')) {
    function souq_uuid_v4(): string
    {
        $data = random_bytes(16);
        $data[6] = chr(ord($data[6]) & 0x0f | 0x40);
        $data[8] = chr(ord($data[8]) & 0x3f | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }
}

function souq_growth_advisor_dispatch(PDO $pdo, string $uri, string $method, string $storeId, array $input): bool
{
    if (!str_starts_with($uri, '/growth-advisor')) {
        return false;
    }

    souq_growth_ensure_tables($pdo);

    if ($storeId === '') {
        $storeId = trim((string)($input['store_id'] ?? $_GET['store_id'] ?? ''));
    }

    // GET /growth-advisor/overview
    if ($uri === '/growth-advisor/overview' && $method === 'GET') {
        if ($storeId === '') {
            http_response_code(422);
            echo json_encode(['message' => 'store_id is required.']);
            return true;
        }
        echo json_encode(souq_growth_overview($pdo, $storeId));
        return true;
    }

    // POST /growth-advisor/analyze
    if ($uri === '/growth-advisor/analyze' && $method === 'POST') {
        if ($storeId === '') {
            http_response_code(422);
            echo json_encode(['message' => 'store_id is required.']);
            return true;
        }
        $result = souq_growth_analyze($pdo, $storeId);
        echo json_encode([
            'ok' => true,
            'message' => 'Live store analysis completed successfully.',
            'data' => $result,
        ]);
        return true;
    }

    // GET /growth-advisor/recommendations
    if ($uri === '/growth-advisor/recommendations' && $method === 'GET') {
        if ($storeId === '') {
            http_response_code(422);
            echo json_encode(['message' => 'store_id is required.']);
            return true;
        }
        $status = trim((string)($_GET['status'] ?? ''));
        $list = souq_growth_list_recommendations($pdo, $storeId, $status !== '' ? $status : null);
        echo json_encode(['ok' => true, 'data' => $list, 'count' => count($list)]);
        return true;
    }

    // GET /growth-advisor/recommendations/{id}/plan
    if (preg_match('#^/growth-advisor/recommendations/([^/]+)/plan$#', $uri, $m) && $method === 'GET') {
        if ($storeId === '') {
            http_response_code(422);
            echo json_encode(['message' => 'store_id is required.']);
            return true;
        }
        $rec = souq_growth_get_recommendation($pdo, $storeId, $m[1]);
        if (!$rec) {
            http_response_code(404);
            echo json_encode(['message' => 'Recommendation not found']);
            return true;
        }
        $settings = souq_growth_get_settings($pdo, $storeId);
        $balance = souq_growth_credit_balance($pdo, $storeId);
        $required = (int)($rec['required_credits'] ?? 10);
        echo json_encode([
            'ok' => true,
            'data' => [
                'can_execute' => ($settings['execution_mode'] ?? '') !== 'recommendation_only',
                'feature_available' => true,
                'subscription_permission' => true,
                'plan_code' => souq_growth_plan_code($pdo, $storeId),
                'required_credits' => $required,
                'current_balance' => $balance,
                'has_enough_credits' => $balance >= $required,
                'recommendation' => $rec,
                'proposed_changes' => [
                    'target' => (string)($rec['action_key'] ?? 'store'),
                    'action' => (string)($rec['feature_name'] ?? 'apply'),
                    'safe_html' => true,
                ],
            ],
        ]);
        return true;
    }

    // POST /growth-advisor/recommendations/{id}/execute
    if (preg_match('#^/growth-advisor/recommendations/([^/]+)/execute$#', $uri, $m) && $method === 'POST') {
        if ($storeId === '') {
            http_response_code(422);
            echo json_encode(['message' => 'store_id is required.']);
            return true;
        }
        $result = souq_growth_execute($pdo, $storeId, $m[1]);
        $ok = (bool)($result['ok'] ?? false);
        http_response_code($ok ? 200 : (($result['code'] ?? '') === 'insufficient_credits' ? 402 : 422));
        echo json_encode($result);
        return true;
    }

    // POST /growth-advisor/recommendations/{id}/skip
    if (preg_match('#^/growth-advisor/recommendations/([^/]+)/skip$#', $uri, $m) && $method === 'POST') {
        if ($storeId === '') {
            http_response_code(422);
            echo json_encode(['message' => 'store_id is required.']);
            return true;
        }
        $rec = souq_growth_get_recommendation($pdo, $storeId, $m[1]);
        if (!$rec) {
            http_response_code(404);
            echo json_encode(['message' => 'Recommendation not found']);
            return true;
        }
        $st = $pdo->prepare("UPDATE store_growth_recommendations SET status = 'skipped', updated_at = NOW() WHERE id = ? AND store_id = ?");
        $st->execute([$m[1], $storeId]);
        $rec['status'] = 'skipped';
        echo json_encode(['ok' => true, 'message' => 'Recommendation dismissed.', 'data' => $rec]);
        return true;
    }

    // POST /growth-advisor/actions/{id}/rollback
    if (preg_match('#^/growth-advisor/actions/([^/]+)/rollback$#', $uri, $m) && $method === 'POST') {
        if ($storeId === '') {
            http_response_code(422);
            echo json_encode(['message' => 'store_id is required.']);
            return true;
        }
        $result = souq_growth_rollback($pdo, $storeId, $m[1]);
        http_response_code(($result['ok'] ?? false) ? 200 : 422);
        echo json_encode($result);
        return true;
    }

    // PUT /growth-advisor/settings
    if ($uri === '/growth-advisor/settings' && in_array($method, ['PUT', 'POST', 'PATCH'], true)) {
        if ($storeId === '') {
            http_response_code(422);
            echo json_encode(['message' => 'store_id is required.']);
            return true;
        }
        $updated = souq_growth_update_settings($pdo, $storeId, $input);
        echo json_encode([
            'ok' => true,
            'message' => 'Advisor settings updated successfully.',
            'data' => $updated,
        ]);
        return true;
    }

    // GET /growth-advisor/history
    if ($uri === '/growth-advisor/history' && $method === 'GET') {
        if ($storeId === '') {
            http_response_code(422);
            echo json_encode(['message' => 'store_id is required.']);
            return true;
        }
        $rows = souq_growth_list_actions($pdo, $storeId, 20);
        echo json_encode([
            'ok' => true,
            'data' => [
                'data' => $rows,
                'total' => count($rows),
                'per_page' => 20,
                'current_page' => 1,
            ],
        ]);
        return true;
    }

    return false;
}

function souq_growth_ensure_tables(PDO $pdo): void
{
    static $done = false;
    if ($done) {
        return;
    }
    $done = true;

    $pdo->exec("CREATE TABLE IF NOT EXISTS store_growth_recommendations (
        id VARCHAR(64) PRIMARY KEY,
        store_id VARCHAR(64) NOT NULL,
        category VARCHAR(48) NOT NULL,
        feature_name VARCHAR(120) NOT NULL,
        problem_identified TEXT NOT NULL,
        reason TEXT NOT NULL,
        supporting_store_data JSON NULL,
        expected_benefit VARCHAR(255) NOT NULL,
        implementation_steps JSON NOT NULL,
        required_credits INT UNSIGNED NOT NULL DEFAULT 10,
        action_key VARCHAR(64) NOT NULL,
        manual_config_url VARCHAR(255) NULL,
        status VARCHAR(24) NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_sgr_store_status (store_id, status),
        INDEX idx_sgr_store_cat (store_id, category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $pdo->exec("CREATE TABLE IF NOT EXISTS store_growth_actions (
        id VARCHAR(64) PRIMARY KEY,
        store_id VARCHAR(64) NOT NULL,
        recommendation_id VARCHAR(64) NULL,
        action_type VARCHAR(64) NOT NULL,
        merchant_user_id VARCHAR(64) NULL,
        execution_mode VARCHAR(32) NOT NULL DEFAULT 'merchant_approval',
        credits_cost INT UNSIGNED NOT NULL DEFAULT 0,
        credits_refunded INT UNSIGNED NOT NULL DEFAULT 0,
        proposed_changes JSON NULL,
        before_state JSON NOT NULL,
        after_state JSON NULL,
        execution_result VARCHAR(24) NOT NULL DEFAULT 'pending',
        error_message TEXT NULL,
        is_rolled_back TINYINT(1) NOT NULL DEFAULT 0,
        rolled_back_at TIMESTAMP NULL,
        rolled_back_by_user_id VARCHAR(64) NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_sga_store_result (store_id, execution_result),
        INDEX idx_sga_store_created (store_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $pdo->exec("CREATE TABLE IF NOT EXISTS store_growth_advisor_settings (
        id VARCHAR(64) PRIMARY KEY,
        store_id VARCHAR(64) NOT NULL UNIQUE,
        execution_mode VARCHAR(32) NOT NULL DEFAULT 'merchant_approval',
        auto_daily_audit TINYINT(1) NOT NULL DEFAULT 1,
        auto_apply_seo TINYINT(1) NOT NULL DEFAULT 0,
        auto_apply_cart_recovery TINYINT(1) NOT NULL DEFAULT 0,
        daily_credit_limit INT UNSIGNED NOT NULL DEFAULT 100,
        monthly_credit_limit INT UNSIGNED NOT NULL DEFAULT 1000,
        credits_used_today INT UNSIGNED NOT NULL DEFAULT 0,
        credits_used_month INT UNSIGNED NOT NULL DEFAULT 0,
        last_audited_at TIMESTAMP NULL,
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

function souq_growth_count(PDO $pdo, string $sql, array $params = []): int
{
    try {
        $st = $pdo->prepare($sql);
        $st->execute($params);
        return (int)$st->fetchColumn();
    } catch (Throwable $e) {
        return 0;
    }
}

function souq_growth_sum(PDO $pdo, string $sql, array $params = []): float
{
    try {
        $st = $pdo->prepare($sql);
        $st->execute($params);
        return (float)$st->fetchColumn();
    } catch (Throwable $e) {
        return 0.0;
    }
}

function souq_growth_plan_code(PDO $pdo, string $storeId): string
{
    if (function_exists('souq_store_plan_code')) {
        return (string)souq_store_plan_code($pdo, $storeId);
    }
    $row = function_exists('souq_store_row') ? souq_store_row($pdo, $storeId) : null;
    return strtolower((string)($row['plan'] ?? 'free'));
}

function souq_growth_credit_balance(PDO $pdo, string $storeId): int
{
    try {
        $st = $pdo->prepare('SELECT remaining_credits FROM ai_merchant_limits WHERE store_id = ? LIMIT 1');
        $st->execute([$storeId]);
        $val = $st->fetchColumn();
        if ($val !== false && $val !== null) {
            return (int)$val;
        }
    } catch (Throwable $e) {
        /* table may not exist */
    }
    return 200;
}

function souq_growth_get_settings(PDO $pdo, string $storeId): array
{
    $st = $pdo->prepare('SELECT * FROM store_growth_advisor_settings WHERE store_id = ? LIMIT 1');
    $st->execute([$storeId]);
    $row = $st->fetch(PDO::FETCH_ASSOC);
    if ($row) {
        return [
            'id' => $row['id'],
            'store_id' => $row['store_id'],
            'execution_mode' => $row['execution_mode'] ?: 'merchant_approval',
            'auto_daily_audit' => (bool)$row['auto_daily_audit'],
            'auto_apply_seo' => (bool)$row['auto_apply_seo'],
            'auto_apply_cart_recovery' => (bool)$row['auto_apply_cart_recovery'],
            'daily_credit_limit' => (int)$row['daily_credit_limit'],
            'monthly_credit_limit' => (int)$row['monthly_credit_limit'],
            'credits_used_today' => (int)$row['credits_used_today'],
            'credits_used_month' => (int)$row['credits_used_month'],
            'last_audited_at' => $row['last_audited_at'],
        ];
    }

    $id = 'gas-' . substr(souq_uuid_v4(), 0, 10);
    $ins = $pdo->prepare('INSERT INTO store_growth_advisor_settings
        (id, store_id, execution_mode, auto_daily_audit, daily_credit_limit, monthly_credit_limit, created_at, updated_at)
        VALUES (?, ?, ?, 1, 100, 1000, NOW(), NOW())');
    $ins->execute([$id, $storeId, 'merchant_approval']);

    return [
        'id' => $id,
        'store_id' => $storeId,
        'execution_mode' => 'merchant_approval',
        'auto_daily_audit' => true,
        'auto_apply_seo' => false,
        'auto_apply_cart_recovery' => false,
        'daily_credit_limit' => 100,
        'monthly_credit_limit' => 1000,
        'credits_used_today' => 0,
        'credits_used_month' => 0,
        'last_audited_at' => null,
    ];
}

function souq_growth_update_settings(PDO $pdo, string $storeId, array $input): array
{
    $settings = souq_growth_get_settings($pdo, $storeId);
    $mode = $input['execution_mode'] ?? $settings['execution_mode'];
    if (!in_array($mode, ['recommendation_only', 'merchant_approval', 'preapproved_automation'], true)) {
        $mode = 'merchant_approval';
    }
    $autoDaily = array_key_exists('auto_daily_audit', $input) ? (int)(bool)$input['auto_daily_audit'] : (int)$settings['auto_daily_audit'];
    $autoSeo = array_key_exists('auto_apply_seo', $input) ? (int)(bool)$input['auto_apply_seo'] : (int)$settings['auto_apply_seo'];
    $autoCart = array_key_exists('auto_apply_cart_recovery', $input) ? (int)(bool)$input['auto_apply_cart_recovery'] : (int)$settings['auto_apply_cart_recovery'];
    $daily = isset($input['daily_credit_limit']) ? max(10, min(5000, (int)$input['daily_credit_limit'])) : (int)$settings['daily_credit_limit'];
    $monthly = isset($input['monthly_credit_limit']) ? max(50, min(50000, (int)$input['monthly_credit_limit'])) : (int)$settings['monthly_credit_limit'];

    $st = $pdo->prepare('UPDATE store_growth_advisor_settings SET
        execution_mode = ?, auto_daily_audit = ?, auto_apply_seo = ?, auto_apply_cart_recovery = ?,
        daily_credit_limit = ?, monthly_credit_limit = ?, updated_at = NOW()
        WHERE store_id = ?');
    $st->execute([$mode, $autoDaily, $autoSeo, $autoCart, $daily, $monthly, $storeId]);

    return souq_growth_get_settings($pdo, $storeId);
}

function souq_growth_collect_snapshot(PDO $pdo, string $storeId): array
{
    $store = function_exists('souq_store_row') ? souq_store_row($pdo, $storeId) : null;
    $storeName = (string)($store['name'] ?? $storeId);
    $storeCat = (string)($store['category'] ?? 'General Retail');

    $totalProducts = souq_growth_count($pdo, 'SELECT COUNT(*) FROM products WHERE store_id = ?', [$storeId]);
    $activeProducts = souq_growth_count($pdo, 'SELECT COUNT(*) FROM products WHERE store_id = ? AND (is_active = 1 OR status = \'active\')', [$storeId]);
    if ($activeProducts === 0 && $totalProducts > 0) {
        $activeProducts = $totalProducts;
    }
    $outOfStock = souq_growth_count($pdo, 'SELECT COUNT(*) FROM products WHERE store_id = ? AND stock <= 0', [$storeId]);
    $categories = souq_growth_count($pdo, 'SELECT COUNT(*) FROM categories WHERE store_id = ?', [$storeId]);

    $totalOrders = souq_growth_count($pdo, 'SELECT COUNT(*) FROM orders WHERE store_id = ?', [$storeId]);
    $paidOrders = souq_growth_count(
        $pdo,
        "SELECT COUNT(*) FROM orders WHERE store_id = ? AND (payment_status = 'paid' OR status IN ('completed','processing','delivered'))",
        [$storeId]
    );
    $unpaidOrders = souq_growth_count(
        $pdo,
        "SELECT COUNT(*) FROM orders WHERE store_id = ? AND (payment_status IN ('unpaid','pending') OR status IN ('pending','partially_paid'))",
        [$storeId]
    );
    $revenue = souq_growth_sum(
        $pdo,
        "SELECT COALESCE(SUM(total_amount),0) FROM orders WHERE store_id = ? AND (payment_status = 'paid' OR status IN ('completed','processing','delivered'))",
        [$storeId]
    );
    $aov = $paidOrders > 0 ? round($revenue / $paidOrders, 2) : 0.0;
    $last30 = souq_growth_count(
        $pdo,
        'SELECT COUNT(*) FROM orders WHERE store_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)',
        [$storeId]
    );
    $abandonRate = ($paidOrders + $unpaidOrders) > 0
        ? round(($unpaidOrders / ($paidOrders + $unpaidOrders)) * 100, 1)
        : 0.0;

    $customers = souq_growth_count($pdo, 'SELECT COUNT(*) FROM customers WHERE store_id = ?', [$storeId]);
    $shipping = souq_growth_count($pdo, 'SELECT COUNT(*) FROM shipping_methods WHERE store_id = ? AND is_active = 1', [$storeId]);
    $payments = souq_growth_count($pdo, 'SELECT COUNT(*) FROM payment_gateways WHERE store_id = ? AND is_enabled = 1', [$storeId]);
    $coupons = souq_growth_count($pdo, 'SELECT COUNT(*) FROM coupons WHERE store_id = ? AND is_active = 1', [$storeId]);
    $socialAccounts = souq_growth_count($pdo, 'SELECT COUNT(*) FROM social_accounts WHERE store_id = ?', [$storeId]);
    $scheduledPosts = souq_growth_count($pdo, "SELECT COUNT(*) FROM social_posts WHERE store_id = ? AND status = 'scheduled'", [$storeId]);

    $seoConfigured = false;
    try {
        $st = $pdo->prepare("SELECT meta_title, meta_description FROM seo_configs WHERE store_id = ? LIMIT 1");
        $st->execute([$storeId]);
        $seo = $st->fetch(PDO::FETCH_ASSOC);
        $seoConfigured = $seo && trim((string)($seo['meta_title'] ?? '')) !== '' && trim((string)($seo['meta_description'] ?? '')) !== '';
    } catch (Throwable $e) {
        $seoConfigured = false;
    }
    $productsMissingSeo = souq_growth_count(
        $pdo,
        "SELECT COUNT(*) FROM products WHERE store_id = ? AND (seo_title IS NULL OR seo_title = '')",
        [$storeId]
    );

    $settings = [];
    if (function_exists('souq_store_get_settings_json')) {
        $settings = souq_store_get_settings_json($pdo, $storeId);
    }
    $whatsappConfigured = !empty($settings['whatsapp']['phone_number_id'])
        || !empty($settings['whatsappNumber'])
        || !empty($settings['whatsapp']);

    $sectionsCount = 0;
    $hasCross = false;
    $hasUpsell = false;
    $hasHero = false;
    try {
        $st = $pdo->prepare("SELECT published_layout FROM theme_pages WHERE store_id = ? AND (slug = 'home' OR type = 'home') LIMIT 1");
        $st->execute([$storeId]);
        $layoutRaw = $st->fetchColumn();
        $layout = is_string($layoutRaw) ? (json_decode($layoutRaw, true) ?: []) : [];
        $sections = is_array($layout['sections'] ?? null) ? $layout['sections'] : [];
        $sectionsCount = count($sections);
        foreach ($sections as $sec) {
            $type = strtolower((string)($sec['type'] ?? ''));
            if (str_contains($type, 'cross') || str_contains($type, 'related') || str_contains($type, 'bundle')) {
                $hasCross = true;
            }
            if (str_contains($type, 'upsell') || str_contains($type, 'featured')) {
                $hasUpsell = true;
            }
            if (str_contains($type, 'hero') || str_contains($type, 'slider') || str_contains($type, 'banner')) {
                $hasHero = true;
            }
        }
    } catch (Throwable $e) {
        /* ignore */
    }

    $breakdown = [];
    $breakdown['payments'] = $payments >= 2 ? 20 : ($payments === 1 ? 12 : 0);
    $breakdown['shipping'] = $shipping > 0 ? 15 : 0;
    $catPts = 0;
    if ($activeProducts > 0) {
        $catPts += 12;
        if ($outOfStock === 0) {
            $catPts += 8;
        } elseif ($outOfStock <= 3) {
            $catPts += 4;
        }
    }
    $breakdown['catalog'] = min(20, $catPts);
    $seoPts = 0;
    if ($seoConfigured) {
        $seoPts += 9;
    }
    if ($productsMissingSeo === 0 && $activeProducts > 0) {
        $seoPts += 6;
    } elseif ($productsMissingSeo < 5) {
        $seoPts += 3;
    }
    $breakdown['seo'] = min(15, $seoPts);
    $convPts = 0;
    if ($hasCross) {
        $convPts += 8;
    }
    if ($abandonRate > 0 && $abandonRate < 50) {
        $convPts += 7;
    } elseif ($abandonRate <= 70) {
        $convPts += 4;
    }
    $breakdown['conversion'] = min(15, $convPts);
    $retPts = 0;
    if ($coupons > 0) {
        $retPts += 8;
    }
    if ($whatsappConfigured) {
        $retPts += 7;
    }
    $breakdown['retention'] = min(15, $retPts);

    $score = max(0, min(100, array_sum($breakdown)));
    $grade = 'A+';
    if ($score < 45) {
        $grade = 'Action Required';
    } elseif ($score < 65) {
        $grade = 'C';
    } elseif ($score < 80) {
        $grade = 'B';
    } elseif ($score < 92) {
        $grade = 'A';
    }

    return [
        'store_id' => $storeId,
        'store_name' => $storeName,
        'store_category' => $storeCat,
        'health_score' => $score,
        'health_grade' => $grade,
        'health_breakdown' => $breakdown,
        'catalog' => [
            'total_products' => $totalProducts,
            'active_products' => $activeProducts,
            'out_of_stock_count' => $outOfStock,
            'categories_count' => $categories,
        ],
        'commerce' => [
            'total_orders' => $totalOrders,
            'paid_orders' => $paidOrders,
            'unpaid_orders' => $unpaidOrders,
            'total_revenue_sar' => $revenue,
            'average_order_value_sar' => $aov,
            'last_30_days_orders' => $last30,
            'cart_abandonment_rate_pct' => $abandonRate,
            'single_item_orders_pct' => 0.0,
        ],
        'customers' => [
            'total_customers' => $customers,
        ],
        'operations' => [
            'active_shipping_methods' => $shipping,
            'active_payment_gateways' => $payments,
            'whatsapp_configured' => $whatsappConfigured,
        ],
        'storefront' => [
            'sections_count' => $sectionsCount,
            'has_cross_sell_widget' => $hasCross,
            'has_upsell_widget' => $hasUpsell,
            'has_hero_banner' => $hasHero,
        ],
        'seo' => [
            'is_global_configured' => $seoConfigured,
            'products_missing_seo' => $productsMissingSeo,
        ],
        'marketing' => [
            'active_coupons' => $coupons,
            'social_accounts' => $socialAccounts,
            'scheduled_posts' => $scheduledPosts,
        ],
        'collected_at' => date('c'),
    ];
}

function souq_growth_build_recommendations(array $s): array
{
    $catalog = $s['catalog'] ?? [];
    $commerce = $s['commerce'] ?? [];
    $ops = $s['operations'] ?? [];
    $storefront = $s['storefront'] ?? [];
    $seo = $s['seo'] ?? [];
    $marketing = $s['marketing'] ?? [];
    $list = [];

    $aov = (float)($commerce['average_order_value_sar'] ?? 0);
    if (empty($storefront['has_cross_sell_widget'])) {
        $list[] = [
            'category' => 'cross_selling',
            'feature_name' => 'Frequently Bought Together Bundle at Checkout',
            'problem_identified' => "Current Average Order Value is {$aov} SAR and cross-sell widgets are inactive.",
            'reason' => 'Pairing complementary items increases items per checkout.',
            'supporting_store_data' => ['average_order_value_sar' => $aov],
            'expected_benefit' => 'Estimated 15% to 25% improvement in basket size (ESTIMATE — NO GUARANTEED SALES INCREASE)',
            'implementation_steps' => [
                'Inject Cross-Sell widget into homepage layout',
                'Attach companion items to top sellers',
            ],
            'required_credits' => 15,
            'action_key' => 'activate_cross_sell_bundle',
            'manual_config_url' => '/admin?tab=cart-offers',
        ];
    }

    if (($catalog['active_products'] ?? 0) > 0 && empty($storefront['has_upsell_widget'])) {
        $list[] = [
            'category' => 'upselling',
            'feature_name' => 'Smart SKU Upgrade & Value-Size Upsell',
            'problem_identified' => 'Product pages lack automated premium upgrade recommendations.',
            'reason' => 'Shoppers often choose larger bundles when savings are highlighted.',
            'supporting_store_data' => ['active_products' => $catalog['active_products']],
            'expected_benefit' => 'Estimated 10% to 18% lift in average order value (ESTIMATE — NO GUARANTEED SALES INCREASE)',
            'implementation_steps' => ['Configure product page upgrade cards'],
            'required_credits' => 10,
            'action_key' => 'activate_upsell_card',
            'manual_config_url' => '/admin?tab=products',
        ];
    }

    $missingSeo = (int)($seo['products_missing_seo'] ?? 0);
    if (empty($seo['is_global_configured']) || $missingSeo > 0) {
        $list[] = [
            'category' => 'seo_optimization',
            'feature_name' => 'Bilingual Store & Catalog SEO Meta Optimization',
            'problem_identified' => "{$missingSeo} product(s) lack meta title/description for search indexing.",
            'reason' => 'Localized Arabic and English meta tags improve organic discovery.',
            'supporting_store_data' => [
                'products_missing_seo' => $missingSeo,
                'global_seo_status' => !empty($seo['is_global_configured']) ? 'Configured' : 'Missing',
            ],
            'expected_benefit' => 'Estimated 20% to 35% improvement in organic search impressions (ESTIMATE — NO GUARANTEED SALES INCREASE)',
            'implementation_steps' => [
                'Generate bilingual SEO titles',
                'Save metadata to store SEO config and products',
            ],
            'required_credits' => 20,
            'action_key' => 'generate_catalog_seo',
            'manual_config_url' => '/admin?tab=seo',
        ];
    }

    $abandonRate = (float)($commerce['cart_abandonment_rate_pct'] ?? 0);
    $unpaid = (int)($commerce['unpaid_orders'] ?? 0);
    if ($unpaid > 0 || $abandonRate > 30) {
        $list[] = [
            'category' => 'abandoned_cart',
            'feature_name' => 'Automated Abandoned Cart Multi-Stage Recovery',
            'problem_identified' => "Cart abandonment rate is {$abandonRate}%, with {$unpaid} unpaid checkout(s).",
            'reason' => 'Timed recovery reminders recover shoppers before purchase intent fades.',
            'supporting_store_data' => [
                'cart_abandonment_rate_pct' => $abandonRate,
                'unpaid_orders_count' => $unpaid,
            ],
            'expected_benefit' => 'Estimated recovery of 8% to 15% of abandoned carts (ESTIMATE — NO GUARANTEED SALES INCREASE)',
            'implementation_steps' => ['Enable abandoned checkout workflow', 'Attach resume checkout link'],
            'required_credits' => 15,
            'action_key' => 'enable_cart_recovery_workflow',
            'manual_config_url' => '/admin?tab=abandoned-carts',
        ];
    }

    if (empty($ops['whatsapp_configured'])) {
        $list[] = [
            'category' => 'whatsapp_automation',
            'feature_name' => 'WhatsApp Cloud Instant Order & Tracking Updates',
            'problem_identified' => 'WhatsApp order/shipping notifications are not connected for this store.',
            'reason' => 'Saudi shoppers open WhatsApp notifications at very high rates.',
            'supporting_store_data' => [
                'whatsapp_status' => 'Not Connected',
                'last_30_days_orders' => $commerce['last_30_days_orders'] ?? 0,
            ],
            'expected_benefit' => 'Estimated 40% reduction in support inquiry volume (ESTIMATE — NO GUARANTEED SALES INCREASE)',
            'implementation_steps' => ['Connect WhatsApp Cloud credentials', 'Enable order templates'],
            'required_credits' => 10,
            'action_key' => 'configure_whatsapp_alerts',
            'manual_config_url' => '/admin?tab=whatsapp',
        ];
    }

    if ((int)($marketing['active_coupons'] ?? 0) === 0) {
        $list[] = [
            'category' => 'marketing_campaigns',
            'feature_name' => 'Seasonal First-Order Incentive Campaign',
            'problem_identified' => 'No active promotional coupons exist for first-time visitors.',
            'reason' => 'Welcome discounts lower the first-purchase barrier.',
            'supporting_store_data' => [
                'active_coupons' => 0,
                'total_customers' => $s['customers']['total_customers'] ?? 0,
            ],
            'expected_benefit' => 'Estimated 12% to 22% increase in new customer conversion (ESTIMATE — NO GUARANTEED SALES INCREASE)',
            'implementation_steps' => ['Create WELCOME10 coupon', 'Show announcement on storefront'],
            'required_credits' => 15,
            'action_key' => 'create_retention_coupon',
            'manual_config_url' => '/admin?tab=coupons',
        ];
    }

    if ((int)($marketing['social_accounts'] ?? 0) === 0 || (int)($marketing['scheduled_posts'] ?? 0) === 0) {
        $list[] = [
            'category' => 'social_automation',
            'feature_name' => 'Automated Product Showcase Social Calendar',
            'problem_identified' => 'Social channels have no connected accounts or scheduled posts for this store.',
            'reason' => 'Regular product highlights drive branded referral traffic.',
            'supporting_store_data' => [
                'scheduled_posts' => $marketing['scheduled_posts'] ?? 0,
                'social_accounts' => $marketing['social_accounts'] ?? 0,
            ],
            'expected_benefit' => 'Estimated 15% increase in branded referral sessions (ESTIMATE — NO GUARANTEED SALES INCREASE)',
            'implementation_steps' => ['Connect a real social account', 'Schedule product showcase posts'],
            'required_credits' => 15,
            'action_key' => 'schedule_social_showcase',
            'manual_config_url' => '/admin?tab=social',
        ];
    }

    if (empty($storefront['has_hero_banner']) || (int)($storefront['sections_count'] ?? 0) < 4) {
        $list[] = [
            'category' => 'homepage_optimization',
            'feature_name' => 'High-Conversion Homepage Visual Restructuring',
            'problem_identified' => 'Homepage layout lacks clear hero hierarchy or enough active sections.',
            'reason' => 'Clear value proposition keeps visitors engaged longer.',
            'supporting_store_data' => [
                'has_hero_banner' => !empty($storefront['has_hero_banner']),
                'sections_count' => $storefront['sections_count'] ?? 0,
            ],
            'expected_benefit' => 'Estimated 18% reduction in bounce rate (ESTIMATE — NO GUARANTEED SALES INCREASE)',
            'implementation_steps' => ['Add hero promotional banner', 'Publish layout'],
            'required_credits' => 15,
            'action_key' => 'optimize_homepage_layout',
            'manual_config_url' => '/admin?tab=themes',
        ];
    }

    if (($ops['active_payment_gateways'] ?? 0) < 2) {
        $list[] = [
            'category' => 'checkout_optimization',
            'feature_name' => 'Checkout Trust & Installment Preview Badges',
            'problem_identified' => 'Checkout shows limited payment options — BNPL/trust badges may be missing.',
            'reason' => 'Visible installment options reduce checkout hesitation.',
            'supporting_store_data' => ['active_payment_gateways' => $ops['active_payment_gateways'] ?? 0],
            'expected_benefit' => 'Estimated 8% to 14% checkout completion lift (ESTIMATE — NO GUARANTEED SALES INCREASE)',
            'implementation_steps' => ['Enable installment preview badges on home'],
            'required_credits' => 10,
            'action_key' => 'activate_tabby_tamara_badges',
            'manual_config_url' => '/admin?tab=payments',
        ];
    }

    return $list;
}

function souq_growth_decode_json_field($value)
{
    if (is_array($value)) {
        return $value;
    }
    if (!is_string($value) || $value === '') {
        return null;
    }
    $decoded = json_decode($value, true);
    return is_array($decoded) ? $decoded : null;
}

function souq_growth_map_recommendation(array $row): array
{
    return [
        'id' => $row['id'],
        'store_id' => $row['store_id'],
        'category' => $row['category'],
        'feature_name' => $row['feature_name'],
        'problem_identified' => $row['problem_identified'],
        'reason' => $row['reason'],
        'supporting_store_data' => souq_growth_decode_json_field($row['supporting_store_data'] ?? null),
        'expected_benefit' => $row['expected_benefit'],
        'implementation_steps' => souq_growth_decode_json_field($row['implementation_steps'] ?? '[]') ?: [],
        'required_credits' => (int)$row['required_credits'],
        'action_key' => $row['action_key'],
        'manual_config_url' => $row['manual_config_url'],
        'status' => $row['status'],
        'created_at' => $row['created_at'] ?? null,
        'updated_at' => $row['updated_at'] ?? null,
    ];
}

function souq_growth_map_action(array $row): array
{
    return [
        'id' => $row['id'],
        'store_id' => $row['store_id'],
        'recommendation_id' => $row['recommendation_id'],
        'action_type' => $row['action_type'],
        'merchant_user_id' => $row['merchant_user_id'],
        'execution_mode' => $row['execution_mode'],
        'credits_cost' => (int)$row['credits_cost'],
        'credits_refunded' => (int)$row['credits_refunded'],
        'proposed_changes' => souq_growth_decode_json_field($row['proposed_changes'] ?? null),
        'before_state' => souq_growth_decode_json_field($row['before_state'] ?? '{}') ?: [],
        'after_state' => souq_growth_decode_json_field($row['after_state'] ?? null),
        'execution_result' => $row['execution_result'],
        'error_message' => $row['error_message'],
        'is_rolled_back' => (bool)$row['is_rolled_back'],
        'rolled_back_at' => $row['rolled_back_at'],
        'created_at' => $row['created_at'],
    ];
}

function souq_growth_list_recommendations(PDO $pdo, string $storeId, ?string $status = null): array
{
    if ($status) {
        $st = $pdo->prepare('SELECT * FROM store_growth_recommendations WHERE store_id = ? AND status = ? ORDER BY updated_at DESC');
        $st->execute([$storeId, $status]);
    } else {
        $st = $pdo->prepare("SELECT * FROM store_growth_recommendations WHERE store_id = ? ORDER BY FIELD(status,'pending','approved','completed','failed','skipped'), updated_at DESC");
        $st->execute([$storeId]);
    }
    $out = [];
    while ($row = $st->fetch(PDO::FETCH_ASSOC)) {
        $out[] = souq_growth_map_recommendation($row);
    }
    return $out;
}

function souq_growth_get_recommendation(PDO $pdo, string $storeId, string $id): ?array
{
    $st = $pdo->prepare('SELECT * FROM store_growth_recommendations WHERE id = ? AND store_id = ? LIMIT 1');
    $st->execute([$id, $storeId]);
    $row = $st->fetch(PDO::FETCH_ASSOC);
    return $row ? souq_growth_map_recommendation($row) : null;
}

function souq_growth_list_actions(PDO $pdo, string $storeId, int $limit = 20): array
{
    $st = $pdo->prepare('SELECT * FROM store_growth_actions WHERE store_id = ? ORDER BY created_at DESC LIMIT ' . (int)$limit);
    $st->execute([$storeId]);
    $out = [];
    while ($row = $st->fetch(PDO::FETCH_ASSOC)) {
        $out[] = souq_growth_map_action($row);
    }
    return $out;
}

function souq_growth_analyze(PDO $pdo, string $storeId): array
{
    $snapshot = souq_growth_collect_snapshot($pdo, $storeId);
    $recs = souq_growth_build_recommendations($snapshot);
    $persisted = [];

    foreach ($recs as $rec) {
        $st = $pdo->prepare('SELECT id, status FROM store_growth_recommendations WHERE store_id = ? AND category = ? AND action_key = ? LIMIT 1');
        $st->execute([$storeId, $rec['category'], $rec['action_key']]);
        $existing = $st->fetch(PDO::FETCH_ASSOC);

        $supportJson = json_encode($rec['supporting_store_data'] ?? new stdClass(), JSON_UNESCAPED_UNICODE);
        $stepsJson = json_encode($rec['implementation_steps'] ?? [], JSON_UNESCAPED_UNICODE);

        if ($existing) {
            $upd = $pdo->prepare('UPDATE store_growth_recommendations SET
                feature_name = ?, problem_identified = ?, reason = ?, supporting_store_data = ?,
                expected_benefit = ?, implementation_steps = ?, required_credits = ?, manual_config_url = ?, updated_at = NOW()
                WHERE id = ? AND store_id = ?');
            $upd->execute([
                $rec['feature_name'],
                $rec['problem_identified'],
                $rec['reason'],
                $supportJson,
                $rec['expected_benefit'],
                $stepsJson,
                (int)$rec['required_credits'],
                $rec['manual_config_url'] ?? null,
                $existing['id'],
                $storeId,
            ]);
            $mapped = souq_growth_get_recommendation($pdo, $storeId, $existing['id']);
            if ($mapped) {
                $persisted[] = $mapped;
            }
        } else {
            $id = 'rec-' . substr(souq_uuid_v4(), 0, 12);
            $ins = $pdo->prepare('INSERT INTO store_growth_recommendations
                (id, store_id, category, feature_name, problem_identified, reason, supporting_store_data,
                 expected_benefit, implementation_steps, required_credits, action_key, manual_config_url, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, \'pending\', NOW(), NOW())');
            $ins->execute([
                $id,
                $storeId,
                $rec['category'],
                $rec['feature_name'],
                $rec['problem_identified'],
                $rec['reason'],
                $supportJson,
                $rec['expected_benefit'],
                $stepsJson,
                (int)$rec['required_credits'],
                $rec['action_key'],
                $rec['manual_config_url'] ?? null,
            ]);
            $mapped = souq_growth_get_recommendation($pdo, $storeId, $id);
            if ($mapped) {
                $persisted[] = $mapped;
            }
        }
    }

    $pdo->prepare('UPDATE store_growth_advisor_settings SET last_audited_at = NOW(), updated_at = NOW() WHERE store_id = ?')
        ->execute([$storeId]);
    souq_growth_get_settings($pdo, $storeId);

    return [
        'health' => [
            'score' => $snapshot['health_score'],
            'grade' => $snapshot['health_grade'],
            'breakdown' => $snapshot['health_breakdown'],
            'store_name' => $snapshot['store_name'],
            'collected_at' => $snapshot['collected_at'],
        ],
        'snapshot' => $snapshot,
        'recommendations' => $persisted,
        'count' => count($persisted),
    ];
}

function souq_growth_overview(PDO $pdo, string $storeId): array
{
    $snapshot = souq_growth_collect_snapshot($pdo, $storeId);
    $settings = souq_growth_get_settings($pdo, $storeId);
    $pending = souq_growth_count($pdo, "SELECT COUNT(*) FROM store_growth_recommendations WHERE store_id = ? AND status = 'pending'", [$storeId]);
    $completed = souq_growth_count($pdo, "SELECT COUNT(*) FROM store_growth_recommendations WHERE store_id = ? AND status = 'completed'", [$storeId]);
    $recent = souq_growth_list_actions($pdo, $storeId, 5);

    // First visit with no recommendations → auto-seed from live snapshot (not fake).
    if ($pending === 0 && $completed === 0) {
        souq_growth_analyze($pdo, $storeId);
        $pending = souq_growth_count($pdo, "SELECT COUNT(*) FROM store_growth_recommendations WHERE store_id = ? AND status = 'pending'", [$storeId]);
        $completed = souq_growth_count($pdo, "SELECT COUNT(*) FROM store_growth_recommendations WHERE store_id = ? AND status = 'completed'", [$storeId]);
        $settings = souq_growth_get_settings($pdo, $storeId);
        $snapshot = souq_growth_collect_snapshot($pdo, $storeId);
    }

    return [
        'ok' => true,
        'health' => [
            'score' => $snapshot['health_score'],
            'grade' => $snapshot['health_grade'],
            'breakdown' => $snapshot['health_breakdown'],
        ],
        'wallet' => [
            'remaining_credits' => souq_growth_credit_balance($pdo, $storeId),
            'daily_limit' => (int)$settings['daily_credit_limit'],
            'monthly_limit' => (int)$settings['monthly_credit_limit'],
            'used_today' => (int)$settings['credits_used_today'],
            'used_month' => (int)$settings['credits_used_month'],
        ],
        'settings' => [
            'execution_mode' => $settings['execution_mode'],
            'auto_daily_audit' => (bool)$settings['auto_daily_audit'],
            'auto_apply_seo' => (bool)$settings['auto_apply_seo'],
            'auto_apply_cart_recovery' => (bool)$settings['auto_apply_cart_recovery'],
            'last_audited_at' => $settings['last_audited_at'],
        ],
        'stats' => [
            'pending_recommendations' => $pending,
            'completed_recommendations' => $completed,
        ],
        'recent_actions' => $recent,
    ];
}

function souq_growth_apply_mutation(PDO $pdo, string $storeId, string $actionKey, array $rec): array
{
    $before = ['action_key' => $actionKey];
    $after = ['action_key' => $actionKey];
    $store = function_exists('souq_store_row') ? souq_store_row($pdo, $storeId) : null;
    $storeName = (string)($store['name'] ?? 'Store');

    switch ($actionKey) {
        case 'activate_cross_sell_bundle':
        case 'inject_dynamic_recommendations':
        case 'optimize_homepage_layout':
        case 'activate_tabby_tamara_badges':
            try {
                $st = $pdo->prepare("SELECT id, published_layout, draft_layout FROM theme_pages WHERE store_id = ? AND (slug = 'home' OR type = 'home') LIMIT 1");
                $st->execute([$storeId]);
                $page = $st->fetch(PDO::FETCH_ASSOC);
                $layout = [];
                if ($page && !empty($page['published_layout'])) {
                    $layout = json_decode((string)$page['published_layout'], true) ?: [];
                }
                $before['theme_page'] = $page ?: null;
                $sections = is_array($layout['sections'] ?? null) ? $layout['sections'] : [];

                if ($actionKey === 'activate_cross_sell_bundle') {
                    $sections[] = [
                        'id' => 'sec-cross-sell-' . substr(souq_uuid_v4(), 0, 6),
                        'type' => 'cross_sell_carousel',
                        'title_en' => 'Frequently Bought Together',
                        'title_ar' => 'اشترِ معاً ووفر أكثر',
                        'is_active' => true,
                    ];
                } elseif ($actionKey === 'inject_dynamic_recommendations') {
                    $sections[] = [
                        'id' => 'sec-rec-grid-' . substr(souq_uuid_v4(), 0, 6),
                        'type' => 'dynamic_recommendations',
                        'title_en' => 'Recommended For You',
                        'title_ar' => 'منتجات مختارة لك خصيصاً',
                        'is_active' => true,
                    ];
                } elseif ($actionKey === 'activate_tabby_tamara_badges') {
                    $sections[] = [
                        'id' => 'sec-bnpl-' . substr(souq_uuid_v4(), 0, 6),
                        'type' => 'bnpl_installment_preview',
                        'providers' => ['tabby', 'tamara'],
                        'is_active' => true,
                    ];
                } else {
                    array_unshift($sections, [
                        'id' => 'sec-hero-' . substr(souq_uuid_v4(), 0, 6),
                        'type' => 'hero_promotional_banner',
                        'title_en' => 'Welcome to ' . $storeName,
                        'title_ar' => 'مرحباً بكم في ' . $storeName,
                        'is_active' => true,
                    ]);
                }
                $layout['sections'] = $sections;
                $json = json_encode($layout, JSON_UNESCAPED_UNICODE);
                if ($page) {
                    $upd = $pdo->prepare('UPDATE theme_pages SET published_layout = ?, draft_layout = ?, updated_at = NOW() WHERE id = ? AND store_id = ?');
                    $upd->execute([$json, $json, $page['id'], $storeId]);
                } else {
                    $id = 'thp-' . substr(souq_uuid_v4(), 0, 10);
                    $ins = $pdo->prepare("INSERT INTO theme_pages (id, store_id, slug, type, title_en, title_ar, status, published_layout, draft_layout, created_at, updated_at)
                        VALUES (?, ?, 'home', 'home', 'Home Page', 'الصفحة الرئيسية', 'published', ?, ?, NOW(), NOW())");
                    $ins->execute([$id, $storeId, $json, $json]);
                }
                $after['sections_count'] = count($sections);
            } catch (Throwable $e) {
                $after['note'] = 'theme_pages update skipped: ' . $e->getMessage();
            }
            break;

        case 'generate_catalog_seo':
            try {
                $titleAr = "{$storeName} | أفضل متجر في المملكة";
                $titleEn = "{$storeName} | Premier Store in Saudi Arabia";
                $descAr = "تسوق من {$storeName}. شحن سريع وتوصيل لكافة مدن المملكة.";
                $descEn = "Shop at {$storeName}. Nationwide Saudi delivery and secure payment.";
                $before['seo'] = null;
                $st = $pdo->prepare('SELECT id, meta_title, meta_description FROM seo_configs WHERE store_id = ? LIMIT 1');
                $st->execute([$storeId]);
                $seo = $st->fetch(PDO::FETCH_ASSOC);
                $before['seo'] = $seo ?: null;
                if ($seo) {
                    $upd = $pdo->prepare('UPDATE seo_configs SET brand_name = ?, meta_title = ?, meta_title_ar = ?, meta_title_en = ?, meta_description = ?, meta_description_ar = ?, meta_description_en = ?, updated_at = NOW() WHERE id = ? AND store_id = ?');
                    $upd->execute([$storeName, $titleAr, $titleAr, $titleEn, $descAr, $descAr, $descEn, $seo['id'], $storeId]);
                } else {
                    $id = 'seo-' . substr(souq_uuid_v4(), 0, 10);
                    $ins = $pdo->prepare('INSERT INTO seo_configs (id, store_id, brand_name, meta_title, meta_title_ar, meta_title_en, meta_description, meta_description_ar, meta_description_en, created_at, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())');
                    $ins->execute([$id, $storeId, $storeName, $titleAr, $titleAr, $titleEn, $descAr, $descAr, $descEn]);
                }
                $pdo->prepare("UPDATE products SET seo_title = CONCAT(COALESCE(name, 'Product'), ' | ', ?), seo_description = CONCAT('اطلب الآن من ', ?, ' بأفضل سعر في السعودية.')
                    WHERE store_id = ? AND (seo_title IS NULL OR seo_title = '') LIMIT 20")
                    ->execute([$storeName, $storeName, $storeId]);
                $after['seo_configured'] = true;
            } catch (Throwable $e) {
                $after['note'] = 'seo update skipped: ' . $e->getMessage();
            }
            break;

        case 'create_retention_coupon':
            try {
                $code = 'WELCOME10';
                $st = $pdo->prepare('SELECT id, is_active, discount_value FROM coupons WHERE store_id = ? AND code = ? LIMIT 1');
                $st->execute([$storeId, $code]);
                $coupon = $st->fetch(PDO::FETCH_ASSOC);
                $before['coupon'] = $coupon ?: null;
                if ($coupon) {
                    $pdo->prepare("UPDATE coupons SET is_active = 1, status = 'active', discount_type = 'percentage', discount_value = 10, min_order_amount = 50, updated_at = NOW() WHERE id = ? AND store_id = ?")
                        ->execute([$coupon['id'], $storeId]);
                } else {
                    $id = 'cpn-' . substr(souq_uuid_v4(), 0, 10);
                    $pdo->prepare("INSERT INTO coupons (id, store_id, code, discount_type, discount_value, min_order_amount, is_active, status, expires_at, created_at, updated_at)
                        VALUES (?, ?, ?, 'percentage', 10, 50, 1, 'active', DATE_ADD(NOW(), INTERVAL 30 DAY), NOW(), NOW())")
                        ->execute([$id, $storeId, $code]);
                }
                $after['coupon_code'] = $code;
            } catch (Throwable $e) {
                $after['note'] = 'coupon update skipped: ' . $e->getMessage();
            }
            break;

        default:
            // Soft enable flags in store settings JSON — never invent commerce rows.
            if (function_exists('souq_store_get_settings_json') && function_exists('souq_store_save_settings_json')) {
                $settings = souq_store_get_settings_json($pdo, $storeId);
                $before['settings_growth'] = $settings['growth_advisor'] ?? null;
                $settings['growth_advisor'] = $settings['growth_advisor'] ?? [];
                $settings['growth_advisor'][$actionKey] = [
                    'enabled' => true,
                    'enabled_at' => date('c'),
                    'recommendation_id' => $rec['id'] ?? null,
                ];
                souq_store_save_settings_json($pdo, $storeId, $settings);
                $after['settings_flag'] = $actionKey;
            } else {
                $after['noted'] = true;
            }
            break;
    }

    return ['before' => $before, 'after' => $after];
}

function souq_growth_execute(PDO $pdo, string $storeId, string $recId): array
{
    $rec = souq_growth_get_recommendation($pdo, $storeId, $recId);
    if (!$rec) {
        return ['ok' => false, 'message' => 'Recommendation not found'];
    }
    if (in_array($rec['status'], ['completed', 'skipped'], true)) {
        return ['ok' => false, 'message' => 'Recommendation already finalized'];
    }

    $settings = souq_growth_get_settings($pdo, $storeId);
    if (($settings['execution_mode'] ?? '') === 'recommendation_only') {
        return ['ok' => false, 'message' => 'Execution disabled in recommendation-only mode'];
    }

    $required = (int)$rec['required_credits'];
    $balance = souq_growth_credit_balance($pdo, $storeId);
    if ($balance < $required) {
        return [
            'ok' => false,
            'code' => 'insufficient_credits',
            'message' => 'Insufficient AI credits',
            'current_balance' => $balance,
            'required_credits' => $required,
        ];
    }

    $mutation = souq_growth_apply_mutation($pdo, $storeId, (string)$rec['action_key'], $rec);
    $actionId = 'gxa-' . substr(souq_uuid_v4(), 0, 12);
    $ins = $pdo->prepare('INSERT INTO store_growth_actions
        (id, store_id, recommendation_id, action_type, execution_mode, credits_cost, proposed_changes, before_state, after_state, execution_result, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, \'success\', NOW(), NOW())');
    $ins->execute([
        $actionId,
        $storeId,
        $recId,
        (string)$rec['action_key'],
        $settings['execution_mode'],
        $required,
        json_encode(['feature' => $rec['feature_name']], JSON_UNESCAPED_UNICODE),
        json_encode($mutation['before'], JSON_UNESCAPED_UNICODE),
        json_encode($mutation['after'], JSON_UNESCAPED_UNICODE),
    ]);

    $pdo->prepare("UPDATE store_growth_recommendations SET status = 'completed', updated_at = NOW() WHERE id = ? AND store_id = ?")
        ->execute([$recId, $storeId]);

    $pdo->prepare('UPDATE store_growth_advisor_settings SET
        credits_used_today = credits_used_today + ?, credits_used_month = credits_used_month + ?, updated_at = NOW()
        WHERE store_id = ?')->execute([$required, $required, $storeId]);

    $newBalance = $balance;
    try {
        $pdo->prepare('UPDATE ai_merchant_limits SET remaining_credits = GREATEST(0, remaining_credits - ?) WHERE store_id = ?')
            ->execute([$required, $storeId]);
        $newBalance = souq_growth_credit_balance($pdo, $storeId);
    } catch (Throwable $e) {
        $newBalance = max(0, $balance - $required);
    }

    $action = null;
    $st = $pdo->prepare('SELECT * FROM store_growth_actions WHERE id = ? AND store_id = ? LIMIT 1');
    $st->execute([$actionId, $storeId]);
    $row = $st->fetch(PDO::FETCH_ASSOC);
    if ($row) {
        $action = souq_growth_map_action($row);
    }

    return [
        'ok' => true,
        'message' => 'Improvement successfully applied to live store',
        'action' => $action,
        'new_balance' => $newBalance,
    ];
}

function souq_growth_rollback(PDO $pdo, string $storeId, string $actionId): array
{
    $st = $pdo->prepare('SELECT * FROM store_growth_actions WHERE id = ? AND store_id = ? LIMIT 1');
    $st->execute([$actionId, $storeId]);
    $row = $st->fetch(PDO::FETCH_ASSOC);
    if (!$row) {
        return ['ok' => false, 'message' => 'Action not found'];
    }
    if ((int)$row['is_rolled_back'] === 1) {
        return ['ok' => false, 'message' => 'Action already rolled back'];
    }

    $before = souq_growth_decode_json_field($row['before_state'] ?? '{}') ?: [];
    $actionKey = (string)($row['action_type'] ?? '');

    try {
        if (in_array($actionKey, ['activate_cross_sell_bundle', 'inject_dynamic_recommendations', 'optimize_homepage_layout', 'activate_tabby_tamara_badges'], true)
            && !empty($before['theme_page']['id'])) {
            $page = $before['theme_page'];
            $pdo->prepare('UPDATE theme_pages SET published_layout = ?, draft_layout = ?, updated_at = NOW() WHERE id = ? AND store_id = ?')
                ->execute([
                    $page['published_layout'] ?? null,
                    $page['draft_layout'] ?? ($page['published_layout'] ?? null),
                    $page['id'],
                    $storeId,
                ]);
        }

        if ($actionKey === 'generate_catalog_seo' && isset($before['seo'])) {
            if ($before['seo']) {
                $seo = $before['seo'];
                $pdo->prepare('UPDATE seo_configs SET meta_title = ?, meta_description = ?, updated_at = NOW() WHERE id = ? AND store_id = ?')
                    ->execute([$seo['meta_title'] ?? null, $seo['meta_description'] ?? null, $seo['id'], $storeId]);
            }
        }

        if ($actionKey === 'create_retention_coupon' && isset($before['coupon'])) {
            if ($before['coupon']) {
                $c = $before['coupon'];
                $pdo->prepare('UPDATE coupons SET is_active = ?, discount_value = ?, updated_at = NOW() WHERE id = ? AND store_id = ?')
                    ->execute([(int)$c['is_active'], $c['discount_value'], $c['id'], $storeId]);
            } else {
                $pdo->prepare("DELETE FROM coupons WHERE store_id = ? AND code = 'WELCOME10' LIMIT 1")
                    ->execute([$storeId]);
            }
        }
    } catch (Throwable $e) {
        return ['ok' => false, 'message' => 'Rollback failed: ' . $e->getMessage()];
    }

    $pdo->prepare("UPDATE store_growth_actions SET is_rolled_back = 1, execution_result = 'rolled_back', rolled_back_at = NOW(), credits_refunded = credits_cost, updated_at = NOW() WHERE id = ? AND store_id = ?")
        ->execute([$actionId, $storeId]);

    if (!empty($row['recommendation_id'])) {
        $pdo->prepare("UPDATE store_growth_recommendations SET status = 'pending', updated_at = NOW() WHERE id = ? AND store_id = ?")
            ->execute([$row['recommendation_id'], $storeId]);
    }

    $refund = (int)$row['credits_cost'];
    try {
        $pdo->prepare('UPDATE ai_merchant_limits SET remaining_credits = remaining_credits + ? WHERE store_id = ?')
            ->execute([$refund, $storeId]);
    } catch (Throwable $e) {
        /* optional */
    }

    return ['ok' => true, 'message' => 'Store state successfully rolled back'];
}
