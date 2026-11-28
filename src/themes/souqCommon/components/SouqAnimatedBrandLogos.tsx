import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useApp } from '../../meccaGifts/context/AppContext';
import { useTenant } from '../../../context/TenantContext';
import { apiFetch } from '../../../api/client';
import { SOUQ_PLACEHOLDER_BRAND } from '../souqMediaPlaceholders';

export interface SouqBrandItem {
  id: string;
  nameAr: string;
  nameEn: string;
  logo?: string;
  href?: string;
}

export interface SouqAnimatedBrandLogosProps {
  settings?: Record<string, any> | null;
  templateStyle?: string;
}

const DEFAULT_PLACEHOLDER_BRANDS: SouqBrandItem[] = [
  { id: 'brand-1', nameAr: 'علامة تجارية 1', nameEn: 'Brand Partner 1', logo: SOUQ_PLACEHOLDER_BRAND },
  { id: 'brand-2', nameAr: 'علامة تجارية 2', nameEn: 'Brand Partner 2', logo: SOUQ_PLACEHOLDER_BRAND },
  { id: 'brand-3', nameAr: 'علامة تجارية 3', nameEn: 'Brand Partner 3', logo: SOUQ_PLACEHOLDER_BRAND },
  { id: 'brand-4', nameAr: 'علامة تجارية 4', nameEn: 'Brand Partner 4', logo: SOUQ_PLACEHOLDER_BRAND },
  { id: 'brand-5', nameAr: 'علامة تجارية 5', nameEn: 'Brand Partner 5', logo: SOUQ_PLACEHOLDER_BRAND },
  { id: 'brand-6', nameAr: 'علامة تجارية 6', nameEn: 'Brand Partner 6', logo: SOUQ_PLACEHOLDER_BRAND },
];

