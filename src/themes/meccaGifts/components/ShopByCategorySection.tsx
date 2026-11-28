import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useTenant } from '../../../context/TenantContext';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { isSouqCommonTenant } from '../../souqCommon/isSouqCommonTenant';
import { getDefaultStoreTheme } from '../../../auth/defaultTheme';
import { SOUQ_PLACEHOLDER_CATEGORY } from '../../souqCommon/souqMediaPlaceholders';

export interface ShopByCategorySectionProps {
  templateStyle?: string;
  settings?: Record<string, any>;
}

const FLOWER_SHOP_CATEGORIES = [
  {
    id: 'cat-rom',
    title: 'Romantic Bouquets',
    titleAr: 'باقات رومانسية',
    sub: 'Fresh natural blooms',
    subAr: 'زهور طبيعية فريش',
    image: '/images/hadaya_pink_peonies_1791216156090.jpg',
    categoryKey: 'هدايا رومانسية',
  },
  {
    id: 'cat-lux',
    title: 'Luxury Gifts',
    titleAr: 'هدايا فاخرة',
    sub: 'Curated royal sets',
    subAr: 'أطقم إهداء ملكية',
    image: '/images/hadaya_luxury_gift_set_1791216170853.jpg',
    categoryKey: 'هدايا ملكية فاخرة',
  },
  {
    id: 'cat-sig',
    title: 'Signature Collections',
    titleAr: 'تشكيلات مميزة',
    sub: 'Exquisite arrangements',
    subAr: 'تنسيقات حصرية راقية',
    image: '/images/hadaya_white_roses_bouquet_1791276726730.jpg',
    categoryKey: 'باقات فاخرة',
  },
  {
    id: 'cat-prem',
    title: 'Premium Gifts',
    titleAr: 'هدايا بريميوم',
    sub: 'Executive VIP hampers',
    subAr: 'هدايا كبار الشخصيات',
    image: '/images/hadaya_men_luxury_gift_1791219799100.jpg',
    categoryKey: 'هدايا رجالية',
  },
];

const COFFEE_SHOP_CATEGORIES = [
  {
    id: 'cat-cof-beans',
    title: 'Specialty Coffee Beans',
    titleAr: 'حبوب القهوة المختصة',
    sub: 'Single origin roasted fresh',
    subAr: 'محاصيل سنجل أوريجن طازجة',
    image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=800&q=80',
    categoryKey: 'حبوب القهوة المختصة',
  },
  {
    id: 'cat-cof-pour',
    title: 'Pour-Over V60 Brewing',
    titleAr: 'أدوات التقطير V60',
    sub: 'Drippers, carafes & filters',
    subAr: 'أقماع وفلاتر وسيرفرات مقطرة',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
    categoryKey: 'أدوات التحضير المقطرة',
  },
  {
    id: 'cat-cof-esp',
    title: 'Espresso Equipment',
    titleAr: 'مكائن وإكسسوارات الإسبريسو',
    sub: 'Commercial & home espresso',
    subAr: 'مطاحن دقيقة ومكائن ضغط عالي',
    image: 'https://images.unsplash.com/photo-1509785307050-d4066910ec1e?auto=format&fit=crop&w=800&q=80',
    categoryKey: 'معدات الإسبريسو',
  },
  {
    id: 'cat-cof-cold',
    title: 'Cold Brew & Barista Gear',
    titleAr: 'كولد برو وأكواب باريستا',
    sub: 'Steeped bottles & ceramic cups',
    subAr: 'منقوع بارد وأكواب سيراميك أنيقة',
    image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80',
    categoryKey: 'القهوة الباردة',
  },
];

type ShopCat = {
  id: string;
  title: string;
  titleAr: string;
  sub: string;
  subAr: string;
  image: string;
  categoryKey: string;
};

