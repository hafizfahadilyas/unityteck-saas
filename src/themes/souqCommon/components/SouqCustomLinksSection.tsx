import React, { useMemo, useRef } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useApp } from '../../meccaGifts/context/AppContext';
import { useTenant } from '../../../context/TenantContext';
import { readAllThemeSettings } from '../../settings/themeSettingsStore';
import { SOUQ_PLACEHOLDER_CATEGORY, SOUQ_PLACEHOLDER_MEDIA } from '../souqMediaPlaceholders';

export type CustomLinkShape =
  | 'square'
  | 'rectangle'
  | 'circle'
  | 'rounded'
  | 'capsule'
  | 'hexagon'
  | 'custom';

export interface SouqCustomLinkItem {
  id: string;
  titleAr: string;
  titleEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  image: string;
  href?: string;
  shape?: CustomLinkShape;
}

export interface SouqCustomLinksSectionProps {
  settings?: Record<string, any> | null;
  templateStyle?: string;
}

const DEFAULT_CUSTOM_LINKS: SouqCustomLinkItem[] = [
  {
    id: 'link-1',
    titleAr: 'الأكثر طلباً',
    titleEn: 'Most Popular',
    subtitleAr: 'اختيارات العملاء',
    subtitleEn: 'Customer favorites',
    image: SOUQ_PLACEHOLDER_CATEGORY,
    href: '#catalog',
  },
  {
    id: 'link-2',
    titleAr: 'وصل حديثاً',
    titleEn: 'New Arrivals',
    subtitleAr: 'أحدث الإضافات',
    subtitleEn: 'Fresh catalog drops',
    image: SOUQ_PLACEHOLDER_MEDIA,
    href: '#catalog',
  },
  {
    id: 'link-3',
    titleAr: 'العروض الحصرية',
    titleEn: 'Exclusive Deals',
    subtitleAr: 'خصومات مميزة',
    subtitleEn: 'Limited-time savings',
    image: SOUQ_PLACEHOLDER_CATEGORY,
    href: '#catalog',
  },
  {
    id: 'link-4',
    titleAr: 'تشكيلات مختارة',
    titleEn: 'Curated Picks',
    subtitleAr: 'مجموعات جاهزة',
    subtitleEn: 'Ready collections',
    image: SOUQ_PLACEHOLDER_MEDIA,
    href: '#catalog',
  },
  {
    id: 'link-5',
    titleAr: 'هدايا وباقات',
    titleEn: 'Gift Bundles',
    subtitleAr: 'أفكار مميزة',
    subtitleEn: 'Bundle ideas',
    image: SOUQ_PLACEHOLDER_CATEGORY,
    href: '#catalog',
  },
  {
    id: 'link-6',
    titleAr: 'تصفح المتجر',
    titleEn: 'Explore Store',
    subtitleAr: 'جميع المنتجات',
    subtitleEn: 'Full catalog',
    image: SOUQ_PLACEHOLDER_MEDIA,
    href: '#catalog',
  },
];

function getShapePresentation(shape: CustomLinkShape): {
  frameClass: string;
  clipStyle?: React.CSSProperties;
} {
  switch (shape) {
    case 'circle':
      return { frameClass: 'aspect-square rounded-full' };
    case 'capsule':
      return { frameClass: 'aspect-[16/10] rounded-full' };
    case 'rectangle':
      return { frameClass: 'aspect-[4/3] rounded-xl' };
    case 'rounded':
      return { frameClass: 'aspect-[4/3] rounded-[28px]' };
    case 'hexagon':
      return {
        frameClass: 'aspect-square',
        clipStyle: {
          clipPath: 'polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)',
        },
      };
    case 'custom':
      return {
        frameClass: 'aspect-[4/4.4] rounded-t-full rounded-b-2xl',
      };
    case 'square':
    default:
      return { frameClass: 'aspect-square rounded-2xl' };
  }
}

