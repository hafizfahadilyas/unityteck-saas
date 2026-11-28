import React, { useMemo } from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { useApp } from '../../meccaGifts/context/AppContext';
import { useTenant } from '../../../context/TenantContext';
import { readAllThemeSettings } from '../../settings/themeSettingsStore';
import {
  SOUQ_PLACEHOLDER_BANNER,
  SOUQ_PLACEHOLDER_HERO,
  SOUQ_PLACEHOLDER_MEDIA,
} from '../souqMediaPlaceholders';

export interface SouqImageGridItem {
  id: string;
  image: string;
  titleAr: string;
  titleEn: string;
  tagAr?: string;
  tagEn?: string;
  href?: string;
}

export interface SouqImageGridSectionProps {
  settings?: Record<string, any> | null;
  templateStyle?: string;
}

const DEFAULT_GRID_ITEMS: SouqImageGridItem[] = [
  {
    id: 'ig-1',
    image: SOUQ_PLACEHOLDER_HERO,
    titleAr: 'التشكيلة الرئيسية',
    titleEn: 'Signature Collection',
    tagAr: 'جديد الموسم',
    tagEn: 'NEW SEASON',
    href: '#catalog',
  },
  {
    id: 'ig-2',
    image: SOUQ_PLACEHOLDER_MEDIA,
    titleAr: 'منتجات مختارة',
    titleEn: 'Curated Essentials',
    tagAr: 'مميز',
    tagEn: 'FEATURED',
    href: '#catalog',
  },
  {
    id: 'ig-3',
    image: SOUQ_PLACEHOLDER_BANNER,
    titleAr: 'عروض الأسبوع',
    titleEn: 'Weekly Deals',
    tagAr: 'خصومات',
    tagEn: 'DEALS',
    href: '#catalog',
  },
  {
    id: 'ig-4',
    image: SOUQ_PLACEHOLDER_MEDIA,
    titleAr: 'الأكثر مبيعاً',
    titleEn: 'Top Sellers',
    tagAr: 'رائج',
    tagEn: 'TRENDING',
    href: '#catalog',
  },
  {
    id: 'ig-5',
    image: SOUQ_PLACEHOLDER_BANNER,
    titleAr: 'تصفح جميع الأقسام',
    titleEn: 'All Departments',
    tagAr: 'استكشف',
    tagEn: 'EXPLORE',
    href: '#catalog',
  },
];

