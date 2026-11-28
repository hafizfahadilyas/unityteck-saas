import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useTenant } from '../../../context/TenantContext';
import { ChevronLeft, ChevronRight, ArrowRight, ArrowLeft, Edit3, Image as ImageIcon } from 'lucide-react';
import { readAllThemeSettings } from '../../settings/themeSettingsStore';
import { isSouqCommonTenant } from '../../souqCommon/isSouqCommonTenant';
import {
  SOUQ_PLACEHOLDER_HERO,
  SOUQ_PLACEHOLDER_HERO_ALT,
} from '../../souqCommon/souqMediaPlaceholders';
import { getDefaultStoreTheme } from '../../../auth/defaultTheme';

export interface HeroSlideItem {
  id: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  primaryBtn: string;
  primaryBtnAr: string;
  primaryLink?: string;
  secondaryBtn?: string;
  secondaryBtnAr?: string;
  secondaryLink?: string;
  image: string;
  category?: string;
}

export const DEFAULT_FLOWER_SLIDES: HeroSlideItem[] = [
  {
    id: 'slide-1',
    title: 'Make Every Moment More Special',
    titleAr: 'اجعل كل لحظة أكثر تميزاً',
    subtitle: 'Fresh flowers & premium gifts for your loved ones',
    subtitleAr: 'زهور طبيعية وهدايا فاخرة لمن تحب',
    primaryBtn: 'Shop Now',
    primaryBtnAr: 'تسوق الآن',
    primaryLink: '#catalog',
    image: '/images/hadaya_hero_penthouse_1791216115794.jpg',
    category: 'باقات الورود الطبيعية',
  },
  {
    id: 'slide-2',
    title: 'Your Special Moments Our Beautiful Creations',
    titleAr: 'لحظاتكم الخاصة وإبداعاتنا الجميلة',
    subtitle: 'Fresh flowers & premium gifts for every occasion',
    subtitleAr: 'زهور طبيعية وهدايا راقية لكل مناسبة',
    primaryBtn: 'Shop Now',
    primaryBtnAr: 'تسوق الآن',
    primaryLink: '#catalog',
    secondaryBtn: 'Learn More',
    secondaryBtnAr: 'اعرف المزيد',
    secondaryLink: '#about',
    image: '/images/hadaya_luxury_master_hero_1791217937117.jpg',
    category: 'ورد وشوكولاتة بلجيكية فاخرة',
  },
  {
    id: 'slide-3',
    title: 'Unforgettable Memories with Fine Floristry',
    titleAr: 'ذكريات لا تُنسى بأرقى تنسيقات الزهور',
    subtitle: 'Imported long-stem Dutch roses delivered chilled to your doorstep',
    subtitleAr: 'جوري هولندي فاخر وتوصيل مبرد عاجل حتى باب منزلك',
    primaryBtn: 'Shop Now',
    primaryBtnAr: 'تسوق الآن',
    primaryLink: '#catalog',
    image: '/images/hadaya_royal_wedding_flowers_1791300194084.jpg',
    category: 'باقات فاخرة',
  },
];

/** Generic retail defaults for theme-souq-common-* / new merchants (not flora). */
export const DEFAULT_SOUQ_SLIDES: HeroSlideItem[] = [
  {
    id: 'slide-souq-1',
    title: 'Welcome to Your Online Store',
    titleAr: 'مرحباً بكم في متجركم الإلكتروني',
    subtitle: 'Quality products with fast delivery across Saudi Arabia',
    subtitleAr: 'منتجات موثوقة وتوصيل سريع لجميع مدن المملكة',
    primaryBtn: 'Shop Now',
    primaryBtnAr: 'تسوق الآن',
    primaryLink: '#catalog',
    image: SOUQ_PLACEHOLDER_HERO,
    category: 'Featured',
  },
  {
    id: 'slide-souq-2',
    title: 'Shop with Confidence in KSA',
    titleAr: 'تسوق بثقة في المملكة',
    subtitle: 'Secure payments · Nationwide shipping',
    subtitleAr: 'دفع آمن · شحن لكل مناطق المملكة',
    primaryBtn: 'Browse Catalog',
    primaryBtnAr: 'تصفح الكتالوج',
    primaryLink: '#catalog',
    secondaryBtn: 'Learn More',
    secondaryBtnAr: 'اعرف المزيد',
    secondaryLink: '#about',
    image: SOUQ_PLACEHOLDER_HERO_ALT,
    category: 'General',
  },
];