export const SouqCustomLinksSection: React.FC<SouqCustomLinksSectionProps> = ({
  settings,
  templateStyle,
}) => {
  const { language, setCurrentPage, navigateToCategory } = useApp();
  const { activeStore } = useTenant();
  const isAr = language === 'ar';
  const s = settings || {};
  const styleKey = String(templateStyle || s.templateStyle || 'links-shapes-grid').toLowerCase();
  const sliderRef = useRef<HTMLDivElement>(null);

  const themeCfg = useMemo(() => {
    if (!activeStore?.id) return null;
    try {
      return (readAllThemeSettings(activeStore.id, activeStore) as any)?.customLinks || null;
    } catch {
      return null;
    }
  }, [activeStore]);

  const shape: CustomLinkShape = (s.shape ||
    (styleKey.includes('hexagon')
      ? 'hexagon'
      : styleKey.includes('circle')
        ? 'circle'
        : styleKey.includes('capsule')
          ? 'capsule'
          : styleKey.includes('arch') || styleKey.includes('custom')
            ? 'custom'
            : styleKey.includes('rectangle')
              ? 'rectangle'
              : styleKey.includes('rounded')
                ? 'rounded'
                : themeCfg?.shape || 'rounded')) as CustomLinkShape;

  const layout =
    s.layout ||
    (styleKey.includes('slider') || styleKey.includes('carousel')
      ? 'slider'
      : styleKey.includes('bento')
        ? 'bento'
        : styleKey.includes('masonry')
          ? 'masonry'
          : 'grid');

  const cardStyle = String(s.cardStyle || themeCfg?.cardStyle || 'image-text').toLowerCase();
  const hoverAnimation = String(s.hoverAnimation || themeCfg?.hoverAnimation || 'zoom').toLowerCase();
  const grayscaleToColor = Boolean(s.grayscaleToColor ?? themeCfg?.grayscaleToColor ?? false);

  const links: SouqCustomLinkItem[] = useMemo(() => {
    const fromBlock = Array.isArray(s.links) ? s.links : Array.isArray(s.items) ? s.items : [];
    if (fromBlock.length > 0) {
      return fromBlock.map((it: any, i: number) => ({
        id: String(it.id || `cl-${i}`),
        titleAr: String(it.titleAr || it.title || `رابط ${i + 1}`),
        titleEn: String(it.titleEn || it.title || `Link ${i + 1}`),
        subtitleAr: String(it.subtitleAr || ''),
        subtitleEn: String(it.subtitleEn || ''),
        image: String(it.image || (i % 2 === 0 ? SOUQ_PLACEHOLDER_CATEGORY : SOUQ_PLACEHOLDER_MEDIA)),
        href: String(it.href || it.link || '#catalog'),
        shape: it.shape as CustomLinkShape | undefined,
      }));
    }
    const fromTheme = Array.isArray(themeCfg?.links) ? themeCfg.links : [];
    const safeTheme = fromTheme.filter((it: any) => !String(it?.image || '').includes('unsplash.com'));
    if (safeTheme.length > 0) {
      return safeTheme.map((it: any, i: number) => ({
        id: String(it.id || `tl-${i}`),
        titleAr: String(it.titleAr || it.title || `رابط ${i + 1}`),
        titleEn: String(it.titleEn || it.title || `Link ${i + 1}`),
        subtitleAr: String(it.subtitleAr || ''),
        subtitleEn: String(it.subtitleEn || ''),
        image: String(it.image || SOUQ_PLACEHOLDER_CATEGORY),
        href: String(it.url || it.link || '#catalog'),
      }));
    }
    return DEFAULT_CUSTOM_LINKS;
  }, [s.links, s.items, themeCfg]);

  const title = isAr
    ? String(s.titleAr || 'روابط سريعة بأشكال مخصصة')
    : String(s.titleEn || 'Quick Links & Custom Shapes');
  const subtitle = isAr
    ? String(s.subtitleAr || 'خصص الشكل والصور والروابط مباشرة من محرر الصفحات أو تخصيص الثيم')
    : String(s.subtitleEn || 'Customize shapes, placeholder media, and destinations directly from Page Builder');

  const handleOpenLink = (item: SouqCustomLinkItem) => {
    const href = String(item.href || '').trim();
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

  const scrollRail = (dir: -1 | 1) => {
    const el = sliderRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  const hoverImgClass =
    hoverAnimation === 'rotate'
      ? 'group-hover:scale-110 group-hover:rotate-2'
      : hoverAnimation === 'fade'
        ? 'group-hover:opacity-85'
        : hoverAnimation === 'slide-up'
          ? 'group-hover:-translate-y-1.5 group-hover:scale-105'
          : 'group-hover:scale-108';

  const renderLinkItem = (item: SouqCustomLinkItem, idx: number, extraClass = '') => {
    const itemShape = item.shape || shape;
    const { frameClass, clipStyle } = getShapePresentation(itemShape);
    const label = isAr ? item.titleAr || item.titleEn : item.titleEn || item.titleAr;
    const sub = isAr ? item.subtitleAr || '' : item.subtitleEn || '';
    const isOverlay = cardStyle === 'text-overlay' || cardStyle === 'hover-overlay';

    return (
      <button
        key={item.id || idx}
        type="button"
        onClick={() => handleOpenLink(item)}
        className={`group flex flex-col items-center text-center gap-2.5 cursor-pointer transition-transform duration-300 ${extraClass}`}
      >
        <div
          style={clipStyle}
          className={`relative w-full overflow-hidden border border-[var(--souq-border,#e5e7eb)] bg-[var(--souq-card-bg,#ffffff)] shadow-xs group-hover:shadow-lg group-hover:border-[var(--souq-primary,#0d9488)]/60 transition-all duration-300 ${frameClass}`}
        >
          <img
            src={item.image || SOUQ_PLACEHOLDER_CATEGORY}
            alt={label}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = SOUQ_PLACEHOLDER_CATEGORY;
            }}
            className={`w-full h-full object-cover transition-all duration-500 ${hoverImgClass} ${
              grayscaleToColor ? 'grayscale group-hover:grayscale-0' : ''
            }`}
            loading="lazy"
            decoding="async"
          />

          {isOverlay && (
            <div
              className={`absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent flex flex-col justify-end p-4 text-white text-start transition-opacity duration-300 ${
                cardStyle === 'hover-overlay' ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
              }`}
            >
              <span className="text-sm font-bold leading-snug">{label}</span>
              {sub && <span className="text-[11px] text-white/80 mt-0.5">{sub}</span>}
            </div>
          )}
        </div>

        {!isOverlay && cardStyle !== 'image-only' && (
          <div className="space-y-0.5 px-1">
            <h3 className="text-xs sm:text-sm font-bold text-[var(--souq-text,#111827)] group-hover:text-[var(--souq-primary,#0d9488)] transition-colors">
              {label}
            </h3>
            {sub && (
              <p className="text-[11px] text-[var(--souq-text-muted,#6b7280)] line-clamp-1">
                {sub}
              </p>
            )}
          </div>
        )}
      </button>
    );
  };

  return (
    <section
      data-souq-custom-links="1"
      className={`${s.fullWidth ? 'w-full px-4 sm:px-8' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'} py-10 sm:py-14`}
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--souq-primary,#0d9488)] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'روابط مخصصة' : 'CUSTOM LINKS'}</span>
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

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {layout === 'slider' && (
            <>
              <button
                type="button"
                onClick={() => scrollRail(isAr ? 1 : -1)}
                aria-label={isAr ? 'السابق' : 'Previous'}
                className="w-9 h-9 rounded-full border border-[var(--souq-border,#e5e7eb)] bg-[var(--souq-card-bg,#ffffff)] flex items-center justify-center hover:border-[var(--souq-primary,#0d9488)] cursor-pointer"
              >
                {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => scrollRail(isAr ? -1 : 1)}
                aria-label={isAr ? 'التالي' : 'Next'}
                className="w-9 h-9 rounded-full border border-[var(--souq-border,#e5e7eb)] bg-[var(--souq-card-bg,#ffffff)] flex items-center justify-center hover:border-[var(--souq-primary,#0d9488)] cursor-pointer"
              >
                {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setCurrentPage('catalog')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--souq-primary,#0d9488)] hover:underline cursor-pointer"
          >
            <span>{isAr ? 'تصفح الكل' : 'Explore All'}</span>
            {isAr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {layout === 'slider' ? (
        <div
          ref={sliderRef}
          className="flex gap-4 sm:gap-5 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory"
        >
          {links.map((item, idx) =>
            renderLinkItem(item, idx, 'snap-start shrink-0 w-[160px] sm:w-[190px]'),
          )}
        </div>
      ) : layout === 'bento' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {links.slice(0, 5).map((item, idx) =>
            renderLinkItem(
              item,
              idx,
              idx === 0 ? 'col-span-2 row-span-2' : 'col-span-1',
            ),
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          {links.map((item, idx) =>
            renderLinkItem(
              item,
              idx,
              layout === 'masonry' && idx % 2 === 1 ? 'sm:mt-5' : '',
            ),
          )}
        </div>
      )}
    </section>
  );
};
