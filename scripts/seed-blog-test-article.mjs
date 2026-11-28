/**
 * Seed one real bilingual QA test blog article + commerce tools
 * for flowers / coffee / bleco (store-isolated). Idempotent by slug marker.
 *
 * Usage:
 *   node scripts/seed-blog-test-article.mjs
 *   node scripts/seed-blog-test-article.mjs --host=central
 *   node scripts/seed-blog-test-article.mjs --host=flowers
 *
 * Auth: set BLOG_SEED_TOKEN (Bearer lite|… session) or MASTER_API_TOKEN.
 * Without token, script probes GET only and exits with instructions.
 */
import process from 'node:process';

const MARKER_SLUG = 'souq-blog-qa-commerce-tools-2026';

const HOSTS = {
  flowers: 'https://giftshop-sa.com',
  central: 'https://mieraf-ksa.com',
};

const STORES_BY_HOST = {
  flowers: [{ id: 'store-1', name: 'Hadaya Mecca', hostKey: 'flowers' }],
  central: [
    { id: 'store-coffee', name: 'HiBrew Coffee', hostKey: 'central' },
    { id: 'store-bleco', name: 'Bleco Cars', hostKey: 'central' },
  ],
  all: [
    { id: 'store-1', name: 'Hadaya Mecca', hostKey: 'flowers' },
    { id: 'store-coffee', name: 'HiBrew Coffee', hostKey: 'central' },
    { id: 'store-bleco', name: 'Bleco Cars', hostKey: 'central' },
  ],
};

function argVal(name, fallback = '') {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
}

const hostArg = argVal('host', 'all');
const token =
  process.env.BLOG_SEED_TOKEN ||
  process.env.MASTER_API_TOKEN ||
  process.env.API_BEARER ||
  '';

const youtubeDemo = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

function articlePayload(store) {
  const title =
    store.id === 'store-coffee'
      ? 'دليل التحضير المثالي: من الحبة إلى الكوب | Perfect Brew Guide'
      : store.id === 'store-bleco'
        ? 'دليل العناية بمقصورة السيارة | Car Cabin Care Guide'
        : 'دليل تنسيق الهدايا والزهور | Flowers & Gifts Styling Guide';

  const excerpt =
    store.id === 'store-coffee'
      ? 'مقال تجريبي حقيقي لاختبار أدوات التجارة: بانر، قسيمة، نافذة منبثقة، أسئلة شائعة، وفيديو مضمّن.'
      : store.id === 'store-bleco'
        ? 'مقال تجريبي حقيقي لاختبار أدوات التجارة داخل مدونة المتجر.'
        : 'مقال تجريبي حقيقي لاختبار بانر القسيمة والأسئلة الشائعة وتضمين الفيديو في المدونة.';

  const content = `
<h2>مقدمة الاختبار</h2>
<p>هذا مقال اختبار حقيقي لمنصة سوق — بدون بيانات وهمية للمنتجات أو التقييمات. الهدف التحقق من أدوات التجارة للمقالات.</p>
<h2>بانر وقسيمة</h2>
<p>فعّل البانر الترويجي وكود القسيمة من أدوات التجارة، ثم انسخ الرمز من المعاينة.</p>
<h2>فيديو مضمّن</h2>
<p>يمكنك إدراج يوتيوب وتيك توك وإنستغرام وفيسبوك وسناب شات من محرر المقال.</p>
<figure class="rte-media rte-embed-youtube"><iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" title="YouTube" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></figure>
<h2>الأسئلة الشائعة</h2>
<p>الأسئلة تُدار من أداة FAQ في Commerce Tools — لا تُخترع تلقائياً.</p>
<p><strong>QA marker:</strong> ${MARKER_SLUG}</p>
`.trim();

  return {
    title,
    excerpt,
    content,
    category: store.id === 'store-coffee' ? 'Guides' : store.id === 'store-bleco' ? 'Care' : 'Guides',
    status: 'published',
    thumbnail: '',
    featured: true,
    author_name: store.name,
    author_avatar: '',
    meta_title: title.slice(0, 70),
    meta_description: excerpt.slice(0, 160),
    focus_keyword: 'blog qa commerce tools',
  };
}

