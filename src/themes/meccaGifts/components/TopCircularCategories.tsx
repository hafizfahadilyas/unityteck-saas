import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useTenant } from '../../../context/TenantContext';
import { useStorefrontCategories } from '../../../hooks/useStorefrontCategories';
import { ArrowLeft, ArrowRight, Edit3 } from 'lucide-react';
import { handleImageError, FALLBACK_PRODUCT_IMAGE } from '../../../utils/imageFallback';
import { isSouqCommonTenant } from '../../souqCommon/isSouqCommonTenant';
import { getDefaultStoreTheme } from '../../../auth/defaultTheme';
import { SOUQ_PLACEHOLDER_CATEGORY } from '../../souqCommon/souqMediaPlaceholders';

export interface VisualCategoryItem {
  id: string;
  name: string;
  nameEn?: string;
  image: string;
  badge?: string;
  link?: string;
  count?: number;
}

/** Builder fallback when no saved categories — live coffee uses storefront catalog API. */
export const COFFEE_CIRCULAR_CATEGORIES: VisualCategoryItem[] = [];

export interface TopCircularCategoriesProps {
  isBuilderMode?: boolean;
  categories?: VisualCategoryItem[];
  titleAr?: string;
  titleEn?: string;
  columns?: number;
  templateStyle?: string;
  placeholderImage?: string;
  selectedCategoryIndex?: number | null;
  onSelectCategory?: (index: number) => void;
}

