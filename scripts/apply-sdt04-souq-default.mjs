/**
 * SDT-04: Live apply for store-souq-default
 * - Force theme-souq-common-retail (store_themes + store_settings)
 * - Reset published/draft builder blocks (placeholders, no Unsplash)
 * - Replace starter product/category image URLs with Souq placeholders
 * - Strip fake rating decoration on template products
 *
 * Usage: node scripts/apply-sdt04-souq-default.mjs
 * Needs root .env DB_* for central Hostinger MySQL.
 */
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const STORE_ID = 'store-souq-default';
const THEME_ID = 'theme-souq-common-retail';
const PLACEHOLDER_HERO = '/images/souq-placeholder-hero.svg';
const PLACEHOLDER_MEDIA = '/images/souq-placeholder-media.svg';

async function loadBlocks() {
  // Keep in sync with src/themes/souqCommon/defaultHomeBlocks.ts
  const nameEn = 'Souq Default Store';
  const nameAr = 'متجر سوق الافتراضي';
  const accent = '#0f766e';
  return [
    {
      id: 'header',
      type: 'header',
      titleEn: `Store Header (${nameEn})`,
      titleAr: `رأس المتجر والقائمة (${nameAr})`,
      visible: true,
      templateStyle: 'header-souq-common',
      settings: {
        bgColor: '#ffffff',
        textColor: '#272a32',
        accentColor: accent,
        stickyHeader: true,
      },
    },
    {
      id: 'brand_logos',
      type: 'brand_logos',
      titleEn: 'Brand Offers & Marquee Banner',
      titleAr: 'شريط العروض والضمانات المتحرك',
      visible: true,
      templateStyle: 'marquee-brand-logos',
      settings: { speed: 'normal' },
    },
    {
      id: 'hero_slider',
      type: 'hero_slider',
      titleEn: 'Hero Slider',
      titleAr: 'شريط الواجهة الرئيسي',
      visible: true,
      templateStyle: 'hero-souq-common',
      settings: {
        slides: [
          {
            imageUrl: PLACEHOLDER_HERO,
            titleEn: `Welcome to ${nameEn}`,
            titleAr: `مرحباً بكم في ${nameAr}`,
            subtitleEn: 'Quality products with fast delivery across Saudi Arabia',
            subtitleAr: 'منتجات موثوقة وتوصيل سريع لجميع مدن المملكة',
            ctaEn: 'Shop now',
            ctaAr: 'تسوق الآن',
            ctaHref: '/shop',
          },
          {
            imageUrl: PLACEHOLDER_MEDIA,
            titleEn: 'Shop with Confidence in KSA',
            titleAr: 'تسوق بثقة في المملكة',
            subtitleEn: 'Secure payments · Nationwide shipping',
            subtitleAr: 'دفع آمن · شحن لكل مناطق المملكة',
            ctaEn: 'Browse catalog',
            ctaAr: 'تصفح الكتالوج',
            ctaHref: '/shop',
          },
        ],
      },
    },
    {
      id: 'store_features_bar',
      type: 'store_features_bar',
      titleEn: 'Store Features',
      titleAr: 'مميزات المتجر',
      visible: true,
      templateStyle: 'classic_cards',
      settings: {
        selected_template: 'classic_cards',
        titleEn: 'Why shop with us?',
        titleAr: 'لماذا تتسوق معنا؟',
      },
    },
    {
      id: 'circle_categories',
      type: 'circle_categories',
      titleEn: 'Categories',
      titleAr: 'التصنيفات السريعة',
      visible: true,
      templateStyle: 'cats-souq-common',
      settings: {
        titleEn: 'Shop by category',
        titleAr: 'تسوق حسب التصنيف',
      },
    },
    {
      id: 'product_tabs',
      type: 'product_tabs',
      titleEn: 'Latest Products & Tabs',
      titleAr: 'أحدث المنتجات والعروض',
      visible: true,
      templateStyle: 'prod-tabs-slider',
      settings: {
        titleEn: 'New Arrivals & Highlights',
        titleAr: 'أحدث التشكيلات والعروض',
        subtitleEn: 'Explore carefully chosen quality products',
        subtitleAr: 'تشكيلة مختارة تلبي أعلى معايير الجودة',
        limit: 8,
        layout: 'slider',
      },
    },
    {
      id: 'featured_products',
      type: 'featured_products',
      titleEn: 'Featured Products',
      titleAr: 'منتجات مميزة',
      visible: true,
      templateStyle: 'featured-grid',
      settings: {
        titleEn: 'Featured Products',
        titleAr: 'منتجات مميزة',
        subtitleEn: 'Top trending items in our store',
        subtitleAr: 'أفضل المنتجات الأكثر طلباً في متجرنا',
        limit: 8,
        columns: 4,
        layout: 'grid',
      },
    },
    {
      id: 'curated_showcase',
      type: 'curated_showcase',
      titleEn: 'Curated Showcase',
      titleAr: 'تشكيلات مختارة بعناية',
      visible: true,
      templateStyle: 'curated-showcase-grid',
      settings: {
        titleEn: 'Curated Collections',
        titleAr: 'تشكيلات مختارة بعناية',
      },
    },
    {
      id: 'product_videos',
      type: 'product_videos',
      titleEn: 'Product Lifestyle & Video Reels',
      titleAr: 'فيديوهات وتجارب المنتجات الحية',
      visible: true,
      templateStyle: 'social-video-reels',
      settings: {
        titleEn: 'Products in Action',
        titleAr: 'لحظات استثنائية تنبض بالحياة',
      },
    },
    {
      id: 'promo_countdown_banner',
      type: 'promo_countdown_banner',
      titleEn: 'Special Offer',
      titleAr: 'عرض خاص مع عداد تنازلي',
      visible: true,
      templateStyle: 'countdown-simple',
      settings: {
        titleEn: 'Limited-time offer',
        titleAr: 'عرض لفترة محدودة',
      },
    },
    {
      id: 'promo_banners_pair',
      type: 'promo_banners_pair',
      titleEn: 'Promotional Banners Pair',
      titleAr: 'بانرات العروض الترويجية',
      visible: true,
      templateStyle: 'promo-banners-pair',
      settings: {},
    },
    {
      id: 'metrics_section',
      type: 'metrics_section',
      titleEn: 'Store Statistics',
      titleAr: 'إحصائيات وضمانات المتجر',
      visible: true,
      templateStyle: 'classic_cards',
      settings: {
        selected_template: 'classic_cards',
        titleEn: 'Store at a glance',
        titleAr: 'نظرة على المتجر',
        useRealStoreCounts: true,
      },
    },
    {
      id: 'testimonials',
      type: 'testimonials',
      titleEn: 'Customer Reviews',
      titleAr: 'آراء وتقييمات العملاء',
      visible: true,
      templateStyle: 'reviews-simple',
      settings: {},
    },
    {
      id: 'magazine_section',
      type: 'magazine_section',
      titleEn: 'Store Magazine & Articles',
      titleAr: 'مقالات ومدونة المتجر',
      visible: true,
      templateStyle: 'mag-editorial-4col',
      settings: {},
    },
    {
      id: 'faq',
      type: 'faq',
      titleEn: 'Frequently Asked Questions',
      titleAr: 'الأسئلة الشائعة والأجوبة',
      visible: true,
      templateStyle: 'faq-accordion-clean',
      settings: {},
    },
    {
      id: 'newsletter',
      type: 'newsletter',
      titleEn: 'Newsletter',
      titleAr: 'النشرة البريدية والعروض',
      visible: true,
      templateStyle: 'newsletter-simple',
      settings: {
        titleEn: 'Get offers & new arrivals',
        titleAr: 'احصل على العروض والمنتجات الجديدة',
      },
    },
    {
      id: 'footer',
      type: 'footer',
      titleEn: `Store Footer (${nameEn})`,
      titleAr: `تذييل المتجر (${nameAr})`,
      visible: true,
      templateStyle: 'footer-souq-common',
      settings: {},
    },
  ];
}