export const ShopByCategorySection: React.FC<ShopByCategorySectionProps> = ({
  templateStyle,
  settings,
}) => {
  const { language, navigateToCategory, setCurrentPage, setSelectedCategory, builderDevice } = useApp();
  const { activeStore, currentProducts, storeActiveTheme } = useTenant();
  const isAr = language === 'ar';
  const themeId =
    (activeStore?.id && storeActiveTheme?.[activeStore.id]) ||
    getDefaultStoreTheme(activeStore?.id);
  const isCoffee = activeStore?.id === 'store-coffee' || (activeStore?.category && activeStore.category.includes('قهوة'));
  const isSouq = !isCoffee && isSouqCommonTenant(activeStore, themeId);

  const categories = useMemo((): ShopCat[] => {
    if (isCoffee) return COFFEE_SHOP_CATEGORIES;
    if (activeStore?.id === 'store-1') return FLOWER_SHOP_CATEGORIES;

    if (currentProducts && currentProducts.length > 0) {
      const map = new Map<string, ShopCat>();
      currentProducts.forEach((p, idx) => {
        const cat = p.category || 'General';
        const catAr = (p as any).categoryAr || cat;
        if (!map.has(cat)) {
          map.set(cat, {
            id: `cat-dyn-shop-${idx}`,
            title: (p as any).categoryEn || cat,
            titleAr: catAr,
            sub: isSouq ? 'Shop collection' : 'Exclusive Collection',
            subAr: isSouq ? 'تسوق التشكيلة' : 'تشكيلة حصرية',
            image: p.image || (isSouq ? SOUQ_PLACEHOLDER_CATEGORY : '/images/saudi_hero_banner_2.jpg'),
            categoryKey: cat,
          });
        }
      });
      if (map.size >= 1) return Array.from(map.values()).slice(0, 4);
    }
    if (isSouq) return [];
    return FLOWER_SHOP_CATEGORIES;
  }, [isCoffee, isSouq, activeStore?.id, currentProducts]);

  const heading =
    (isAr ? settings?.titleAr : settings?.titleEn) ||
    (isAr ? 'تسوق حسب التصنيف' : 'Shop by Category');
  const ph = settings?.placeholderImage || SOUQ_PLACEHOLDER_CATEGORY;
  const styleKey = String(templateStyle || '').toLowerCase();
  const isOverlay = styleKey.includes('overlay');
  const isCarousel = styleKey.includes('carousel');
  const isRoundedShape = styleKey.includes('circle') || styleKey.includes('rounded') || styleKey.includes('shape');

  const souqFont = { fontFamily: 'var(--souq-font, Tajawal, sans-serif)' } as const;

  const openAll = () => {
    setSelectedCategory(null);
    setCurrentPage('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayCats: ShopCat[] =
    isSouq && categories.length === 0
      ? [1, 2, 3, 4].map((n) => ({
          id: `ph-cat-${n}`,
          title: `Category ${n}`,
          titleAr: `تصنيف ${n}`,
          sub: 'Placeholder',
          subAr: 'صورة تجريبية',
          image: ph,
          categoryKey: '',
        }))
      : categories;

  if (isSouq) {
    const gridClass =
      builderDevice === 'mobile'
        ? 'grid-cols-2 gap-3.5'
        : builderDevice === 'tablet'
          ? 'grid-cols-2 sm:grid-cols-3 gap-4'
          : 'grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6';

    return (
      <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto" style={souqFont}>
        <div className="flex items-center justify-between mb-8 pb-3 border-b border-[color-mix(in_srgb,var(--souq-primary,#0d9488)_14%,#e5e7eb)]">
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--souq-text,#111827)]">{heading}</h2>
          <button
            type="button"
            onClick={openAll}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--souq-primary,#0d9488)] hover:text-[var(--souq-primary-deep,#0f766e)] transition-colors cursor-pointer group"
          >
            <span>{isAr ? 'عرض الكل' : 'View All'}</span>
            {isAr ? (
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            ) : (
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            )}
          </button>
        </div>

        <div
          className={
            isCarousel
              ? 'flex gap-4 overflow-x-auto pb-2 souq-slider-scroll'
              : `grid ${gridClass}`
          }
        >
          {displayCats.map((cat) => {
            const clickable = Boolean(cat.categoryKey);
            const imgShape = isRoundedShape
              ? 'rounded-full aspect-square'
              : isOverlay
                ? 'rounded-2xl aspect-[4/5]'
                : 'rounded-xl sm:rounded-2xl aspect-square';

            return (
              <div
                key={cat.id}
                onClick={() => {
                  if (clickable) navigateToCategory(cat.categoryKey);
                }}
                className={`group bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-[color-mix(in_srgb,var(--souq-primary,#0d9488)_12%,#e5e7eb)] shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col items-center text-center hover:-translate-y-1 ${
                  clickable ? 'cursor-pointer' : 'cursor-default'
                } ${isCarousel ? 'min-w-[160px] sm:min-w-[200px] shrink-0' : ''} ${
                  isOverlay ? 'relative overflow-hidden p-0 border-0' : ''
                }`}
              >
                {isOverlay ? (
                  <>
                    <div className={`w-full ${imgShape} overflow-hidden bg-[color-mix(in_srgb,var(--souq-primary,#0d9488)_8%,#f8fafc)]`}>
                      <img
                        src={cat.image || ph}
                        alt={isAr ? cat.titleAr : cat.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_srgb,var(--souq-primary-deep,#0f766e)_88%,#000)] via-transparent to-transparent pointer-events-none" />
                    <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 text-white">
                      <h3 className="text-sm sm:text-base font-bold">{isAr ? cat.titleAr : cat.title}</h3>
                      <p className="text-[11px] opacity-90 mt-0.5">{isAr ? cat.subAr : cat.sub}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      className={`w-full ${imgShape} overflow-hidden bg-[color-mix(in_srgb,var(--souq-primary,#0d9488)_8%,#f8fafc)] mb-4 ${
                        isRoundedShape ? 'w-28 h-28 sm:w-32 sm:h-32' : ''
                      }`}
                    >
                      <img
                        src={cat.image || ph}
                        alt={isAr ? cat.titleAr : cat.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <h3 className="text-sm sm:text-base md:text-lg font-extrabold text-[var(--souq-text,#111827)] tracking-tight group-hover:text-[var(--souq-primary,#0d9488)] transition-colors">
                      {isAr ? cat.titleAr : cat.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--souq-text-muted,#64748b)] mt-1 font-medium flex items-center justify-center gap-1 group-hover:text-[var(--souq-accent,#ca8a04)] transition-colors">
                      <span>{isAr ? cat.subAr : cat.sub}</span>
                      <span className="group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform text-[11px]">
                        {isAr ? <ArrowLeft className="w-3.5 h-3.5 inline" /> : <ArrowRight className="w-3.5 h-3.5 inline" />}
                      </span>
                    </p>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-1.5 mt-8">
          <div className="w-10 h-1 rounded-full bg-[var(--souq-primary,#0d9488)]" />
          <div className="w-2.5 h-1 rounded-full bg-[color-mix(in_srgb,var(--souq-primary,#0d9488)_25%,#e5e7eb)]" />
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8 pb-3 border-b border-[#ece7de]">
        <h2 className="text-2xl sm:text-3xl font-bold font-serif text-[#102a1c]">
          {isAr ? 'تسوق حسب التصنيف' : 'Shop by Category'}
        </h2>

        <button
          type="button"
          onClick={openAll}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#102a1c] hover:text-[#b8860b] transition-colors cursor-pointer group"
        >
          <span>{isAr ? 'عرض الكل' : 'View All'}</span>
          {isAr ? (
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          ) : (
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          )}
        </button>
      </div>

      <div
        className={`grid ${
          builderDevice === 'mobile'
            ? 'grid-cols-2 gap-3.5'
            : builderDevice === 'tablet'
              ? 'grid-cols-2 sm:grid-cols-3 gap-4'
              : 'grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6'
        }`}
      >
        {categories.map((cat) => (
          <div
            key={cat.id}
            onClick={() => navigateToCategory(cat.categoryKey)}
            className="group bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-[#eee8df] shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col items-center text-center cursor-pointer hover:-translate-y-1"
          >
            <div className="w-full aspect-square rounded-xl sm:rounded-2xl overflow-hidden bg-[#faf8f5] mb-4">
              <img
                src={cat.image}
                alt={isAr ? cat.titleAr : cat.title}
                className="w-full h-full object-cover group-hover:scale-106 transition-transform duration-500"
                loading="lazy"
                decoding="async"
              />
            </div>

            <h3 className="text-base sm:text-lg md:text-xl font-extrabold font-serif text-[#102a1c] tracking-tight group-hover:text-[#0d2f24] transition-colors">
              {isAr ? cat.titleAr : cat.title}
            </h3>

            <p className="text-xs sm:text-sm text-[#70685c] mt-1 font-medium flex items-center justify-center gap-1 group-hover:text-[#b8860b] transition-colors">
              <span>{isAr ? cat.subAr : cat.sub}</span>
              <span className="group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform text-[11px]">
                {isAr ? <ArrowLeft className="w-3.5 h-3.5 inline" /> : <ArrowRight className="w-3.5 h-3.5 inline" />}
              </span>
            </p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-1.5 mt-8">
        <div className="w-10 h-1 bg-[#d4af37] rounded-full" />
        <div className="w-2.5 h-1 bg-[#d6cfc0] rounded-full" />
      </div>
    </section>
  );
};
