import React, { useState, useEffect, useMemo } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Product } from './index';
import { Header } from './components/Header';
import { MotionHeroSlider } from './components/MotionHeroSlider';
import { StoreFeaturesBar } from './components/StoreFeaturesBar';
import { TopCircularCategories } from './components/TopCircularCategories';
import { BestSellersSection } from './components/BestSellersSection';
import { PromoCountdownBanner } from './components/PromoCountdownBanner';
import { DiscountedBouquets3DGallery } from './components/DiscountedBouquets3DGallery';
import { ShopByCategorySection } from './components/ShopByCategorySection';
import { FeaturedCollectionsSection } from './components/FeaturedCollectionsSection';
import { OccasionAndWhyUsSection } from './components/OccasionAndWhyUsSection';
import { CustomGiftBanner } from './components/CustomGiftBanner';
import { TrendingThisWeekSection } from './components/TrendingThisWeekSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { ProductSectionSlider } from './components/ProductSectionSlider';
import { PromoBannersPair } from './components/PromoBannersPair';
import { FaqSection } from './components/FaqSection';
import { OfferVideoBanner } from './components/OfferVideoBanner';
import { MagazineSection } from './components/MagazineSection';
import { NewsletterSection } from './components/NewsletterSection';
import { Footer } from './components/Footer';
import { CuratedShowcase } from './components/CuratedShowcase';
import { SocialReelsSection } from './components/SocialReelsSection';
import { MarqueeBanner } from './components/MarqueeBanner';
import { MetricsSection } from './components/MetricsSection';
import { CartDrawer } from './components/CartDrawer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import { InvoiceAlertModal } from './components/InvoiceAlertModal';
import { AuthModal } from './components/AuthModal';
import { CartInterceptModal } from './components/CartInterceptModal';

import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ThankYouPage } from './pages/ThankYouPage';
import { UserCrmPage } from './pages/UserCrmPage';
import { MeccaStaticPage } from './pages/MeccaStaticPage';
import { usePrefs } from '../../i18n/PrefsContext';
import { useTenant } from '../../context/TenantContext';
import { ThemePreloader } from '../../components/common/ThemePreloader';
import { UnderConstructionPage } from '../../components/storefront/UnderConstructionPage';
import { readAllThemeSettings } from '../settings/themeSettingsStore';
import { MECCA_LOGO } from '../../data/hadayaMeccaData';
import { getLiveOrStoredBlocks, ThemeBlockElement } from '../../services/liveThemeSyncService';
import { captureTrafficSource } from '../../utils/trafficSource';
import { trackStorefrontEvent } from '../../utils/storefrontAnalytics';
import { getDefaultStoreTheme } from '../../auth/defaultTheme';
import { isSouqCommonTenant } from '../souqCommon/isSouqCommonTenant';
import { buildSouqStorefrontCssVars } from '../souqCommon/souqStorefrontCssVars';
import { SouqDetailedProductsSection, SouqProductTabsSection } from '../souqCommon/components';

interface MeccaGiftsThemeViewProps {
  initialPage?: string;
  onOpenStoreDashboard?: () => void;
  isAdmin?: boolean;
}