function parseJson(v, fallback = {}) {
  if (v && typeof v === 'object') return v;
  if (typeof v !== 'string' || !v.trim()) return fallback;
  try {
    return JSON.parse(v);
  } catch {
    return fallback;
  }
}

async function main() {
  const required = ['DB_HOST', 'DB_USERNAME', 'DB_PASSWORD', 'DB_DATABASE'];
  for (const k of required) {
    if (!process.env[k]) {
      console.error(`Missing ${k} in .env`);
      process.exit(1);
    }
  }

  const c = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    port: Number(process.env.DB_PORT || 3306),
    ssl: { rejectUnauthorized: false },
  });

  console.log('Connected central MySQL');
  const blocks = await loadBlocks();
  console.log('canonical blocks', blocks.length);

  // 1) store_themes
  const [themeRows] = await c.query(
    'SELECT id, theme_id, settings FROM store_themes WHERE store_id = ? LIMIT 1',
    [STORE_ID],
  );
  if (!themeRows.length) {
    console.error('No store_themes row for', STORE_ID);
    await c.end();
    process.exit(1);
  }
  const themeRow = themeRows[0];
  const settings = parseJson(themeRow.settings, {});
  settings.builder = {
    published_blocks: blocks,
    draft_blocks: blocks,
    published_at: new Date().toISOString(),
  };
  settings.theme_published_at = new Date().toISOString();

  await c.query('UPDATE store_themes SET theme_id = ?, settings = ? WHERE id = ?', [
    THEME_ID,
    JSON.stringify(settings),
    themeRow.id,
  ]);
  console.log('✓ store_themes theme_id + 17 blocks (placeholders)');

  // 2) store_settings active theme
  const [setCols] = await c.query('SHOW COLUMNS FROM store_settings');
  const setColNames = setCols.map((r) => r.Field);
  const [setRows] = await c.query('SELECT * FROM store_settings WHERE store_id = ? LIMIT 1', [
    STORE_ID,
  ]);
  if (setRows.length) {
    const bag = parseJson(setRows[0].settings, {});
    bag.active_theme_id = THEME_ID;
    bag.theme_id = THEME_ID;
    if (setColNames.includes('active_theme_id')) {
      await c.query(
        'UPDATE store_settings SET settings = ?, active_theme_id = ? WHERE store_id = ?',
        [JSON.stringify(bag), THEME_ID, STORE_ID],
      );
    } else {
      await c.query('UPDATE store_settings SET settings = ? WHERE store_id = ?', [
        JSON.stringify(bag),
        STORE_ID,
      ]);
    }
    console.log('✓ store_settings active_theme_id');
  } else {
    console.log('· store_settings row missing (skip)');
  }

  // 3) products: placeholder images, no fake ratings
  const [prodCols] = await c.query('SHOW COLUMNS FROM products');
  const prodNames = prodCols.map((r) => r.Field);
  const galleryJson = JSON.stringify([PLACEHOLDER_MEDIA]);

  let prodSql = `UPDATE products SET image_url = ?`;
  const prodParams = [PLACEHOLDER_MEDIA];
  if (prodNames.includes('image')) {
    prodSql += `, image = ?`;
    prodParams.push(PLACEHOLDER_MEDIA);
  }
  if (prodNames.includes('gallery_urls')) {
    prodSql += `, gallery_urls = ?`;
    prodParams.push(galleryJson);
  }
  if (prodNames.includes('images')) {
    prodSql += `, images = ?`;
    prodParams.push(galleryJson);
  }
  if (prodNames.includes('rating')) {
    prodSql += `, rating = NULL`;
  }
  if (prodNames.includes('reviews_count')) {
    prodSql += `, reviews_count = 0`;
  }
  prodSql += ` WHERE store_id = ?`;
  prodParams.push(STORE_ID);
  const [prodUpd] = await c.query(prodSql, prodParams);
  console.log('✓ products placeholders', prodUpd.affectedRows);

  // 4) categories placeholders
  try {
    const [catUpd] = await c.query(
      'UPDATE categories SET image_url = ? WHERE store_id = ?',
      [PLACEHOLDER_MEDIA, STORE_ID],
    );
    console.log('✓ categories placeholders', catUpd.affectedRows);
  } catch (e) {
    console.log('· categories update skip', e.message);
  }

  // Verify
  const [vTheme] = await c.query(
    'SELECT theme_id FROM store_themes WHERE store_id = ? LIMIT 1',
    [STORE_ID],
  );
  const [vProd] = await c.query(
    'SELECT id, image_url FROM products WHERE store_id = ? LIMIT 4',
    [STORE_ID],
  );
  console.log('verify theme_id', vTheme[0]?.theme_id);
  console.log(
    'verify product images',
    vProd.map((p) => ({ id: p.id, image_url: p.image_url })),
  );

  await c.end();
  console.log('SDT-04 MySQL apply OK — still need deploy for SVG assets + public/api/index.php');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