export const SouqImageGridSection: React.FC<SouqImageGridSectionProps> = ({
  settings,
  templateStyle,
}) => {
  const { language, setCurrentPage, navigateToCategory } = useApp();
  const { activeStore } = useTenant();
  const isAr = language === 'ar';
  const s = settings || {};
  const styleKey = String(templateStyle || s.templateStyle || 'image-grid-bento').toLowerCase();

  const themeGrid = useMemo(() => {
    if (!activeStore?.id) return null;
    try {
      return (readAllThemeSettings(activeStore.id, activeStore) as any)?.imageGrid || null;
    } catch {
      return null;
    }
  }, [activeStore]);

  const items: SouqImageGridItem[] = useMemo(() => {
    const raw = Array.isArray(s.images) ? s.images : Array.isArray(s.items) ? s.items : [];
    if (raw.length > 0) {
      return raw.map((it: any, i: number) => ({
        id: String(it.id || `ig-${i}`),
        image: String(it.image || it.url || DEFAULT_GRID_ITEMS[i % DEFAULT_GRID_ITEMS.length].image),
        titleAr: String(it.titleAr || it.title || DEFAULT_GRID_ITEMS[i % DEFAULT_GRID_ITEMS.length].titleAr),
        titleEn: String(it.titleEn || it.title || DEFAULT_GRID_ITEMS[i % DEFAULT_GRID_ITEMS.length].titleEn),
        tagAr: String(it.tagAr || ''),
        tagEn: String(it.tagEn || ''),
        href: String(it.href || it.link || '#catalog'),
      }));
    }
    const fromTheme = Array.isArray(themeGrid?.items) ? themeGrid.items : [];
    const safeTheme = fromTheme.filter((it: any) => !String(it?.image || '').includes('unsplash.com'));
    if (safeTheme.length > 0) {
      return safeTheme.map((it: any, i: number) => ({
        id: String(it.id || `tig-${i}`),
        image: String(it.image || DEFAULT_GRID_ITEMS[i % DEFAULT_GRID_ITEMS.length].image),
        titleAr: String(it.titleAr || it.title || DEFAULT_GRID_ITEMS[i % DEFAULT_GRID_ITEMS.length].titleAr),
        titleEn: String(it.titleEn || it.title || DEFAULT_GRID_ITEMS[i % DEFAULT_GRID_ITEMS.length].titleEn),
        tagAr: String(it.tagAr || ''),
        tagEn: String(it.tagEn || ''),
        href: String(it.url || '#catalog'),
      }));
    }
    return DEFAULT_GRID_ITEMS;
  }, [s.images, s.items, themeGrid]);

  const title = isAr
    ? String(s.titleAr || 'معرض الصور والتشكيلات')
    : String(s.titleEn || 'Visual Gallery & Lookbook');
  const subtitle = isAr
    ? String(s.subtitleAr || 'شبكة صور مرنة قابلة للتخصيص لعرض أبرز العروض والمنتجات')
    : String(s.subtitleEn || 'Flexible visual gallery ready for your store banners and lookbook photos');

  const handleOpen = (it: SouqImageGridItem) => {
    const href = String(it.href || '').trim();
    if (!href || href === '#catalog' || href === '/shop') {
      setCurrentPage('catalog');
      return;
    }
    if (/^https?:\/\//i.test(href)) {
      window.open(href, '_blank', 'noopener,noreferrer');
      return;
    }
    if (href.startsWith('#')) {
      setCurrentPage(href.slice(1));
      return;
    }
    navigateToCategory(href);
  };

  const isClassic = styleKey.includes('classic');
  const isCircles = styleKey.includes('circle');

  const renderTile = (it: SouqImageGridItem, idx: number, extraClass = '') => {
    const label = isAr ? it.titleAr || it.titleEn : it.titleEn || it.titleAr;
    const tag = isAr ? it.tagAr : it.tagEn;
    return (
      <button
        key={it.id || idx}
        type="button"
        onClick={() => handleOpen(it)}
        className={`group relative overflow-hidden bg-slate-900 text-white text-start cursor-pointer shadow-sm hover:shadow-xl transition-all duration-300 ${
          isCircles ? 'rounded-full aspect-square' : 'rounded-3xl'
        } ${extraClass}`}
      >
        <img
          src={it.image || SOUQ_PLACEHOLDER_MEDIA}
          alt={label}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = SOUQ_PLACEHOLDER_MEDIA;
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
        <div className={`absolute inset-x-0 bottom-0 p-4 sm:p-5 ${isCircles ? 'text-center pb-6' : ''}`}>
          {tag && (
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-teal-200 mb-1.5">
              {tag}
            </span>
          )}
          <h3 className="text-sm sm:text-lg font-bold leading-snug">{label}</h3>
          {!isCircles && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/80 group-hover:text-white mt-1">
              <span>{isAr ? 'تسوق الآن' : 'Shop now'}</span>
              {isAr ? <ArrowLeft className="w-3 h-3" /> : <ArrowRight className="w-3 h-3" />}
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <section
      data-souq-image-grid="1"
      className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
    >
      <div className="mb-7">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--souq-primary,#0d9488)] mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isAr ? 'شبكة الصور' : 'IMAGE GRID'}</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--souq-text,#111827)]">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[var(--souq-text-muted,#4b5563)] mt-1">
            {subtitle}
          </p>
        )}
      </div>

      {isCircles ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
          {items.slice(0, 5).map((it, i) => renderTile(it, i))}
        </div>
      ) : isClassic ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {items.slice(0, 6).map((it, i) => renderTile(it, i, 'min-h-[210px] sm:min-h-[240px]'))}
        </div>
      ) : (
        /* PDF 5-Image Bento Grid */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-5">
          {renderTile(items[0], 0, 'md:col-span-2 md:row-span-2 min-h-[260px] md:min-h-[420px]')}
          {items[1] && renderTile(items[1], 1, 'min-h-[195px]')}
          {items[2] && renderTile(items[2], 2, 'min-h-[195px]')}
          {items[3] && renderTile(items[3], 3, 'min-h-[195px]')}
          {items[4] && renderTile(items[4], 4, 'min-h-[195px]')}
        </div>
      )}
    </section>
  );
};