export const SouqAnimatedBrandLogos: React.FC<SouqAnimatedBrandLogosProps> = ({
  settings,
  templateStyle,
}) => {
  const { language, setCurrentPage, setSelectedCategory } = useApp();
  const { activeStore } = useTenant();
  const isAr = language === 'ar';
  const s = settings || {};
  const styleKey = String(templateStyle || s.templateStyle || 'marquee-brand-logos').toLowerCase();

  const [storeBrands, setStoreBrands] = useState<SouqBrandItem[]>([]);
  const [fadeIdx, setFadeIdx] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeStore?.id) return;
    let mounted = true;
    apiFetch<{ data?: any[] }>(`/stores/${activeStore.id}/brands`, { storeId: activeStore.id })
      .then((res) => {
        if (!mounted) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        if (rows.length > 0) {
          setStoreBrands(
            rows.map((r, i) => ({
              id: String(r.id || `sb-${i}`),
              nameAr: String(r.name_ar || r.nameAr || r.name || ''),
              nameEn: String(r.name_en || r.nameEn || r.name || ''),
              logo: String(r.logo || r.image || SOUQ_PLACEHOLDER_BRAND),
              href: String(r.url || ''),
            })),
          );
        } else {
          setStoreBrands([]);
        }
      })
      .catch(() => {
        if (mounted) setStoreBrands([]);
      });
    return () => {
      mounted = false;
    };
  }, [activeStore?.id]);

  const brands = useMemo<SouqBrandItem[]>(() => {
    const custom = Array.isArray(s.brands) ? s.brands : [];
    if (custom.length > 0) {
      return custom.map((b: any, i: number) => ({
        id: String(b.id || `cb-${i}`),
        nameAr: String(b.nameAr || b.name || `علامة ${i + 1}`),
        nameEn: String(b.nameEn || b.name || `Brand ${i + 1}`),
        logo: String(b.logo || b.image || SOUQ_PLACEHOLDER_BRAND),
        href: String(b.href || b.url || ''),
      }));
    }
    if (storeBrands.length > 0) return storeBrands;
    return DEFAULT_PLACEHOLDER_BRANDS;
  }, [s.brands, storeBrands]);

  useEffect(() => {
    if (!styleKey.includes('fade') || brands.length <= 1) return;
    const id = window.setInterval(() => {
      setFadeIdx((i) => (i + 1) % brands.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [styleKey, brands.length]);

  const title = isAr
    ? String(s.titleAr || 'شركاؤنا والعلامات التجارية')
    : String(s.titleEn || 'Featured Brands & Partners');
  const subtitle = isAr
    ? String(s.subtitleAr || 'تشكيلة مختارة من أبرز العلامات التجارية المعتمدة في متجرك')
    : String(s.subtitleEn || 'Curated selection of trusted brand partners in your store');
  const grayscale = s.grayscaleToColor !== false;
  const isDarkLuxury = styleKey.includes('dark');
  const isGlass = styleKey.includes('glass');
  const isBordered = styleKey.includes('bordered') || styleKey.includes('card-grid');
  const isWave = styleKey.includes('wave');
  const isCarousel = styleKey.includes('carousel') || styleKey.includes('3d');
  const isGrid = styleKey.includes('grid') || styleKey.includes('static') || styleKey.includes('minimal') || styleKey.includes('bordered') || isGlass || isDarkLuxury || isWave;
  const isFade = styleKey.includes('fade');

  const scrollRail = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  const handleBrandClick = (brand: SouqBrandItem) => {
    if (brand.href && /^https?:\/\//i.test(brand.href)) {
      window.open(brand.href, '_blank', 'noopener,noreferrer');
      return;
    }
    setSelectedCategory('');
    setCurrentPage('catalog');
  };

  const renderLogoCard = (b: SouqBrandItem, idx: number, extraClass = '') => {
    const label = isAr ? b.nameAr || b.nameEn : b.nameEn || b.nameAr;
    return (
      <button
        key={`${b.id}-${idx}`}
        type="button"
        onClick={() => handleBrandClick(b)}
        style={isWave ? { animationDelay: `${(idx % 6) * 140}ms` } : undefined}
        className={`group flex flex-col items-center justify-center gap-2 rounded-2xl px-5 py-4 transition-all duration-300 cursor-pointer shrink-0 ${
          isDarkLuxury
            ? 'bg-slate-900/90 border border-teal-500/25 hover:border-teal-400/70 hover:shadow-[0_0_24px_rgba(13,148,136,0.28)] text-white'
            : isGlass
              ? 'bg-white/65 backdrop-blur-md border border-white/60 shadow-sm hover:shadow-lg hover:-translate-y-1'
              : isBordered
                ? 'bg-[var(--souq-card-bg,#ffffff)] border-2 border-[var(--souq-border,#e5e7eb)] hover:border-[var(--souq-primary,#0d9488)] hover:-translate-y-1 shadow-xs'
                : 'bg-[var(--souq-card-bg,#ffffff)] border border-[var(--souq-border,#e5e7eb)] hover:border-[var(--souq-primary,#0d9488)]/60 hover:shadow-md hover:-translate-y-0.5'
        } ${extraClass}`}
      >
        <div className="h-12 sm:h-14 w-32 sm:w-36 flex items-center justify-center overflow-hidden rounded-xl">
          <img
            src={b.logo || SOUQ_PLACEHOLDER_BRAND}
            alt={label}
            className={`max-h-full max-w-full object-contain transition-all duration-300 group-hover:scale-105 ${
              grayscale ? 'grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100' : ''
            }`}
            loading="lazy"
            decoding="async"
          />
        </div>
        {s.showNames !== false && (
          <span
            className={`text-xs font-semibold truncate max-w-[140px] ${
              isDarkLuxury ? 'text-slate-200' : 'text-[var(--souq-text-muted,#4b5563)] group-hover:text-[var(--souq-primary,#0d9488)]'
            }`}
          >
            {label}
          </span>
        )}
      </button>
    );
  };

  return (
    <section
      data-souq-brand-logos="1"
      className={`py-10 sm:py-12 px-4 sm:px-6 lg:px-8 ${
        isDarkLuxury
          ? 'bg-slate-950 text-white'
          : isGlass
            ? 'bg-gradient-to-br from-teal-50/70 via-white to-slate-50'
            : 'bg-[var(--souq-bg-secondary,#f8fafc)]/60 border-y border-[var(--souq-border,#e5e7eb)]/70'
      }`}
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--souq-primary,#0d9488)] mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'العلامات التجارية' : 'BRAND SHOWCASE'}</span>
            </div>
            <h2
              className={`text-xl sm:text-2xl font-bold ${
                isDarkLuxury ? 'text-white' : 'text-[var(--souq-text,#111827)]'
              }`}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className={`text-xs sm:text-sm mt-1 ${
                  isDarkLuxury ? 'text-slate-300' : 'text-[var(--souq-text-muted,#4b5563)]'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
          {isCarousel && (
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => scrollRail(isAr ? 1 : -1)}
                aria-label={isAr ? 'السابق' : 'Previous'}
                className="w-9 h-9 rounded-full border border-[var(--souq-border,#e5e7eb)] bg-[var(--souq-card-bg,#ffffff)] text-[var(--souq-text,#111827)] hover:border-[var(--souq-primary,#0d9488)] flex items-center justify-center transition-colors cursor-pointer"
              >
                {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => scrollRail(isAr ? -1 : 1)}
                aria-label={isAr ? 'التالي' : 'Next'}
                className="w-9 h-9 rounded-full border border-[var(--souq-border,#e5e7eb)] bg-[var(--souq-card-bg,#ffffff)] text-[var(--souq-text,#111827)] hover:border-[var(--souq-primary,#0d9488)] flex items-center justify-center transition-colors cursor-pointer"
              >
                {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
          )}
        </div>

        {isFade ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-full max-w-md transition-opacity duration-500">
              {renderLogoCard(brands[fadeIdx] || brands[0], fadeIdx, 'w-full py-8')}
            </div>
            <div className="flex items-center gap-1.5">
              {brands.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setFadeIdx(i)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    i === fadeIdx
                      ? 'w-6 bg-[var(--souq-primary,#0d9488)]'
                      : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                  aria-label={`${i + 1}`}
                />
              ))}
            </div>
          </div>
        ) : isCarousel ? (
          <div
            ref={railRef}
            className="flex items-center gap-4 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory"
          >
            {brands.map((b, idx) =>
              renderLogoCard(
                b,
                idx,
                `snap-center min-w-[175px] sm:min-w-[200px] ${
                  styleKey.includes('3d') && idx % 2 === 1 ? 'scale-95 opacity-90' : ''
                }`,
              ),
            )}
          </div>
        ) : isGrid ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
            {brands.map((b, idx) => renderLogoCard(b, idx, 'w-full'))}
          </div>
        ) : (
          <div className="overflow-hidden relative">
            <div dir="ltr" className="flex items-center gap-4 sm:gap-5 w-max animate-marquee hover:[animation-play-state:paused]">
              {[...brands, ...brands, ...brands].map((b, idx) =>
                renderLogoCard(b, idx, 'min-w-[168px] sm:min-w-[196px]'),
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
