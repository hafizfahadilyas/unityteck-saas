/**
 * SDT-08: Live apply for store-souq-default
 * - Force theme-souq-common-retail
 * - Reset published/draft builder to 23 canonical blocks (placeholders only)
 * - Ensure 4 categories + 6 starter products with placeholder images
 *
 * Usage: node scripts/apply-sdt08-souq-default.mjs
 * Mirror: src/themes/souqCommon/defaultHomeBlocks.ts
 */
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const STORE_ID = 'store-souq-default';
const THEME_ID = 'theme-souq-common-retail';
const P = {
  hero: '/images/souq-placeholder-hero.svg',
  media: '/images/souq-placeholder-media.svg',
  product: '/images/souq-placeholder-product.svg',
  category: '/images/souq-placeholder-category.svg',
  video: '/images/souq-placeholder-video.svg',
  banner: '/images/souq-placeholder-banner.svg',
  blog: '/images/souq-placeholder-blog.svg',
};

function rid(prefix) {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

function loadBlocks() {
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
      settings: { bgColor: '#ffffff', textColor: '#272a32', accentColor: accent, stickyHeader: true },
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
      titleEn: 'Advanced Slider — Classic Hero',
      titleAr: 'الشريط المتقدم — كلاسيكي',
      visible: true,
      templateStyle: 'hero-classic',
      settings: {
        autoPlay: true,
        transition: 'fade',
        transitionDuration: 5,
        slides: [
          {
            imageUrl: P.hero,
            mobileImageUrl: P.media,
            titleEn: `Welcome to ${nameEn}`,
            titleAr: `مرحباً بكم في ${nameAr}`,
            subtitleEn: 'Quality products with fast delivery across Saudi Arabia',
            subtitleAr: 'منتجات موثوقة وتوصيل سريع لجميع مدن المملكة',
            ctaEn: 'Shop now',
            ctaAr: 'تسوق الآن',
            ctaHref: '/shop',
            type: 'image',
          },
          {
            imageUrl: P.media,
            mobileImageUrl: P.banner,
            titleEn: 'Shop with Confidence in KSA',
            titleAr: 'تسوق بثقة في المملكة',
            subtitleEn: 'Secure payments · Nationwide shipping',
            subtitleAr: 'دفع آمن · شحن لكل مناطق المملكة',
            ctaEn: 'Browse catalog',
            ctaAr: 'تصفح الكتالوج',
            ctaHref: '/shop',
            type: 'image',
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
      titleEn: 'Categories — Circular',
      titleAr: 'التصنيفات — دائرية',
      visible: true,
      templateStyle: 'cats-circular',
      settings: {
        titleEn: 'Shop by category',
        titleAr: 'تسوق حسب التصنيف',
        placeholderImage: P.category,
      },
    },
    {
      id: 'shop_by_category',
      type: 'shop_by_category',
      titleEn: 'Categories — Cards',
      titleAr: 'التصنيفات — بطاقات',
      visible: true,
      templateStyle: 'cats-cards-simple',
      settings: {
        titleEn: 'Browse collections',
        titleAr: 'تصفح التشكيلات',
        placeholderImage: P.category,
      },
    },
    {
      id: 'product_tabs',
      type: 'product_tabs',
      titleEn: 'Latest Products — Slider',
      titleAr: 'أحدث المنتجات — منزلق',
      visible: true,
      templateStyle: 'prod-tabs-slider',
      settings: {
        titleEn: 'New Arrivals',
        titleAr: 'وصل حديثاً',
        subtitleEn: 'Six latest products from your catalog',
        subtitleAr: 'ستة من أحدث منتجات كتالوجك',
        limit: 6,
        layout: 'slider',
        placeholderImage: P.product,
      },
    },
    {
      id: 'featured_products',
      type: 'featured_products',
      titleEn: 'Featured Products — Grid',
      titleAr: 'منتجات مميزة — شبكة',
      visible: true,
      templateStyle: 'featured-grid',
      settings: {
        titleEn: 'Featured Products',
        titleAr: 'منتجات مميزة',
        subtitleEn: 'Six products in a clean grid',
        subtitleAr: 'ستة منتجات في شبكة واضحة',
        limit: 6,
        columns: 3,
        layout: 'grid',
        placeholderImage: P.product,
      },
    },
    {
      id: 'featured_products_carousel',
      type: 'featured_products',
      titleEn: 'Animated Products — Carousel',
      titleAr: 'منتجات متحركة — كاروسيل',
      visible: true,
      templateStyle: 'featured-slider',
      settings: {
        titleEn: 'Trending Products',
        titleAr: 'المنتجات الرائجة',
        subtitleEn: 'Carousel of six catalog products',
        subtitleAr: 'عرض متحرك لستة منتجات من الكتالوج',
        limit: 6,
        columns: 3,
        layout: 'slider',
        cardVariantMode: 'mixed',
        autoPlay: true,
        placeholderImage: P.product,
      },
    },
    {
      id: 'best_sellers',
      type: 'best_sellers',
      titleEn: 'Top Selling Products',
      titleAr: 'الأكثر مبيعاً',
      visible: true,
      templateStyle: 'prod-best-sellers-grid',
      settings: {
        titleEn: 'Top selling products',
        titleAr: 'الأكثر مبيعاً',
        subtitleEn: 'Most ordered items from your catalog',
        subtitleAr: 'المنتجات الأكثر طلباً من عملائك',
        limit: 6,
        columns: 3,
        layout: 'slider',
        cardVariantMode: 'mixed',
        placeholderImage: P.product,
      },
    },
    {
      id: 'trending_this_week',
      type: 'trending_this_week',
      titleEn: 'Top Trending This Week',
      titleAr: 'الأكثر رواجاً هذا الأسبوع',
      visible: true,
      templateStyle: 'trending-week-slider',
      settings: {
        titleEn: 'Trending this week',
        titleAr: 'الأكثر رواجاً هذا الأسبوع',
        subtitleEn: 'Popular picks from your store',
        subtitleAr: 'اختيارات شائعة من متجرك',
        limit: 6,
        placeholderImage: P.product,
      },
    },
    {
      id: 'detailed_products',
      type: 'detailed_products',
      titleEn: 'Detailed Products',
      titleAr: 'المنتجات التفصيلية',
      visible: true,
      templateStyle: 'detailed-luxury-showcase',
      settings: {
        titleEn: 'Product details showcase',
        titleAr: 'عرض تفاصيل المنتجات',
        placeholderImage: P.product,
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
        placeholderImage: P.media,
      },
    },
    {
      id: 'product_videos',
      type: 'product_videos',
      titleEn: 'Product Videos',
      titleAr: 'فيديوهات المنتجات',
      visible: true,
      templateStyle: 'video-grid-gallery',
      settings: {
        titleEn: 'Products in Action',
        titleAr: 'المنتجات في الحركة',
        placeholderImage: P.video,
      },
    },
    {
      id: 'promo_countdown_banner',
      type: 'promo_countdown_banner',
      titleEn: 'Special Offer Countdown',
      titleAr: 'عرض خاص مع عداد تنازلي',
      visible: true,
      templateStyle: 'countdown-simple',
      settings: {
        titleEn: 'Limited-time offer',
        titleAr: 'عرض لفترة محدودة',
        bgImage: P.banner,
      },
    },
    {
      id: 'promo_banners_pair',
      type: 'promo_banners_pair',
      titleEn: 'Promotional Banners Pair',
      titleAr: 'بانرات العروض الترويجية',
      visible: true,
      templateStyle: 'promo-banners-pair',
      settings: {
        banner1Image: P.banner,
        banner2Image: P.media,
        banner1TitleEn: 'Season collection',
        banner1TitleAr: 'تشكيلة الموسم',
        banner2TitleEn: 'New arrivals',
        banner2TitleAr: 'وصل حديثاً',
      },
    },
    {
      id: 'promo_banner_wide',
      type: 'promo_banners_pair',
      titleEn: 'Full-width Promo Banner',
      titleAr: 'بانر ترويجي بعرض كامل',
      visible: true,
      templateStyle: 'promo-banner',
      settings: {
        banner1Image: P.hero,
        banner1TitleEn: 'Shop the collection',
        banner1TitleAr: 'تسوق التشكيلة',
        single: true,
      },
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
      titleEn: 'Store Blog',
      titleAr: 'مدونة المتجر',
      visible: true,
      templateStyle: 'mag-editorial-magazine',
      settings: { placeholderImage: P.blog },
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

async function ensureCategories(c) {
  const [rows] = await c.query(
    'SELECT id, slug FROM categories WHERE store_id = ? ORDER BY sort_order ASC',
    [STORE_ID],
  );
  const bySlug = new Map(rows.map((r) => [String(r.slug || '').toLowerCase(), r]));
  const wanted = [
    { name: 'Featured', name_ar: 'مميز', slug: 'featured', sort: 1 },
    { name: 'General', name_ar: 'عام', slug: 'general', sort: 2 },
    { name: 'Offers', name_ar: 'عروض', slug: 'offers', sort: 3 },
    { name: 'New', name_ar: 'جديد', slug: 'new', sort: 4 },
  ];
  const ids = {};
  for (const w of wanted) {
    if (bySlug.has(w.slug)) {
      ids[w.slug] = bySlug.get(w.slug).id;
      await c.query('UPDATE categories SET image_url = ?, name = ?, name_ar = ?, is_active = 1 WHERE id = ?', [
        P.category,
        w.name,
        w.name_ar,
        ids[w.slug],
      ]);
      continue;
    }
    const id = rid('cat');
    await c.query(
      `INSERT INTO categories (id, store_id, name, name_ar, slug, image_url, sort_order, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
      [id, STORE_ID, w.name, w.name_ar, w.slug, P.category, w.sort],
    );
    ids[w.slug] = id;
    console.log('+ category', w.slug);
  }
  return ids;
}

async function ensureProducts(c, catIds) {
  const [prodCols] = await c.query('SHOW COLUMNS FROM products');
  const cols = new Set(prodCols.map((r) => r.Field));
  const [existing] = await c.query('SELECT id, slug FROM products WHERE store_id = ?', [STORE_ID]);
  const bySlug = new Map(existing.map((r) => [String(r.slug || '').toLowerCase(), r]));

  const defs = [
    {
      name: 'Starter Featured Product',
      name_ar: 'منتج مميز للبداية',
      slug: 'starter-featured',
      sku: 'SOUQ-START-01',
      price: 99,
      cat: 'featured',
      featured: true,
    },
    {
      name: 'Starter Best Seller',
      name_ar: 'الأكثر مبيعاً — بداية',
      slug: 'starter-best-seller',
      sku: 'SOUQ-START-02',
      price: 149,
      cat: 'featured',
      featured: true,
    },
    {
      name: 'Starter New Arrival',
      name_ar: 'وصل حديثاً — بداية',
      slug: 'starter-new-arrival',
      sku: 'SOUQ-START-03',
      price: 79,
      cat: 'general',
      featured: false,
    },
    {
      name: 'Starter Gift Set',
      name_ar: 'طقم هدية للبداية',
      slug: 'starter-gift-set',
      sku: 'SOUQ-START-04',
      price: 199,
      cat: 'general',
      featured: false,
    },
    {
      name: 'Starter Offer Item',
      name_ar: 'منتج عرض للبداية',
      slug: 'starter-offer',
      sku: 'SOUQ-START-05',
      price: 59,
      cat: 'offers',
      featured: false,
    },
    {
      name: 'Starter Everyday Item',
      name_ar: 'منتج يومي للبداية',
      slug: 'starter-everyday',
      sku: 'SOUQ-START-06',
      price: 89,
      cat: 'new',
      featured: false,
    },
  ];

  for (const d of defs) {
    if (bySlug.has(d.slug)) {
      const id = bySlug.get(d.slug).id;
      let sql = 'UPDATE products SET image_url = ?, name = ?, name_ar = ?, price = ?, category_id = ?, category = ?, category_ar = ?, status = ?';
      const params = [
        P.product,
        d.name,
        d.name_ar,
        d.price,
        catIds[d.cat],
        d.cat === 'featured' ? 'Featured' : d.cat === 'offers' ? 'Offers' : d.cat === 'new' ? 'New' : 'General',
        d.cat === 'featured' ? 'مميز' : d.cat === 'offers' ? 'عروض' : d.cat === 'new' ? 'جديد' : 'عام',
        'published',
      ];
      if (cols.has('image')) {
        sql += ', image = ?';
        params.push(P.product);
      }
      if (cols.has('is_featured')) {
        sql += ', is_featured = ?';
        params.push(d.featured ? 1 : 0);
      }
      if (cols.has('is_active')) {
        sql += ', is_active = 1';
      }
      if (cols.has('rating')) sql += ', rating = NULL';
      if (cols.has('reviews_count')) sql += ', reviews_count = 0';
      sql += ' WHERE id = ?';
      params.push(id);
      await c.query(sql, params);
      continue;
    }

    const id = rid('prod');
    const fields = ['id', 'store_id', 'category_id', 'name', 'name_ar', 'slug', 'description', 'price', 'sku', 'stock', 'category', 'category_ar', 'image_url', 'status'];
    const values = [
      id,
      STORE_ID,
      catIds[d.cat],
      d.name,
      d.name_ar,
      d.slug,
      'Replace this starter product with your real catalog. Souq Platform default seed.',
      d.price,
      `${d.sku}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      25,
      d.cat === 'featured' ? 'Featured' : d.cat === 'offers' ? 'Offers' : d.cat === 'new' ? 'New' : 'General',
      d.cat === 'featured' ? 'مميز' : d.cat === 'offers' ? 'عروض' : d.cat === 'new' ? 'جديد' : 'عام',
      P.product,
      'published',
    ];
    if (cols.has('image')) {
      fields.push('image');
      values.push(P.product);
    }
    if (cols.has('is_featured')) {
      fields.push('is_featured');
      values.push(d.featured ? 1 : 0);
    }
    if (cols.has('is_active')) {
      fields.push('is_active');
      values.push(1);
    }
    if (cols.has('published_at')) {
      fields.push('published_at');
      values.push(new Date());
    }
    if (cols.has('created_at')) {
      fields.push('created_at');
      values.push(new Date());
    }
    if (cols.has('updated_at')) {
      fields.push('updated_at');
      values.push(new Date());
    }
    const placeholders = fields.map(() => '?').join(',');
    await c.query(`INSERT INTO products (${fields.join(',')}) VALUES (${placeholders})`, values);
    console.log('+ product', d.slug);
  }

  // Normalize any other products on this template store to placeholders (no stock CDN)
  let norm = 'UPDATE products SET image_url = ?';
  const nparams = [P.product];
  if (cols.has('image')) {
    norm += ', image = ?';
    nparams.push(P.product);
  }
  if (cols.has('rating')) norm += ', rating = NULL';
  if (cols.has('reviews_count')) norm += ', reviews_count = 0';
  norm += ' WHERE store_id = ?';
  nparams.push(STORE_ID);
  await c.query(norm, nparams);

  const [countRows] = await c.query('SELECT COUNT(*) AS c FROM products WHERE store_id = ?', [STORE_ID]);
  return Number(countRows[0]?.c || 0);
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
  const blocks = loadBlocks();
  if (blocks.length !== 23) {
    console.error('Expected 23 blocks, got', blocks.length);
    process.exit(1);
  }
  const encoded = JSON.stringify(blocks);
  if (/unsplash/i.test(encoded)) {
    console.error('Unsplash found in blocks — abort');
    process.exit(1);
  }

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
  settings.theme_id = THEME_ID;

  await c.query('UPDATE store_themes SET theme_id = ?, settings = ? WHERE id = ?', [
    THEME_ID,
    JSON.stringify(settings),
    themeRow.id,
  ]);
  console.log('✓ store_themes + 21 blocks');

  try {
    const [setCols] = await c.query('SHOW COLUMNS FROM store_settings');
    const setColNames = setCols.map((r) => r.Field);
    const [setRows] = await c.query('SELECT * FROM store_settings WHERE store_id = ? LIMIT 1', [STORE_ID]);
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
    }
  } catch (e) {
    console.log('· store_settings skip', e.message);
  }

  const catIds = await ensureCategories(c);
  console.log('✓ categories', Object.keys(catIds).join(','));
  const productCount = await ensureProducts(c, catIds);
  console.log('✓ products count', productCount);

  const [vTheme] = await c.query(
    'SELECT theme_id, settings FROM store_themes WHERE store_id = ? LIMIT 1',
    [STORE_ID],
  );
  const vSettings = parseJson(vTheme[0]?.settings, {});
  const vBlocks = vSettings?.builder?.published_blocks || [];
  console.log('verify theme_id', vTheme[0]?.theme_id, 'blocks', vBlocks.length);

  await c.end();
  console.log('SDT-08 MySQL apply OK');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