const MeccaGiftsInner: React.FC<MeccaGiftsThemeViewProps> = ({ initialPage, isAdmin = false }) => {
  const {
    currentPage,
    setCurrentPage,
    toastMessage,
    isAuthModalOpen,
    setIsAuthModalOpen,
    setLanguage,
    products,
    isCartInterceptOpen,
    cartInterceptConfig,
    handleCartInterceptPrimary,
    handleCartInterceptSecondary,
    handleCartInterceptClose,
  } = useApp();
  const { locale } = usePrefs();
  const { activeStore, storeActiveTheme, currentProducts } = useTenant();
  const [isAdminBypass, setIsAdminBypass] = useState(false);
  const activeThemeId =
    (activeStore?.id && storeActiveTheme?.[activeStore.id]) ||
    getDefaultStoreTheme(activeStore?.id);
  const isSouq = isSouqCommonTenant(activeStore, activeThemeId);
  const [blocksTick, setBlocksTick] = useState(0);

  useEffect(() => {
    if (isAdmin || !activeStore?.id) return;
    captureTrafficSource(activeStore.id);
    trackStorefrontEvent(activeStore.id, 'page_view', {
      path: typeof window !== 'undefined' ? `${window.location.pathname}#${currentPage || 'home'}` : `/${currentPage || 'home'}`,
    });
  }, [activeStore?.id, currentPage, isAdmin]);

  // Live reactivity: listen to page builder publishes and storage sync
  useEffect(() => {
    const handleSync = () => setBlocksTick((t) => t + 1);
    window.addEventListener('unityteck-theme-builder-published', handleSync);
    window.addEventListener('unityteck-data', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('unityteck-theme-builder-published', handleSync);
      window.removeEventListener('unityteck-data', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const activeBlocks = useMemo(() => {
    if (!activeStore?.id) return [];
    // Common tenants must NOT load flora blocks — use active / default theme id
    const themeId = isSouq ? activeThemeId || 'theme-souq-common-retail' : 'theme-flora-luxe';
    return getLiveOrStoredBlocks(activeStore.id, themeId, activeStore).filter(
      (b) => b.visible !== false && b.type !== 'header' && b.type !== 'footer'
    );
  }, [activeStore?.id, activeStore, blocksTick, isSouq, activeThemeId]);

  const themeSettings = useMemo(() => {
    if (!activeStore?.id) {
      return { maintenance: { enabled: false }, colors: {} } as ReturnType<typeof readAllThemeSettings>;
    }
    return readAllThemeSettings(activeStore.id, activeStore);
  }, [activeStore?.id, activeStore]);

  const isMaintenance = Boolean(themeSettings.maintenance?.enabled && !isAdminBypass);

  const souqCssVars = useMemo(() => {
    if (!isSouq) return undefined;
    return buildSouqStorefrontCssVars(themeSettings) as React.CSSProperties;
  }, [isSouq, themeSettings]);

  useEffect(() => {
    if (!isSouq || typeof document === 'undefined') return;
    const font = souqCssVars?.['--souq-font' as keyof React.CSSProperties];
    if (typeof font === 'string' && font.trim()) {
      document.documentElement.style.setProperty('--souq-font', font);
    }
  }, [isSouq, souqCssVars]);

  // Dynamic products per section derived from store catalog with rich fallbacks
  const sectionProducts = useMemo(() => {
    const raw = products && products.length > 0 ? products : [];
    const flowersOnly = activeStore.id === 'store-1';
    const list = flowersOnly
      ? raw.filter((p) => {
          const text = `${p.name} ${p.nameEn || ''} ${p.category} ${p.categoryEn || ''} ${(p.tags || []).join(' ')}`.toLowerCase();
          return !/coffee machine|مطحنة|espresso|seat cover|فرش سيارة|سيارة|bleco|نقل/.test(text);
        })
      : raw;

    const filterByKeywords = (keywords: string[], maxLimit: number = 6) => {
      return list
        .filter((p) => {
          const text = `${p.name} ${p.nameEn || ''} ${p.category} ${p.categoryEn || ''} ${(p.tags || []).join(' ')}`.toLowerCase();
          return keywords.some((k) => text.includes(k.toLowerCase()));
        })
        .slice(0, maxLimit);
    };

    return {
      discounted: filterByKeywords(['مخفض', 'عرض', 'خصم', 'promo', 'discount'], 6),
      natural: filterByKeywords(['طبيعي', 'باقة', 'rose', 'bouquet', 'peony', 'ورد', 'زهور'], 6),
      luxury: filterByKeywords(['ملكي', 'سلة', 'طقم', 'vip', 'hamper', 'luxury', 'نسائ'], 6),
      chocolate: filterByKeywords(['شوكول', 'باتشي', 'بستاني', 'choc'], 6),
      cake: filterByKeywords(['كيك', 'حلا', 'cake', 'ريد فيلفت', 'ميلاد'], 6),
      coffee: [] as Product[],
      vases: filterByKeywords(['فاز', 'كريستال', 'lily', 'orchid', 'vase'], 6),
      mawajeeb: filterByKeywords(['مواجيب', 'تراث', 'خشب', 'بخور'], 4),
    };
  }, [products, activeStore.id]);

  // Sync locale with prefs
  useEffect(() => {
    if (locale === 'ar' || locale === 'en') {
      setLanguage(locale);
    }
  }, [locale, setLanguage]);

  // Sync initialPage only when the prop itself changes from parent
  const initialPageRef = React.useRef(initialPage);
  useEffect(() => {
    if (initialPage && initialPage !== initialPageRef.current) {
      initialPageRef.current = initialPage;
      setCurrentPage(initialPage);
    }
  }, [initialPage, setCurrentPage]);

  if (isMaintenance) {
    return (
      <UnderConstructionPage
        config={themeSettings.maintenance}
        onBypassPreview={() => setIsAdminBypass(true)}
      />
    );
  }

  const wrapPublishedBlock = (b: ThemeBlockElement, node: React.ReactNode) => {
    const s = (b.settings && typeof b.settings === 'object' ? b.settings : {}) as Record<string, any>;
    const style: React.CSSProperties = {};
    if (s.bgColor) style.backgroundColor = s.bgColor;
    if (s.textColor) style.color = s.textColor;
    if (s.paddingTop != null && s.paddingTop !== '') style.paddingTop = `${Number(s.paddingTop)}px`;
    if (s.paddingBottom != null && s.paddingBottom !== '') style.paddingBottom = `${Number(s.paddingBottom)}px`;
    if (s.marginTop != null && s.marginTop !== '') style.marginTop = `${Number(s.marginTop)}px`;
    if (s.marginBottom != null && s.marginBottom !== '') style.marginBottom = `${Number(s.marginBottom)}px`;
    if (s.minHeight != null && s.minHeight !== '') style.minHeight = `${Number(s.minHeight)}px`;
    if (s.bgImage) {
      style.backgroundImage = `url("${s.bgImage}")`;
      style.backgroundSize = s.bgSize && s.bgSize !== 'default' ? s.bgSize : 'cover';
      style.backgroundPosition = s.bgPosition && s.bgPosition !== 'default' ? s.bgPosition : 'center';
      style.backgroundRepeat = s.bgRepeat || 'no-repeat';
    }
    const hasStyle = Object.keys(style).length > 0;
    if (!hasStyle) return <React.Fragment key={b.id}>{node}</React.Fragment>;
    return (
      <div key={b.id} data-block-id={b.id} data-block-type={b.type} style={style}>
        {node}
      </div>
    );
  };

  const renderSectionBlock = (b: ThemeBlockElement) => {
    const s = b.settings;
    switch (b.type) {
      case 'hero_slider':
      case 'hero': {
        const slides = Array.isArray(s?.slides) && s.slides.length > 0 ? s.slides : undefined;
        return wrapPublishedBlock(
          b,
          <MotionHeroSlider slides={slides} templateStyle={b.templateStyle} />,
        );
      }
      case 'brand_logos':
      case 'marquee_banner':
        return wrapPublishedBlock(b, <MarqueeBanner />);
      case 'store_features_bar':
      case 'features':
        return wrapPublishedBlock(b, <StoreFeaturesBar />);
      case 'circle_categories':
        return wrapPublishedBlock(
          b,
          <TopCircularCategories
            categories={s?.categories}
            columns={s?.columns}
            titleAr={s?.titleAr || s?.mainTitleAr}
            titleEn={s?.titleEn || s?.mainTitleEn}
            templateStyle={b.templateStyle}
            placeholderImage={s?.placeholderImage}
          />,
        );
      case 'best_sellers':
        if (isSouq) {
          return wrapPublishedBlock(
            b,
            <ProductSectionSlider
              title={locale === 'ar' ? (s?.titleAr || 'الأكثر مبيعاً') : (s?.titleEn || 'Top selling products')}
              titleEn={s?.titleEn || 'Top selling products'}
              subtitle={
                locale === 'ar'
                  ? (s?.subtitleAr || 'المنتجات الأكثر طلباً من عملائك')
                  : (s?.subtitleEn || 'Most ordered items from your catalog')
              }
              subtitleEn={s?.subtitleEn || 'Most ordered items from your catalog'}
              products={currentProducts || products}
              categoryFilter={s?.categoryFilter || ''}
              limit={s?.limit || 6}
              columns={Number(s?.columns) || 3}
              layout={s?.layout || 'slider'}
              cardVariantMode={s?.cardVariantMode === 'single' ? 'single' : 'mixed'}
              templateStyle={b.templateStyle}
            />,
          );
        }
        return wrapPublishedBlock(
          b,
          <BestSellersSection
            settings={{
              ...s,
              titleEn: s?.titleEn || 'Top selling products',
              titleAr: s?.titleAr || 'الأكثر مبيعاً',
              subtitleEn: s?.subtitleEn || 'Best sellers from your live catalog',
              subtitleAr: s?.subtitleAr || 'الأكثر طلباً من كتالوجك الحقيقي',
            }}
          />,
        );
      case 'promo_countdown_banner':
      case 'special_offer':
        return wrapPublishedBlock(b, <PromoCountdownBanner />);
      case 'detailed_products':
        if (isSouq) {
          return wrapPublishedBlock(
            b,
            <SouqDetailedProductsSection settings={s} templateStyle={b.templateStyle} />,
          );
        }
        return wrapPublishedBlock(b, <CuratedShowcase />);
      case 'curated_showcase':
        return wrapPublishedBlock(b, <CuratedShowcase />);
      case 'product_videos':
      case 'social_reels':
      case 'video_reels':
        return wrapPublishedBlock(
          b,
          <SocialReelsSection templateStyle={b.templateStyle} placeholderImage={s?.placeholderImage} />,
        );
      case 'product_tabs':
        if (isSouq) {
          return wrapPublishedBlock(
            b,
            <SouqProductTabsSection
              products={currentProducts || products}
              settings={s}
              templateStyle={b.templateStyle}
            />,
          );
        }
        return wrapPublishedBlock(
          b,
          <ProductSectionSlider
            title={
              locale === 'ar'
                ? s?.titleAr || 'أحدث المنتجات والعروض'
                : s?.titleEn || 'Latest Products & Offers'
            }
            titleEn={s?.titleEn || 'Latest Products & Offers'}
            subtitle={
              locale === 'ar'
                ? s?.subtitleAr || 'تشكيلة مختارة تلبي أعلى معايير الجودة'
                : s?.subtitleEn || 'Handpicked selection of quality products'
            }
            subtitleEn={s?.subtitleEn || 'Handpicked selection of quality products'}
            products={currentProducts || products}
            categoryFilter={s?.categoryFilter || ''}
            limit={s?.limit || 6}
            layout={s?.layout || 'slider'}
            columns={Number(s?.columns) || 3}
            cardVariantMode={s?.cardVariantMode === 'mixed' ? 'mixed' : 'single'}
            templateStyle={b.templateStyle}
          />,
        );
      case 'discounted_bouquets_3d':
        if (isSouq) return null;
        return wrapPublishedBlock(
          b,
          <DiscountedBouquets3DGallery products={sectionProducts.discounted} />,
        );
      case 'sec_natural_flowers':
      case 'product_section_natural':
        if (isSouq) {
          return wrapPublishedBlock(
            b,
            <ProductSectionSlider
              title={locale === 'ar' ? (s?.titleAr || 'منتجات مختارة ومميزة') : (s?.titleEn || 'Featured Products')}
              titleEn={s?.titleEn || 'Featured Products'}
              subtitle={locale === 'ar' ? (s?.subtitleAr || 'تشكيلة تلبي مختلف الاحتياجات بأعلى معايير الجودة') : (s?.subtitleEn || 'Carefully curated items meeting the highest quality standards')}
              subtitleEn={s?.subtitleEn || 'Carefully curated items meeting the highest quality standards'}
              products={currentProducts || products}
              categoryFilter={s?.categoryFilter || ''}
              limit={s?.limit || 6}
              columns={Number(s?.columns) || 3}
              layout={s?.layout || 'slider'}
              cardVariantMode={s?.cardVariantMode === 'single' ? 'single' : 'mixed'}
              templateStyle={b.templateStyle}
            />,
          );
        }
        return wrapPublishedBlock(
          b,
          <ProductSectionSlider
            title={locale === 'ar' ? (s?.titleAr || 'باقات الورود الطبيعية') : (s?.titleEn || 'Natural Fresh Flower Bouquets')}
            titleEn={s?.titleEn || 'Natural Fresh Flower Bouquets'}
            subtitle={locale === 'ar' ? (s?.subtitleAr || 'أجود أنواع الجوري الهولندي والإكوادوري المنسق بأيدي أمهر الخبراء') : (s?.subtitleEn || 'Finest Dutch and Ecuadorian long-stem roses tailored by master florists')}
            subtitleEn={s?.subtitleEn || 'Finest Dutch and Ecuadorian long-stem roses tailored by master florists'}
            products={sectionProducts.natural}
            categoryFilter="باقات الورود الطبيعية"
            limit={s?.limit || 6}
            layout={s?.layout || 'slider'}
          />,
        );
      case 'sec_chocolate_roses':
      case 'product_section_chocolate':
        if (isSouq) {
          return wrapPublishedBlock(
            b,
            <ProductSectionSlider
              title={locale === 'ar' ? (s?.titleAr || 'أحدث العروض والمنتجات') : (s?.titleEn || 'Latest Offers & Products')}
              titleEn={s?.titleEn || 'Latest Offers & Products'}
              subtitle={locale === 'ar' ? (s?.subtitleAr || 'أفضل المنتجات بأسعار تنافسية وجودة عالية') : (s?.subtitleEn || 'Best products at competitive prices')}
              subtitleEn={s?.subtitleEn || 'Best products at competitive prices'}
              products={currentProducts || products}
              categoryFilter={s?.categoryFilter || ''}
              limit={s?.limit || 6}
              columns={Number(s?.columns) || 3}
              layout={s?.layout || 'slider'}
              cardVariantMode={s?.cardVariantMode === 'single' ? 'single' : 'mixed'}
              templateStyle={b.templateStyle}
            />,
          );
        }
        return wrapPublishedBlock(
          b,
          <ProductSectionSlider
            title={locale === 'ar' ? (s?.titleAr || 'ورد وشوكولاتة بلجيكية فاخرة') : (s?.titleEn || 'Roses & Luxury Belgian Chocolates')}
            titleEn={s?.titleEn || 'Roses & Luxury Belgian Chocolates'}
            subtitle={locale === 'ar' ? (s?.subtitleAr || 'أفخم تشكيلات باتشي وبستاني المنسقة مع باقات الجوري الساحرة') : (s?.subtitleEn || 'Signature Patchi and Bostani chocolate boxes paired with fresh roses')}
            subtitleEn={s?.subtitleEn || 'Signature Patchi and Bostani chocolate boxes paired with fresh roses'}
            products={sectionProducts.chocolate}
            categoryFilter="ورد وشوكولاتة بلجيكية فاخرة"
            limit={s?.limit || 6}
            layout={s?.layout || 'slider'}
          />,
        );
      case 'sec_luxury_gifts':
      case 'product_section_luxury':
        if (isSouq) {
          return wrapPublishedBlock(
            b,
            <ProductSectionSlider
              title={locale === 'ar' ? (s?.titleAr || 'الأكثر طلباً ورواجاً') : (s?.titleEn || 'Most Popular Items')}
              titleEn={s?.titleEn || 'Most Popular Items'}
              subtitle={locale === 'ar' ? (s?.subtitleAr || 'تشكيلة مختارة من أكثر المنتجات طلباً من عملائنا') : (s?.subtitleEn || 'Top trending products loved by shoppers')}
              subtitleEn={s?.subtitleEn || 'Top trending products loved by shoppers'}
              products={currentProducts || products}
              categoryFilter={s?.categoryFilter || ''}
              limit={s?.limit || 6}
              columns={Number(s?.columns) || 3}
              layout={s?.layout || 'slider'}
              cardVariantMode={s?.cardVariantMode === 'single' ? 'single' : 'mixed'}
              templateStyle={b.templateStyle}
            />,
          );
        }
        return wrapPublishedBlock(
          b,
          <ProductSectionSlider
            title={locale === 'ar' ? (s?.titleAr || 'هدايا ملكية فاخرة (رجالية ونسائية)') : (s?.titleEn || 'Royal Luxury Gift Sets (Men & Women)')}
            titleEn={s?.titleEn || 'Royal Luxury Gift Sets (Men & Women)'}
            subtitle={locale === 'ar' ? (s?.subtitleAr || 'أطقم هدايا استثنائية تضم عطوراً فاخرة، ساعات، أطقم مجوهرات وباقات زهور نضرة') : (s?.subtitleEn || 'Signature executive and feminine luxury gift sets with blooms and fine accessories')}
            subtitleEn={s?.subtitleEn || 'Signature executive and feminine luxury gift sets with blooms and fine accessories'}
            products={sectionProducts.luxury}
            categoryFilter="هدايا رجالية"
            limit={s?.limit || 6}
            layout={s?.layout || 'slider'}
          />,
        );
      case 'trending_this_week':
        if (isSouq) {
          return wrapPublishedBlock(
            b,
            <ProductSectionSlider
              title={
                locale === 'ar'
                  ? (s?.titleAr || 'الأكثر رواجاً هذا الأسبوع')
                  : (s?.titleEn || 'Trending this week')
              }
              titleEn={s?.titleEn || 'Trending this week'}
              subtitle={
                locale === 'ar'
                  ? (s?.subtitleAr || 'اختيارات شائعة من متجرك')
                  : (s?.subtitleEn || 'Popular picks from your store')
              }
              subtitleEn={s?.subtitleEn || 'Popular picks from your store'}
              products={currentProducts || products}
              categoryFilter={s?.categoryFilter || ''}
              limit={s?.limit || 6}
              columns={Number(s?.columns) || 3}
              layout={s?.layout || 'slider'}
              cardVariantMode={s?.cardVariantMode === 'single' ? 'single' : 'mixed'}
              templateStyle={b.templateStyle}
            />,
          );
        }
        return wrapPublishedBlock(
          b,
          <TrendingThisWeekSection
            settings={{
              ...s,
              titleEn: s?.titleEn,
              titleAr: s?.titleAr,
            }}
          />,
        );
      case 'occasion_why_us':
        if (isSouq) return null;
        return wrapPublishedBlock(b, <OccasionAndWhyUsSection settings={s} />);
      case 'custom_gift_banner':
        if (isSouq) return null;
        return wrapPublishedBlock(b, <CustomGiftBanner settings={s} />);
      case 'promo_banners_pair':
        return wrapPublishedBlock(
          b,
          <PromoBannersPair
            settings={{
              ...s,
              single: s?.single || b.templateStyle === 'promo-banner',
              templateStyle: b.templateStyle,
            }}
          />,
        );
      case 'metrics_section':
        return wrapPublishedBlock(b, <MetricsSection settings={s} />);
      case 'featured_collections':
        return wrapPublishedBlock(b, <FeaturedCollectionsSection settings={s} />);
      case 'featured_products':
      case 'promotions': {
        const pool =
          (currentProducts && currentProducts.length > 0
            ? currentProducts
            : products) || [];
        return wrapPublishedBlock(
          b,
          <ProductSectionSlider
            title={
              locale === 'ar'
                ? s?.titleAr || (b.type === 'promotions' ? 'عروض' : 'منتجات مميزة')
                : s?.titleEn || (b.type === 'promotions' ? 'Promotions' : 'Featured Products')
            }
            titleEn={s?.titleEn || (b.type === 'promotions' ? 'Promotions' : 'Featured Products')}
            subtitle={
              locale === 'ar'
                ? s?.subtitleAr || 'منتجات متجرك من الكتالوج الحقيقي'
                : s?.subtitleEn || 'Products from your live catalog'
            }
            subtitleEn={s?.subtitleEn || 'Products from your live catalog'}
            products={pool.slice(0, s?.limit || 6)}
            categoryFilter=""
            limit={s?.limit || 6}
            columns={s?.columns || 3}
            layout={s?.layout || (String(b.templateStyle || '').includes('slider') ? 'slider' : 'grid')}
            cardVariantMode={s?.cardVariantMode === 'mixed' ? 'mixed' : 'single'}
            templateStyle={b.templateStyle}
          />,
        );
      }
      case 'reviews':
      case 'testimonials':
        return wrapPublishedBlock(b, <TestimonialsSection settings={s} />);
      case 'newsletter':
        return wrapPublishedBlock(b, <NewsletterSection />);
      case 'faq':
        return wrapPublishedBlock(b, <FaqSection settings={s} />);
      case 'offer_video_banner':
        return wrapPublishedBlock(b, <OfferVideoBanner />);
      case 'magazine_section':
        return wrapPublishedBlock(
          b,
          <MagazineSection templateStyle={b.templateStyle} placeholderImage={s?.placeholderImage} />,
        );
      case 'shop_by_category':
        return wrapPublishedBlock(
          b,
          <ShopByCategorySection templateStyle={b.templateStyle} settings={s} />,
        );
      default:
        return null;
    }
  };

  return (
    <div
      data-theme={isSouq ? 'souq-common' : undefined}
      style={souqCssVars}
      className={`min-h-screen flex flex-col relative overflow-x-hidden w-full max-w-[100vw] ${
        isSouq
          ? 'souq-common-theme-root bg-[var(--souq-card-bg,#ffffff)] text-[var(--souq-text,#111827)] selection:bg-[color-mix(in_srgb,var(--souq-primary)_20%,transparent)]'
          : 'font-sans bg-[#FAF9F5] text-[#202521] selection:bg-[#102a1c]/20'
      }`}
    >
      {/* Branded Luxury Storefront Preloader */}
      <ThemePreloader
        enabled={themeSettings.colors?.enableLoadingScreen ?? false}
        isLoading={false}
        storeName={activeStore.name}
        storeNameAr={activeStore.name}
        title={themeSettings.colors?.loadingTitle}
        subtitle={themeSettings.colors?.loadingSubtitle}
        logoUrl={themeSettings.colors?.loadingLogoUrl || activeStore.logo || MECCA_LOGO}
      />

      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#102a1c] text-[#e6ca98] text-xs font-semibold px-5 py-3 rounded-full shadow-2xl border border-[#e6ca98]/40 animate-in fade-in slide-in-from-top-4 duration-300">
          {toastMessage}
        </div>
      )}

      {/* Main Header with Logo, Search, User, Bag, Language & Mega Menu */}
      <Header customSettings={themeSettings.customHeader} />

      {/* Slide-out Cart Drawer with WhatsApp Order */}
      <CartDrawer />

      {/* Official ZATCA VAT Tax Electronic Invoice Popup Modal */}
      <InvoiceAlertModal />

      {/* Google 1-Click Sign In & Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      {/* 1st-Click Smart Cart Intercept Modal (Loyalty, Gifts, Save Cart) */}
      <CartInterceptModal
        isOpen={isCartInterceptOpen}
        onClose={handleCartInterceptClose}
        config={cartInterceptConfig}
        language={locale === 'en' ? 'en' : 'ar'}
        onPrimaryAction={handleCartInterceptPrimary}
        onSecondaryAction={handleCartInterceptSecondary}
      />

      {/* Page Routing */}
      <main className="flex-1">
        {currentPage === 'home' && (
          <>
            {activeBlocks.map((b) => renderSectionBlock(b))}
          </>
        )}

        {currentPage === 'catalog' && <CatalogPage />}
        {currentPage === 'product' && <ProductDetailPage />}
        {currentPage === 'cart' && <CartPage />}
        {currentPage === 'checkout' && <CheckoutPage />}
        {currentPage === 'thankyou' && <ThankYouPage />}
        {currentPage === 'crm' && <UserCrmPage />}
        {['privacy', 'return', 'terms', 'shipping', 'about', 'contact', 'faq', 'track-order'].includes(currentPage) && (
          <MeccaStaticPage slug={currentPage} />
        )}

        {!['home', 'catalog', 'product', 'cart', 'checkout', 'thankyou', 'crm', 'privacy', 'return', 'terms', 'shipping', 'about', 'contact', 'faq', 'track-order'].includes(currentPage) && (
          <>
            {activeBlocks.map((b) => renderSectionBlock(b))}
          </>
        )}
      </main>

      {/* Luxury Emerald Footer matching Image 2 */}
      <Footer />

      {/* Mobile-First Sticky Bottom Nav */}
      <MobileBottomNav />

      {/* Floating WhatsApp Concierge Button */}
      {!isAdmin && <WhatsAppFloatingButton isAdmin={isAdmin} />}
    </div>
  );
};

export const MeccaGiftsThemeView: React.FC<MeccaGiftsThemeViewProps> = (props) => {
  return (
    <AppProvider>
      <MeccaGiftsInner {...props} />
    </AppProvider>
  );
};