export const DEFAULT_COFFEE_SLIDES: HeroSlideItem[] = [
  {
    id: 'slide-cof-1',
    title: 'Artisan Roasting & Specialty Coffee Experience',
    titleAr: 'فن التحميص وتجربة القهوة المختصة الفاخرة',
    subtitle: 'Single-origin beans roasted to perfection for true coffee connoisseurs',
    subtitleAr: 'محاصيل بن مختارة من مزارع عالمية ومحمصة بطرق حرفية لخبراء التذوق',
    primaryBtn: 'Shop Beans',
    primaryBtnAr: 'تسوق المحاصيل',
    primaryLink: '#catalog',
    image: '/images/coffee_banner_white_gray_1.jpg',
    category: 'حبوب القهوة المختصة',
  },
  {
    id: 'slide-cof-2',
    title: 'Precision Pour-Over Tools & Espresso Gear',
    titleAr: 'أدوات ومعدات التقطير الاحترافية V60 والإسبريسو',
    subtitle: 'Everything you need to craft the perfect barista-grade cup at home',
    subtitleAr: 'كل ما يحتاجه الباريستا المنزلي لتحضير الكوب المثالي كل صباح',
    primaryBtn: 'Explore Tools',
    primaryBtnAr: 'استكشف الأدوات',
    primaryLink: '#catalog',
    secondaryBtn: 'Learn More',
    secondaryBtnAr: 'اعرف المزيد',
    secondaryLink: '#about',
    image: '/images/coffee_banner_white_gray_2.jpg',
    category: 'أدوات التحضير المقطرة',
  },
  {
    id: 'slide-cof-3',
    title: 'Rare Colombian & Ethiopian Micro-Lots',
    titleAr: 'محاصيل كولومبيا وإثيوبيا بإيحاءات زهرية وفاكهية',
    subtitle: 'Exquisite aromatic profiles and sensory tasting journeys in every sip',
    subtitleAr: 'نوتات عطرية فريدة وتجربة حسية تأسر الحواس مع كل رشفة',
    primaryBtn: 'Order Now',
    primaryBtnAr: 'اطلب الآن',
    primaryLink: '#catalog',
    image: '/images/coffee_banner_white_gray_3.jpg',
    category: 'حبوب القهوة المختصة',
  },
];

export interface MotionHeroSliderProps {
  isBuilderMode?: boolean;
  slides?: HeroSlideItem[];
  templateStyle?: string;
  activeSlideIndex?: number;
  selectedSubElement?: 'slide' | 'title' | 'subtitle' | 'btn1' | 'btn2' | 'image' | null;
  onSelectSubElement?: (subKey: 'slide' | 'title' | 'subtitle' | 'btn1' | 'btn2' | 'image', slideIdx: number) => void;
  onSlideChange?: (idx: number) => void;
}

