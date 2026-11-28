/**
 * Shared defaults for ALL theme-souq-common-* packs.
 * Source: docs/37 + docs/_incoming/store-themes-doc.txt (ثيمات المتجر).
 * Home blocks (easiest styles): `./defaultHomeBlocks.ts`
 */
export const SOUQ_COMMON_SETTINGS_DEFAULTS = {
  general: {
    arabicNumerals: false,
    preventImageDownload: false,
    preventDescriptionCopy: false,
    protectStoreContent: false,
    platformAttribution: false, // Souq only — never “Made With Salla”
    breadcrumbs: true,
    autoAnimation: true,
    notifyMeOnCard: true,
  },
  productCard: {
    equalHeightsHome: true,
    equalHeightsCategory: true,
    equalHeightsSliders: true,
    imageHeightUnits: 17,
    productsPerRow: 4,
    roundedCorners: true,
    borderEnabled: false,
    borderColor: '#e5e7eb',
    imageFit: 'cover' as 'cover' | 'contain',
    hoverAnimation: true,
    hoverZoom: false,
  },
  header: {
    showLogo: true,
    whiteLogoUrl: '',
    logoWidth: 0,
    logoHeight: 48,
    centerLogo: false,
    sidebarMenuDesktop: false,
    defaultMenu: true,
    stickyNav: true,
    transparentMenu: false,
    moreCategoriesEnabled: true,
    categoriesBeforeMore: 8,
    hideTopBar: false,
    hideImportantLinks: false,
    hideSocial: false,
    darkTopBar: false,
    backgroundColor: '#ffffff',
    textColor: '#272a32',
    cartIconStyle: 'bag',
  },
  footer: {
    showLogo: true,
    logoUrl: '',
    logoWidth: 0,
    logoHeight: 64,
    bottomMenu: true,
    footerLinks: true,
    forceDark: false,
    backgroundColor: '#f3f4f6',
    textColor: '#374151',
    bottomBarBackground: '#e5e7eb',
    centerContent: false,
    traditionalLayout: true,
    importantLinksTwoColumns: false,
    importantLinksBullets: false,
    enhancedSocialIcons: true,
    circularSocialIcons: true,
    contactAsIcons: true,
    contactTitleEn: '',
    contactTitleAr: '',
    showSmallBusinessVerification: false,
    showVerificationNumber: false,
  },
  productPage: {
    showTags: true,
    showShortDescription: true,
    showFullDescription: true,
    fullDescriptionPosition: 'below_title' as 'below_title' | 'lower',
  },
  whatsapp: {
    enabled: true,
    number: '',
    messageEn: '',
    messageAr: '',
    positionRight: true,
  },
  background: {
    imageEnabled: false,
    imageUrl: '',
  },
  branding: {
    fontFamily: 'Tajawal',
    /** Souq retail identity — NOT flora #102a1c / gold #d4af37 */
    primaryColor: '#0d9488',
  },
  colors: {
    enableModeSwitch: true,
    forceDark: false,
    light: {
      background: '#ffffff',
      backgroundSecondary: '#ffffff',
      text: '#111827',
      textSecondary: '#4b5563',
      headerBg: '#ffffff',
      headerText: '#272a32',
      productCardBg: '#ffffff',
      promoLabelBg: '#ef4444',
      footerBg: '#f3f4f6',
      footerText: '#374151',
    },
    dark: {
      background: '#1d1f1f',
      backgroundSecondary: '#0e0f0f',
      text: '#ffffff',
      textSecondary: '#cccccc',
      headerBg: '#0e0f0f',
      headerText: '#ffffff',
      productCardBg: '#1d1f1f',
      promoLabelBg: '#ef4444',
      footerBg: '#0e0f0f',
      footerText: '#cccccc',
    },
  },
  chrome: {
    mergeHeaderHero: false,
    darkTransparentOverlay: false,
    alternativeLogoUrl: '',
    fixAltLogoOnSlider: false,
  },
  modules: {
    homepageAnimations: true,
    customCss: '',
    enableCustomCss: false,
    productSlider: {
      source: 'latest' as
        | 'category'
        | 'best_sellers'
        | 'latest'
        | 'selected'
        | 'random'
        | 'highest_rated'
        | 'tagged',
      count: 6,
      autoPlay: true,
      showArrows: true,
      showDots: true,
      infinite: true,
    },
    mobileStickyAtc: {
      enabled: false,
      showButton: true,
      showQty: true,
      showPrice: true,
      showImage: false,
      showName: false,
    },
  },
} as const;

export type SouqCommonSettings = typeof SOUQ_COMMON_SETTINGS_DEFAULTS;