export const TopCircularCategories: React.FC<TopCircularCategoriesProps> = ({
  isBuilderMode = false,
  categories,
  titleAr,
  titleEn,
  columns = 4,
  templateStyle,
  placeholderImage,
  selectedCategoryIndex = null,
  onSelectCategory,
}) => {
  const { language, navigateToCategory, setCurrentPage, setSelectedCategory } = useApp();
  const { activeStore, currentProducts, storeActiveTheme } = useTenant();
  const isAr = language === 'ar';
  const themeId =
    (activeStore?.id && storeActiveTheme?.[activeStore.id]) ||
    getDefaultStoreTheme(activeStore?.id);
  const isSouq = isSouqCommonTenant(activeStore, themeId);
  const ph = placeholderImage || (isSouq ? SOUQ_PLACEHOLDER_CATEGORY : FALLBACK_PRODUCT_IMAGE);
  const { circles, findByName, childrenOf } = useStorefrontCategories(
    activeStore?.id,
    currentProducts || [],
    { isAr, includeAll: false },
  );

  const categoryList: VisualCategoryItem[] = useMemo(() => {
    if (categories && categories.length > 0) {
      return categories.map((c) => ({
        ...c,
        name: isAr ? c.name : c.nameEn || c.name,
        image: c.image || ph,
      }));
    }
    const fromApi = circles.map((c) => ({
      id: c.id,
      name: isAr ? c.nameAr : c.nameEn,
      nameEn: c.nameEn,
      image: c.image || ph,
    }));
    if (fromApi.length > 0) return fromApi;
    // Souq default template: show placeholder circles until merchant adds categories
    if (isSouq) {
      return [1, 2, 3, 4].map((n) => ({
        id: `souq-ph-cat-${n}`,
        name: isAr ? `تصنيف ${n}` : `Category ${n}`,
        nameEn: `Category ${n}`,
        image: ph,
      }));
    }
    return [];
  }, [categories, circles, isAr, isSouq, ph]);

  const getGridColsClass = (cols: number) => {
    switch (cols) {
      case 2:
        return 'grid-cols-2';
      case 3:
        return 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3';
      case 5:
        return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5';
      case 6:
        return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-6';
      case 4:
      default:
        return 'grid-cols-2 sm:grid-cols-2 md:grid-cols-4';
    }
  };

  const openCategory = (cat: VisualCategoryItem) => {
    if (String(cat.id || '').startsWith('souq-ph-cat-')) return;
    const row = findByName(cat.nameEn || cat.name);
    if (row) {
      const kids = childrenOf(row.id);
      if (kids.length > 0) {
        navigateToCategory(String(row.name || cat.name));
        return;
      }
      navigateToCategory(String(row.name || cat.name));
      return;
    }
    navigateToCategory(cat.nameEn || cat.name);
  };

  if (!isBuilderMode && categoryList.length === 0) {
    return (
      <section className="py-8 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <p
          className={`text-sm text-center ${
            isSouq ? 'text-[var(--souq-text-muted,#64748b)]' : 'text-[#7a7164]'
          }`}
          style={isSouq ? { fontFamily: 'var(--souq-font, Tajawal, sans-serif)' } : undefined}
        >
          {isAr ? 'لا توجد تصنيفات بعد' : 'No categories yet'}
        </p>
      </section>
    );
  }

  const styleKey = String(templateStyle || '').toLowerCase();
  const isCircle =
    !styleKey ||
    styleKey.includes('circular') ||
    styleKey.includes('cats-souq-common') ||
    styleKey.includes('minimal-icon');
  const isCarousel = styleKey.includes('carousel');
  const isCardsSimple = styleKey.includes('cards-simple') || styleKey.includes('collection-grid');
  const isOverlayShape = styleKey.includes('overlay') || styleKey.includes('full-banner');

  const heading = isAr ? titleAr || 'التصنيفات الرئيسية' : titleEn || 'Featured Categories';
  const souqFont = isSouq ? ({ fontFamily: 'var(--souq-font, Tajawal, sans-serif)' } as const) : undefined;

  if (isCircle) {
    return (
      <section
        className="py-8 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto select-none"
        style={souqFont}
      >
        <div
          className={`flex items-center justify-between mb-8 pb-3 border-b ${
            isSouq
              ? 'border-[color-mix(in_srgb,var(--souq-primary,#0d9488)_14%,#e5e7eb)]'
              : 'border-[#e5e7eb]'
          }`}
        >
          <h2
            className={`text-2xl sm:text-3xl font-bold ${
              isSouq ? 'text-[var(--souq-text,#111827)]' : 'text-[#111827]'
            }`}
          >
            {heading}
          </h2>
        </div>
        <div
          className={`${
            isCarousel
              ? 'flex gap-5 overflow-x-auto pb-3 souq-slider-scroll'
              : `grid ${getGridColsClass(columns)} gap-4 sm:gap-6`
          }`}
        >
          {categoryList.map((cat, idx) => (
            <button
              key={cat.id || `cat-${idx}`}
              type="button"
              onClick={() => {
                if (isBuilderMode) {
                  onSelectCategory?.(idx);
                  return;
                }
                openCategory(cat);
              }}
              className="flex flex-col items-center gap-3 min-w-[110px] cursor-pointer group"
            >
              <span
                className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 shadow-xs group-hover:shadow-md transition-all ${
                  isSouq
                    ? 'border-[color-mix(in_srgb,var(--souq-primary,#0d9488)_35%,#fff)] bg-[color-mix(in_srgb,var(--souq-primary,#0d9488)_8%,#f8fafc)] group-hover:border-[var(--souq-primary,#0d9488)]'
                    : 'border-[#ccfbf1] bg-[#f0fdfa] group-hover:border-[#0f766e]'
                }`}
              >
                <img
                  src={cat.image || ph}
                  alt={isAr ? cat.name : cat.nameEn || cat.name}
                  onError={(e) => handleImageError(e, ph)}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </span>
              <span
                className={`text-sm font-bold text-center line-clamp-2 ${
                  isSouq ? 'text-[var(--souq-text,#111827)]' : 'text-[#111827]'
                }`}
              >
                {isAr ? cat.name : cat.nameEn || cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  // Rectangular / overlay / simple cards (Souq tokens when common theme)
  return (
    <section
      className="py-8 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto select-none"
      style={souqFont}
    >
      <div
        className={`flex items-center justify-between mb-8 pb-3 border-b ${
          isSouq
            ? 'border-[color-mix(in_srgb,var(--souq-primary,#0d9488)_14%,#e5e7eb)]'
            : 'border-[#ece7de]'
        }`}
      >
        <h2
          className={`text-2xl sm:text-3xl font-bold flex items-center gap-2 ${
            isSouq
              ? 'text-[var(--souq-text,#111827)]'
              : 'font-serif text-[#102a1c]'
          }`}
        >
          <span>{heading}</span>
          {isBuilderMode && (
            <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
              {categoryList.length} {isAr ? 'تصنيفات (انقر لتعديل أي عنصر)' : 'Categories (Click to edit any)'}
            </span>
          )}
        </h2>

        <button
          type="button"
          onClick={() => {
            if (isBuilderMode) return;
            setSelectedCategory(null);
            setCurrentPage('catalog');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer group ${
            isSouq
              ? 'text-[var(--souq-primary,#0d9488)] hover:text-[var(--souq-primary-deep,#0f766e)]'
              : 'text-[#102a1c] hover:text-[#b8860b]'
          }`}
        >
          <span>{isAr ? 'عرض الكل' : 'View All'}</span>
          {isAr ? (
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          ) : (
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          )}
        </button>
      </div>

      <div className={`grid ${getGridColsClass(columns)} gap-3 sm:gap-4 lg:gap-5`}>
        {categoryList.map((cat, idx) => {
          const isSelected = isBuilderMode && selectedCategoryIndex === idx;

          if (isSouq && isCardsSimple && !isOverlayShape) {
            return (
              <div
                key={cat.id || `cat-${idx}`}
                onClick={(e) => {
                  if (isBuilderMode) {
                    e.stopPropagation();
                    onSelectCategory?.(idx);
                    return;
                  }
                  openCategory(cat);
                }}
                className={`group bg-white rounded-2xl p-3.5 border border-[color-mix(in_srgb,var(--souq-primary,#0d9488)_12%,#e5e7eb)] shadow-xs hover:shadow-lg transition-all cursor-pointer hover:-translate-y-1 flex flex-col items-center text-center ${
                  isSelected ? 'ring-2 ring-[var(--souq-primary,#0d9488)]' : ''
                }`}
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden bg-[color-mix(in_srgb,var(--souq-primary,#0d9488)_8%,#f8fafc)] mb-3">
                  <img
                    src={cat.image || ph}
                    alt={isAr ? cat.name : cat.nameEn || cat.name}
                    onError={(e) => handleImageError(e, ph)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
                <span className="text-sm font-bold text-[var(--souq-text,#111827)] line-clamp-2">
                  {isAr ? cat.name : cat.nameEn || cat.name}
                </span>
              </div>
            );
          }

          return (
            <div
              key={cat.id || `cat-${idx}`}
              onClick={(e) => {
                if (isBuilderMode) {
                  e.stopPropagation();
                  onSelectCategory?.(idx);
                  return;
                }
                openCategory(cat);
              }}
              className={`group relative aspect-[4/3.8] rounded-2xl sm:rounded-3xl overflow-hidden cursor-pointer shadow-md hover:shadow-2xl transition-all duration-300 transform ${
                isSouq ? 'bg-[var(--souq-primary-deep,#0f766e)]' : 'bg-[#1a201c]'
              } ${
                isSelected
                  ? isSouq
                    ? 'ring-4 ring-[var(--souq-accent,#ca8a04)] ring-offset-2 scale-[1.03] z-20 shadow-2xl'
                    : 'ring-4 ring-amber-400 ring-offset-2 scale-[1.03] z-20 shadow-2xl'
                  : 'hover:-translate-y-1.5'
              } ${isBuilderMode ? (isSouq ? 'hover:ring-2 hover:ring-[var(--souq-primary)]' : 'hover:ring-2 hover:ring-amber-300') : ''}`}
            >
              {isBuilderMode && (
                <div
                  className={`absolute top-2.5 start-2.5 z-30 px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-md transition-all ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 font-black shadow-lg scale-105'
                      : 'bg-slate-900/85 text-white opacity-0 group-hover:opacity-100 backdrop-blur-xs'
                  }`}
                >
                  <Edit3 className="w-3 h-3 text-amber-500" />
                  <span>
                    {isAr
                      ? `تصنيف${idx + 1}(انقر للتعديل)`
                      : `Cat ${idx + 1} (Click to edit)`}
                  </span>
                </div>
              )}

              <img
                src={cat.image || ph}
                alt={isAr ? cat.name : cat.nameEn || cat.name}
                onError={(e) => handleImageError(e, ph)}
                className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-500 ease-out"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />

              <div
                className={`absolute inset-0 pointer-events-none ${
                  isSouq
                    ? 'bg-gradient-to-t from-[color-mix(in_srgb,var(--souq-primary-deep,#0f766e)_92%,#000)] via-black/30 to-transparent'
                    : 'bg-gradient-to-t from-black/85 via-black/35 to-transparent'
                }`}
              />

              {cat.badge && (
                <div className="absolute top-2.5 end-2.5 z-10">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black shadow-xs ${
                      isSouq
                        ? 'bg-[var(--souq-accent,#ca8a04)] text-[#0f172a]'
                        : 'bg-amber-400 text-[#0b241a]'
                    }`}
                  >
                    {cat.badge}
                  </span>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 md:p-5 flex items-center justify-center pointer-events-none">
                <div
                  className={`flex items-center justify-center gap-1.5 text-white transition-colors ${
                    isSouq ? 'group-hover:text-[var(--souq-accent,#ca8a04)]' : 'group-hover:text-[#f3e5ab]'
                  }`}
                >
                  <span className="text-sm sm:text-base md:text-lg font-bold tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                    {isAr ? cat.name : cat.nameEn || cat.name}
                  </span>
                  <span className="text-xs sm:text-sm md:text-base font-bold text-white/90 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                    →
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