export const MotionHeroSlider: React.FC<MotionHeroSliderProps> = ({
  isBuilderMode = false,
  slides: customSlides,
  templateStyle,
  activeSlideIndex,
  selectedSubElement,
  onSelectSubElement,
  onSlideChange,
}) => {
  const { language, setCurrentPage, setSelectedCategory } = useApp();
  const { activeStore, storeActiveTheme } = useTenant();
  const isAr = language === 'ar';
  const themeId =
    (activeStore?.id && storeActiveTheme?.[activeStore.id]) ||
    getDefaultStoreTheme(activeStore?.id);
  const isCoffee = activeStore?.id === 'store-coffee' || (activeStore?.category && activeStore.category.includes('قهوة'));
  const isSouq = !isCoffee && isSouqCommonTenant(activeStore, themeId);

  const [localSlide, setLocalSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const handleSync = () => setTick((t) => t + 1);
    window.addEventListener('unityteck-theme-settings', handleSync);
    window.addEventListener('unityteck-data', handleSync);
    return () => {
      window.removeEventListener('unityteck-theme-settings', handleSync);
      window.removeEventListener('unityteck-data', handleSync);
    };
  }, []);

  const dynamicThemeSlides: HeroSlideItem[] | null = useMemo(() => {
    try {
      if (!activeStore?.id) return null;
      const cfg: any = readAllThemeSettings(activeStore.id, activeStore);
      const sliderAny = cfg?.slider;
      if (sliderAny && (sliderAny.enabled ?? true) && sliderAny.slides && sliderAny.slides.length > 0) {
        return (sliderAny.slides as any[]).map((s: any, idx: number): HeroSlideItem => ({
          id: s.id || `custom-slide-${idx}`,
          title: s.title || '',
          titleAr: s.title || '',
          subtitle: s.subtitle || '',
          subtitleAr: s.subtitle || '',
          primaryBtn: s.buttonText || (isAr ? 'تسوق الآن' : 'Shop Now'),
          primaryBtnAr: s.buttonText || 'تسوق الآن',
          primaryLink: s.link || s.buttonLink || '#catalog',
          secondaryBtn: s.secondaryBtn,
          secondaryBtnAr: s.secondaryBtnAr,
          secondaryLink: s.secondaryLink,
          image: (() => {
            const rawImg = s.image || '';
            let cleanImg = rawImg.startsWith('/src/assets/images/') ? rawImg.replace('/src/assets/images/', '/images/') : rawImg;
            if (cleanImg.includes('photo-1518709268805-4e9042af9f23')) {
              cleanImg = '/images/hadaya_luxury_master_hero_1791217937117.jpg';
            } else if (cleanImg.includes('photo-1525310072745-f49212b5ac6d')) {
              cleanImg = '/images/hadaya_royal_wedding_flowers_1791300194084.jpg';
            }
            return (
              cleanImg ||
              (isCoffee
                ? '/hero_coffee_banner_white_1.jpg'
                : isSouq
                  ? SOUQ_PLACEHOLDER_HERO
                  : '/images/hadaya_luxury_master_hero_1791217937117.jpg')
            );
          })(),
          category: isCoffee ? 'حبوب القهوة المختصة' : isSouq ? 'Featured' : 'باقات الورود الطبيعية',
        }));
      }
    } catch {}
    return null;
  }, [activeStore?.id, activeStore, tick, isAr, isCoffee, isSouq]);

  const defaultSlides = useMemo(
    () => (isCoffee ? DEFAULT_COFFEE_SLIDES : isSouq ? DEFAULT_SOUQ_SLIDES : DEFAULT_FLOWER_SLIDES),
    [isCoffee, isSouq],
  );

  /** Normalize Page Builder / provision slide keys (imageUrl, titleEn, cta*) → HeroSlideItem */
  const normalizeSlides = useCallback((raw: any[] | undefined | null): HeroSlideItem[] | null => {
    if (!Array.isArray(raw) || raw.length === 0) return null;
    return raw.map((s: any, idx: number): HeroSlideItem => {
      const imageRaw = String(s?.image || s?.imageUrl || s?.bgImage || '').trim();
      const image =
        imageRaw.startsWith('/src/assets/images/')
          ? imageRaw.replace('/src/assets/images/', '/images/')
          : imageRaw || (isSouq ? SOUQ_PLACEHOLDER_HERO : '/images/hadaya_luxury_master_hero_1791217937117.jpg');
      return {
        id: String(s?.id || `slide-${idx}`),
        title: String(s?.title || s?.titleEn || ''),
        titleAr: String(s?.titleAr || s?.title || s?.titleEn || ''),
        subtitle: String(s?.subtitle || s?.subtitleEn || ''),
        subtitleAr: String(s?.subtitleAr || s?.subtitle || s?.subtitleEn || ''),
        primaryBtn: String(s?.primaryBtn || s?.ctaEn || s?.buttonText || (isAr ? 'تسوق الآن' : 'Shop Now')),
        primaryBtnAr: String(s?.primaryBtnAr || s?.ctaAr || s?.buttonText || 'تسوق الآن'),
        primaryLink: String(s?.primaryLink || s?.ctaHref || s?.link || s?.buttonLink || '#catalog'),
        secondaryBtn: s?.secondaryBtn || s?.secondaryBtnEn,
        secondaryBtnAr: s?.secondaryBtnAr,
        secondaryLink: s?.secondaryLink,
        image,
        category: s?.category || (isSouq ? 'Featured' : undefined),
      };
    });
  }, [isAr, isSouq]);

  const slides =
    normalizeSlides(customSlides as any) ||
    (dynamicThemeSlides && dynamicThemeSlides.length > 0 ? dynamicThemeSlides : defaultSlides);

  const currentSlide = activeSlideIndex !== undefined && activeSlideIndex !== null ? activeSlideIndex : localSlide;
  const totalSlides = slides.length;
  const activeSlide: any = slides[currentSlide] || slides[0];

  const handleSetSlide = (idx: number) => {
    setLocalSlide(idx);
    onSlideChange?.(idx);
  };

  const nextSlide = useCallback(() => {
    const n = (currentSlide + 1) % totalSlides;
    handleSetSlide(n);
  }, [currentSlide, totalSlides]);

  const prevSlide = useCallback(() => {
    const p = currentSlide === 0 ? totalSlides - 1 : currentSlide - 1;
    handleSetSlide(p);
  }, [currentSlide, totalSlides]);

  useEffect(() => {
    if (isBuilderMode || isPaused) return;
    const timer = setInterval(nextSlide, 7000);
    return () => clearInterval(timer);
  }, [isBuilderMode, isPaused, nextSlide]);

  const handleAction = (categoryName?: string) => {
    if (isBuilderMode) return;
    if (categoryName) {
      setSelectedCategory(categoryName);
    }
    setCurrentPage('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const styleKey = String(templateStyle || '').toLowerCase();
  const isSplitHero = isSouq && styleKey.includes('split');
  const isVideoHero = isSouq && styleKey.includes('video');

  return (
    <section
      onMouseEnter={() => !isBuilderMode && setIsPaused(true)}
      onMouseLeave={() => !isBuilderMode && setIsPaused(false)}
      aria-label={isSouq ? 'Hero Retail Slider' : isCoffee ? 'Hero Coffee Slider' : 'Hero Luxury Floral Slider'}
      className={`relative w-full overflow-hidden select-none group/slider ${
        isSouq
          ? isSplitHero
            ? 'h-[420px] sm:h-[480px] bg-[#f8fafc] text-[#111827]'
            : 'h-[460px] sm:h-[520px] md:h-[560px] bg-[#0f766e] text-white'
          : 'h-[460px] sm:h-[520px] md:h-[600px] lg:h-[640px] bg-[#0d2117] text-white'
      }`}
    >
      {/* Background Slides */}
      {slides.map((slide, index) => {
        const isActive = index === currentSlide;
        return (
          <div
            key={slide.id || `slide-${index}`}
            aria-hidden={!isActive}
            onClick={(e) => {
              if (isBuilderMode) {
                e.stopPropagation();
                onSelectSubElement?.('image', currentSlide);
              }
            }}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            } ${isBuilderMode ? 'cursor-pointer' : ''}`}
          >
            <div
              className={`w-full h-full transform-gpu transition-transform duration-700 ${
                isActive && !/souq-placeholder-/i.test(String(slide.image || '')) ? 'scale-105' : 'scale-100'
              }`}
            >
              <img
                src={slide.image}
                alt={isAr ? slide.titleAr : slide.title}
                className="w-full h-full object-cover object-center filter brightness-[0.88] contrast-[1.02]"
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </div>
            {/* Subtle Gradient Scrim for text readability */}
            <div
              className={`absolute inset-0 ${
                isSplitHero
                  ? 'bg-gradient-to-r from-white/90 via-white/40 to-transparent rtl:bg-gradient-to-l'
                  : 'bg-gradient-to-r from-black/75 via-black/35 to-transparent rtl:bg-gradient-to-l rtl:from-black/75 rtl:via-black/35 rtl:to-transparent'
              }`}
            />
            {isVideoHero && isActive && (
              <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                <span className="w-16 h-16 rounded-full bg-white/90 text-[#0f766e] flex items-center justify-center shadow-lg text-2xl font-black">
                  ▶
                </span>
              </div>
            )}

            {/* Builder Mode Image Edit Badge */}
            {isBuilderMode && isActive && (
              <div className="absolute top-4 start-4 z-30 opacity-0 group-hover/slider:opacity-100 transition-opacity pointer-events-none">
                <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg border border-white/20">
                  <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isAr ? `خلفية الشريحة (${currentSlide + 1}) - انقر للتغيير` : `Slide (${currentSlide + 1}) Photo - Click to change`}</span>
                </span>
              </div>
            )}
          </div>
        );
      })}

      {/* Hero Content (With Granular Click-to-Edit for Title, Subtitle, and Buttons) */}
      <div className="relative z-20 max-w-7xl mx-auto h-full px-12 sm:px-16 lg:px-16 flex items-center">
        <div className="max-w-xl space-y-3.5 sm:space-y-5 text-start">
          
          {/* 1. Main Heading (Title) */}
          <div
            onClick={(e) => {
              if (isBuilderMode) {
                e.stopPropagation();
                onSelectSubElement?.('title', currentSlide);
              }
            }}
            className={`relative group/elem-title rounded-xl transition-all ${
              isBuilderMode ? 'cursor-pointer hover:ring-2 hover:ring-indigo-400 p-1.5 -m-1.5' : ''
            } ${isBuilderMode && selectedSubElement === 'title' ? 'ring-2 ring-indigo-400 bg-black/40 p-1.5 -m-1.5 shadow-lg' : ''}`}
          >
            {isBuilderMode && (
              <div
                className={`absolute -top-3 start-0 z-30 px-2 py-0.5 rounded text-[10px] font-black flex items-center gap-1 shadow-sm transition-all pointer-events-none ${
                  selectedSubElement === 'title'
                    ? 'bg-indigo-600 text-white opacity-100 ring-1 ring-white'
                    : 'bg-slate-900/90 text-white opacity-0 group-hover/elem-title:opacity-100'
                }`}
              >
                <Edit3 className="w-3 h-3 text-amber-400" />
                <span>{isAr ? 'العنوان الرئيسي' : 'Heading'}</span>
              </div>
            )}
            <h1
              className={`text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight drop-shadow-md ${
                isSouq
                  ? isSplitHero
                    ? 'font-sans text-[#111827]'
                    : 'font-sans text-white'
                  : 'font-serif text-white'
              }`}
            >
              {isAr ? activeSlide.titleAr : activeSlide.title}
            </h1>
          </div>

          {/* 2. Subtitle / Description */}
          <div
            onClick={(e) => {
              if (isBuilderMode) {
                e.stopPropagation();
                onSelectSubElement?.('subtitle', currentSlide);
              }
            }}
            className={`relative group/elem-sub rounded-xl transition-all ${
              isBuilderMode ? 'cursor-pointer hover:ring-2 hover:ring-indigo-400 p-1.5 -m-1.5' : ''
            } ${isBuilderMode && selectedSubElement === 'subtitle' ? 'ring-2 ring-indigo-400 bg-black/40 p-1.5 -m-1.5 shadow-lg' : ''}`}
          >
            {isBuilderMode && (
              <div
                className={`absolute -top-3 start-0 z-30 px-2 py-0.5 rounded text-[10px] font-black flex items-center gap-1 shadow-sm transition-all pointer-events-none ${
                  selectedSubElement === 'subtitle'
                    ? 'bg-indigo-600 text-white opacity-100 ring-1 ring-white'
                    : 'bg-slate-900/90 text-white opacity-0 group-hover/elem-sub:opacity-100'
                }`}
              >
                <Edit3 className="w-3 h-3 text-amber-400" />
                <span>{isAr ? 'الوصف التوضيحی' : 'Subtitle'}</span>
              </div>
            )}
            <p
              className={`text-sm sm:text-base md:text-lg font-light max-w-md drop-shadow ${
                isSplitHero ? 'text-[#4b5563]' : isSouq ? 'text-white/90' : 'text-[#ded8cb]'
              }`}
            >
              {isAr ? activeSlide.subtitleAr : activeSlide.subtitle}
            </p>
          </div>

          {/* 3. Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            {/* Primary Button */}
            <div
              onClick={(e) => {
                if (isBuilderMode) {
                  e.stopPropagation();
                  onSelectSubElement?.('btn1', currentSlide);
                }
              }}
              className={`relative group/elem-btn1 rounded-full transition-all ${
                isBuilderMode ? 'cursor-pointer hover:ring-2 hover:ring-amber-400' : ''
              } ${isBuilderMode && selectedSubElement === 'btn1' ? 'ring-3 ring-amber-400 ring-offset-2 ring-offset-black/40' : ''}`}
            >
              {isBuilderMode && (
                <div
                  className={`absolute -top-3 start-1/2 -translate-x-1/2 z-30 px-2 py-0.2 rounded text-[9px] font-black flex items-center gap-1 shadow-sm transition-all pointer-events-none ${
                    selectedSubElement === 'btn1'
                      ? 'bg-amber-400 text-slate-950 opacity-100 ring-1 ring-white font-extrabold'
                      : 'bg-slate-900/90 text-white opacity-0 group-hover/elem-btn1:opacity-100'
                  }`}
                >
                  <Edit3 className="w-2.5 h-2.5 text-amber-400" />
                  <span>{isAr ? 'الزر الأول' : 'Btn 1'}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => handleAction(activeSlide.category)}
                className={`px-6 sm:px-8 py-3 rounded-full font-bold text-xs sm:text-sm transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 inline-flex items-center gap-2 cursor-pointer ${
                  isSouq
                    ? 'bg-[var(--souq-primary,#0d9488)] hover:bg-[var(--souq-primary-deep,#0f766e)] text-white'
                    : 'bg-[#f3e5c8] hover:bg-[#d4af37] text-[#102a1c]'
                }`}
              >
                <span>{isAr ? activeSlide.primaryBtnAr : activeSlide.primaryBtn}</span>
                {isAr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </button>
            </div>

            {/* Secondary Button */}
            {activeSlide.secondaryBtn && (
              <div
                onClick={(e) => {
                  if (isBuilderMode) {
                    e.stopPropagation();
                    onSelectSubElement?.('btn2', currentSlide);
                  }
                }}
                className={`relative group/elem-btn2 rounded-full transition-all ${
                  isBuilderMode ? 'cursor-pointer hover:ring-2 hover:ring-indigo-400' : ''
                } ${isBuilderMode && selectedSubElement === 'btn2' ? 'ring-3 ring-indigo-400 ring-offset-2 ring-offset-black/40' : ''}`}
              >
                {isBuilderMode && (
                  <div
                    className={`absolute -top-3 start-1/2 -translate-x-1/2 z-30 px-2 py-0.2 rounded text-[9px] font-black flex items-center gap-1 shadow-sm transition-all pointer-events-none ${
                      selectedSubElement === 'btn2'
                        ? 'bg-indigo-600 text-white opacity-100 ring-1 ring-white font-extrabold'
                        : 'bg-slate-900/90 text-white opacity-0 group-hover/elem-btn2:opacity-100'
                    }`}
                  >
                    <Edit3 className="w-2.5 h-2.5 text-amber-400" />
                    <span>{isAr ? 'الزر الثاني' : 'Btn 2'}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => handleAction()}
                  className="px-6 sm:px-8 py-3 rounded-full bg-black/40 hover:bg-black/60 text-white font-bold text-xs sm:text-sm border border-white/30 backdrop-blur-md transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <span>{isAr ? activeSlide.secondaryBtnAr : activeSlide.secondaryBtn}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Prev / Next Navigation Arrows */}
      <button
        type="button"
        onClick={(e) => {
          if (isBuilderMode) e.stopPropagation();
          prevSlide();
          if (isBuilderMode) onSelectSubElement?.('slide', currentSlide === 0 ? totalSlides - 1 : currentSlide - 1);
        }}
        aria-label="Previous slide"
        className={`absolute top-1/2 -translate-y-1/2 left-2 sm:left-5 z-30 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-black/35 text-white border border-white/20 shadow-lg backdrop-blur-md flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer touch-manipulation ${
          isSouq
            ? 'hover:bg-[var(--souq-primary,#0d9488)] hover:text-white hover:border-[var(--souq-primary,#0d9488)]'
            : 'hover:bg-[#d4af37] hover:text-[#102a1c] hover:border-[#d4af37]'
        }`}
      >
        <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
      </button>

      <button
        type="button"
        onClick={(e) => {
          if (isBuilderMode) e.stopPropagation();
          nextSlide();
          if (isBuilderMode) onSelectSubElement?.('slide', (currentSlide + 1) % totalSlides);
        }}
        aria-label="Next slide"
        className={`absolute top-1/2 -translate-y-1/2 right-2 sm:right-5 z-30 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-black/35 text-white border border-white/20 shadow-lg backdrop-blur-md flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer touch-manipulation ${
          isSouq
            ? 'hover:bg-[var(--souq-primary,#0d9488)] hover:text-white hover:border-[var(--souq-primary,#0d9488)]'
            : 'hover:bg-[#d4af37] hover:text-[#102a1c] hover:border-[#d4af37]'
        }`}
      >
        <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
      </button>

      {/* Slider Dots / Slide Selector */}
      <div className="absolute bottom-5 inset-x-0 z-30 flex items-center justify-center gap-2">
        {slides.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              if (isBuilderMode) e.stopPropagation();
              handleSetSlide(idx);
              if (isBuilderMode) onSelectSubElement?.('slide', idx);
            }}
            aria-label={`Slide ${idx + 1}`}
            className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer touch-manipulation ${
              idx === currentSlide
                ? isSouq
                  ? 'w-8 bg-[var(--souq-primary,#0d9488)] shadow-md ring-2 ring-white/60'
                  : 'w-8 bg-[#f3e5c8] shadow-md ring-2 ring-white/50'
                : 'w-2.5 bg-white/45 hover:bg-white/75'
            }`}
          />
        ))}
      </div>
    </section>
  );
};