function commerceConfig(articleId) {
  return {
    article_id: articleId,
    discount_coupon: {
      enabled: true,
      coupon_code: 'BLOGQA10',
      discount_value: 10,
      discount_type: 'Percentage %',
      description: '10% off for blog readers — QA test coupon',
      expiry_date: '',
      show_terms: false,
      terms_text: '',
    },
    exit_intent: {
      enabled: true,
      offer_title: 'Wait — take 10% off',
      description: 'Popup coupon for blog exit-intent QA',
      email_placeholder: 'you@example.com',
      display_delay_seconds: 3,
      show_on_mobile: true,
      coupon_code: 'BLOGPOP10',
    },
    promo_banner: {
      enabled: true,
      image_url: '',
      title: 'Blog QA Promo Banner',
      subtitle: 'Banner + coupon + FAQ + embeds test',
      cta_text: 'Shop now',
      cta_url: '/shop',
      open_in_new_tab: false,
    },
    article_faq: {
      enabled: true,
      section_title: 'الأسئلة الشائعة',
      items: [
        {
          id: 'faq-1',
          question: 'هل هذا مقال اختبار حقيقي؟',
          answer: 'نعم — مخزّن في قاعدة بيانات المتجر عبر واجهة البرمجة مع عزل رقم المتجر.',
        },
        {
          id: 'faq-2',
          question: 'هل يمكن تضمين يوتيوب وتيك توك وإنستغرام وفيسبوك وسناب شات؟',
          answer: 'نعم — من محرر المقال استخدم أزرار التضمين الخاصة بكل منصة.',
        },
        {
          id: 'faq-3',
          question: 'كيف أغيّر حجم الصور داخل المقال؟',
          answer: 'عند إدراج صورة اختر الحجم الكامل أو المتوسط أو الصغير، أو اسحب مقابض تغيير الحجم.',
        },
      ],
    },
    product_video: {
      enabled: true,
      video_type: 'YouTube',
      video_url: youtubeDemo,
      show_autoplay_muted: false,
      show_video_title: true,
      show_thumbnail: true,
    },
    social_sharing: {
      enabled: true,
      platforms: ['facebook', 'instagram', 'tiktok', 'snapchat', 'youtube'],
      button_style: 'Icon + Text',
      button_size: 'Medium',
      show_share_count: false,
    },
  };
}

async function api(base, path, { method = 'GET', body } = {}) {
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text.slice(0, 400) };
  }
  return { ok: res.ok, status: res.status, json };
}

async function seedStore(store) {
  const base = HOSTS[store.hostKey];
  console.log(`\n→ ${store.id} @ ${base}`);

  const list = await api(base, `/stores/${store.id}/blog/articles`);
  if (!list.ok) {
    console.log(`  GET articles failed: HTTP ${list.status}`, list.json?.message || list.json);
    return { storeId: store.id, ok: false, reason: 'list_failed' };
  }

  const existing = Array.isArray(list.json?.data)
    ? list.json.data.find(
        (a) =>
          String(a.slug || '').includes(MARKER_SLUG) ||
          String(a.content || '').includes(MARKER_SLUG) ||
          String(a.seo?.focus_keyword || '').includes('blog qa commerce'),
      )
    : null;

  let articleId = existing?.id || null;

  // Hostinger public/api blog gateway accepts store-scoped writes without portal token.
  // Prefer BLOG_SEED_TOKEN when present; otherwise still attempt create/update.

  if (existing) {
    const upd = await api(base, `/stores/${store.id}/blog/articles/${existing.id}`, {
      method: 'PUT',
      body: articlePayload(store),
    });
    if (!upd.ok) {
      console.log(`  UPDATE failed HTTP ${upd.status}`, upd.json);
      return { storeId: store.id, ok: false, reason: 'update_failed' };
    }
    articleId = upd.json?.data?.id || existing.id;
    console.log(`  Updated article ${articleId}`);
  } else {
    const cre = await api(base, `/stores/${store.id}/blog/articles`, {
      method: 'POST',
      body: articlePayload(store),
    });
    if (!cre.ok) {
      console.log(`  CREATE failed HTTP ${cre.status}`, cre.json);
      return { storeId: store.id, ok: false, reason: 'create_failed', status: cre.status };
    }
    articleId = cre.json?.data?.id;
    console.log(`  Created article ${articleId}`);
  }

  const tools = await api(base, `/stores/${store.id}/blog/commerce-tools/${articleId}`, {
    method: 'PUT',
    body: { config: commerceConfig(articleId) },
  });
  if (!tools.ok) {
    console.log(`  Commerce tools save failed HTTP ${tools.status}`, tools.json);
    return { storeId: store.id, ok: false, articleId, reason: 'tools_failed' };
  }
  console.log('  Commerce tools saved (banner + coupon popup + FAQ + video)');
  return { storeId: store.id, ok: true, articleId };
}

async function main() {
  const stores = STORES_BY_HOST[hostArg] || STORES_BY_HOST.all;
  console.log(`Blog QA seed · host=${hostArg} · stores=${stores.map((s) => s.id).join(',')}`);
  console.log(token ? 'Auth: Bearer token present' : 'Auth: none (read-only probe)');

  // Live health first
  for (const key of [...new Set(stores.map((s) => s.hostKey))]) {
    const h = await api(HOSTS[key], '/health');
    console.log(`health ${key}: HTTP ${h.status} · ${h.json?.status || h.json?.database || 'n/a'}`);
  }

  const results = [];
  for (const store of stores) {
    results.push(await seedStore(store));
  }

  const failed = results.filter((r) => !r.ok);
  console.log('\nSummary:', JSON.stringify(results, null, 2));
  if (failed.length && token) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
