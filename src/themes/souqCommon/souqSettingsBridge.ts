/**
 * Bridge docs/37 API bag (productCard, colors.light, whatsapp, …)
 * ↔ Customize Themes UI store (productCards, flat colors, general.*).
 * Preserves builder / by_theme on PUT. store_id isolation stays in callers.
 */
import { SOUQ_COMMON_SETTINGS_DEFAULTS } from './commonSettingsDefaults';

export function isSouqCommonThemeId(themeId?: string | null): boolean {
  const t = (themeId || '').toLowerCase();
  return t.includes('souq-common') || t.includes('souqcommon');
}

type Loose = Record<string, unknown>;

function asObj(v: unknown): Loose {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : {};
}

function bool(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

function num(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

/** When API/local JSON has docs/37 keys, map them onto UI AllThemeSettings-shaped object. */
export function applySouqApiBagToUiSettings(ui: Loose, apiBag: Loose): Loose {
  const bag = { ...SOUQ_COMMON_SETTINGS_DEFAULTS, ...apiBag } as Loose;
  const gApi = asObj(bag.general);
  const pcApi = asObj(bag.productCard);
  const colorsApi = asObj(bag.colors);
  const light = asObj(colorsApi.light);
  const branding = asObj(bag.branding);
  const chrome = asObj(bag.chrome);
  const wa = asObj(bag.whatsapp);
  const bg = asObj(bag.background);

  const general = { ...asObj(ui.general) };
  if (typeof gApi.arabicNumerals === 'boolean') general.arabicNumerals = gApi.arabicNumerals;
  if (typeof gApi.breadcrumbs === 'boolean') general.breadcrumbNav = gApi.breadcrumbs;
  if (typeof gApi.autoAnimation === 'boolean') general.homepageAnimations = gApi.autoAnimation;
  if (typeof gApi.protectStoreContent === 'boolean') {
    general.contentProtection = gApi.protectStoreContent;
  } else if (
    typeof gApi.preventImageDownload === 'boolean' ||
    typeof gApi.preventDescriptionCopy === 'boolean'
  ) {
    general.contentProtection = Boolean(gApi.preventImageDownload || gApi.preventDescriptionCopy);
  }
  if (typeof pcApi.equalHeightsHome === 'boolean') {
    general.equalProductHeights = pcApi.equalHeightsHome;
  }
  if (str(branding.fontFamily)) general.fontFamily = branding.fontFamily;
  if (typeof chrome.alternativeLogoUrl === 'string') {
    general.alternativeLogoUrl = chrome.alternativeLogoUrl;
  }
  // Keep docs/37-only flags on general for form round-trip
  general.platformAttribution = bool(
    gApi.platformAttribution,
    SOUQ_COMMON_SETTINGS_DEFAULTS.general.platformAttribution,
  );
  general.notifyMeOnCard = bool(
    gApi.notifyMeOnCard,
    SOUQ_COMMON_SETTINGS_DEFAULTS.general.notifyMeOnCard,
  );

  const colors = { ...asObj(ui.colors) };
  if (typeof colorsApi.enableModeSwitch === 'boolean') {
    colors.enableDarkModeSwitch = colorsApi.enableModeSwitch;
  }
  if (typeof colorsApi.forceDark === 'boolean') colors.forceDarkMode = colorsApi.forceDark;
  if (str(light.background)) colors.primaryBgColor = light.background;
  if (str(light.backgroundSecondary)) colors.secondaryBgColor = light.backgroundSecondary;
  if (str(light.text)) colors.mainTextColor = light.text;
  if (str(light.textSecondary)) colors.secondaryTextColor = light.textSecondary;
  if (str(light.headerBg)) colors.headerBgColor = light.headerBg;
  if (str(light.headerText)) colors.headerTextColor = light.headerText;
  if (str(light.productCardBg)) colors.productCardBgColor = light.productCardBg;
  if (str(light.promoLabelBg)) colors.promoLabelBgColor = light.promoLabelBg;
  if (typeof wa.enabled === 'boolean') colors.enableWhatsAppBtn = wa.enabled;
  if (typeof bg.imageEnabled === 'boolean') colors.enablePatternBg = bg.imageEnabled;

  const productCards = { ...asObj(ui.productCards) };
  if (typeof pcApi.productsPerRow === 'number') productCards.productsPerRow = pcApi.productsPerRow;
  if (typeof pcApi.imageHeightUnits === 'number') {
    productCards.imageHeight = pcApi.imageHeightUnits;
  }
  if (typeof pcApi.equalHeightsHome === 'boolean') productCards.equalHeight = pcApi.equalHeightsHome;
  if (typeof pcApi.roundedCorners === 'boolean') productCards.roundedCards = pcApi.roundedCorners;
  if (typeof pcApi.borderEnabled === 'boolean') productCards.addBorder = pcApi.borderEnabled;
  if (str(pcApi.borderColor)) productCards.borderColor = pcApi.borderColor;
  if (typeof pcApi.hoverZoom === 'boolean') {
    productCards.changeImageOnHover = pcApi.hoverZoom;
    productCards.zoomEffect = pcApi.hoverZoom ? 'deep' : 'light';
  }
  if (pcApi.imageFit === 'contain' || pcApi.imageFit === 'cover') {
    productCards.imageFit = pcApi.imageFit;
  }
  if (typeof gApi.notifyMeOnCard === 'boolean') productCards.showNotifyMe = gApi.notifyMeOnCard;
  if (typeof gApi.mobileStickyAtc === 'boolean') general.mobileStickyAtc = gApi.mobileStickyAtc;
  if (!str((productCards as { cardDesignPreset?: string }).cardDesignPreset)) {
    (productCards as { cardDesignPreset?: string }).cardDesignPreset = 'royal-luxury';
  }

  return {
    ...ui,
    ...apiBag,
    general,
    colors,
    productCards,
    productCard: bag.productCard ?? SOUQ_COMMON_SETTINGS_DEFAULTS.productCard,
    whatsapp: bag.whatsapp ?? SOUQ_COMMON_SETTINGS_DEFAULTS.whatsapp,
    footer: bag.footer ?? SOUQ_COMMON_SETTINGS_DEFAULTS.footer,
    header: bag.header ?? SOUQ_COMMON_SETTINGS_DEFAULTS.header,
    productPage: bag.productPage ?? SOUQ_COMMON_SETTINGS_DEFAULTS.productPage,
    branding: bag.branding ?? SOUQ_COMMON_SETTINGS_DEFAULTS.branding,
    chrome: bag.chrome ?? SOUQ_COMMON_SETTINGS_DEFAULTS.chrome,
    background: bag.background ?? SOUQ_COMMON_SETTINGS_DEFAULTS.background,
    builder: apiBag.builder ?? ui.builder,
    by_theme: apiBag.by_theme ?? ui.by_theme,
  };
}

/** Before Hostinger PUT: write UI toggles back into docs/37 keys; never drop builder. */
export function mergeUiIntoSouqApiBag(ui: Loose, previousApi?: Loose): Loose {
  const prev = asObj(previousApi);
  const generalUi = asObj(ui.general);
  const colorsUi = asObj(ui.colors);
  const pcUi = asObj(ui.productCards);
  const prevG = asObj(prev.general);
  const prevPc = asObj(prev.productCard);
  const prevColors = asObj(prev.colors);
  const lightPrev = asObj(prevColors.light);

  const general = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.general,
    ...prevG,
    arabicNumerals: bool(generalUi.arabicNumerals, bool(prevG.arabicNumerals)),
    breadcrumbs: bool(generalUi.breadcrumbNav, bool(prevG.breadcrumbs, true)),
    autoAnimation: bool(generalUi.homepageAnimations, bool(prevG.autoAnimation, true)),
    protectStoreContent: bool(generalUi.contentProtection, bool(prevG.protectStoreContent)),
    platformAttribution: bool(
      generalUi.platformAttribution,
      bool(prevG.platformAttribution, false),
    ),
    notifyMeOnCard: bool(
      generalUi.notifyMeOnCard ?? pcUi.showNotifyMe,
      bool(prevG.notifyMeOnCard, true),
    ),
    preventImageDownload: bool(
      generalUi.preventImageDownload ?? generalUi.contentProtection,
      bool(prevG.preventImageDownload),
    ),
    preventDescriptionCopy: bool(
      generalUi.preventDescriptionCopy ?? generalUi.contentProtection,
      bool(prevG.preventDescriptionCopy),
    ),
    mobileStickyAtc: bool(generalUi.mobileStickyAtc, bool(prevG.mobileStickyAtc)),
  };

  const productCard = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.productCard,
    ...prevPc,
    ...asObj(ui.productCard),
    equalHeightsHome: bool(
      generalUi.equalProductHeights ?? pcUi.equalHeight,
      bool(prevPc.equalHeightsHome, true),
    ),
    equalHeightsCategory: bool(
      generalUi.equalProductHeights ?? pcUi.equalHeight,
      bool(prevPc.equalHeightsCategory, true),
    ),
    productsPerRow: num(pcUi.productsPerRow, num(prevPc.productsPerRow, 4)),
    imageHeightUnits: num(pcUi.imageHeight, num(prevPc.imageHeightUnits, 17)),
    roundedCorners: bool(pcUi.roundedCards, bool(prevPc.roundedCorners, true)),
    borderEnabled: bool(pcUi.addBorder, bool(prevPc.borderEnabled)),
    borderColor: str(pcUi.borderColor, str(prevPc.borderColor, '#e5e7eb')),
    hoverZoom: bool(
      pcUi.changeImageOnHover ?? (pcUi.zoomEffect === 'deep'),
      bool(prevPc.hoverZoom),
    ),
    imageFit: (str(pcUi.imageFit, str(prevPc.imageFit, 'cover')) === 'contain' ? 'contain' : 'cover') as
      | 'cover'
      | 'contain',
  };

  const colors = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.colors,
    ...prevColors,
    enableModeSwitch: bool(colorsUi.enableDarkModeSwitch, bool(prevColors.enableModeSwitch, true)),
    forceDark: bool(colorsUi.forceDarkMode, bool(prevColors.forceDark)),
    light: {
      ...SOUQ_COMMON_SETTINGS_DEFAULTS.colors.light,
      ...lightPrev,
      background: str(colorsUi.primaryBgColor, str(lightPrev.background, '#ffffff')),
      backgroundSecondary: str(
        colorsUi.secondaryBgColor,
        str(lightPrev.backgroundSecondary, '#ffffff'),
      ),
      text: str(colorsUi.mainTextColor, str(lightPrev.text, '#111827')),
      textSecondary: str(colorsUi.secondaryTextColor, str(lightPrev.textSecondary, '#4b5563')),
      headerBg: str(colorsUi.headerBgColor, str(lightPrev.headerBg, '#ffffff')),
      headerText: str(colorsUi.headerTextColor, str(lightPrev.headerText, '#272a32')),
      productCardBg: str(colorsUi.productCardBgColor, str(lightPrev.productCardBg, '#ffffff')),
      promoLabelBg: str(colorsUi.promoLabelBgColor, str(lightPrev.promoLabelBg, '#ef4444')),
    },
  };

  const whatsapp = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.whatsapp,
    ...asObj(prev.whatsapp),
    ...asObj(ui.whatsapp),
    enabled: bool(colorsUi.enableWhatsAppBtn, bool(asObj(prev.whatsapp).enabled, true)),
  };

  const branding = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.branding,
    ...asObj(prev.branding),
    ...asObj(ui.branding),
    fontFamily: str(generalUi.fontFamily, str(asObj(prev.branding).fontFamily, 'Tajawal')),
  };

  const chrome = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.chrome,
    ...asObj(prev.chrome),
    ...asObj(ui.chrome),
    alternativeLogoUrl: str(
      generalUi.alternativeLogoUrl,
      str(asObj(prev.chrome).alternativeLogoUrl, ''),
    ),
  };

  const background = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.background,
    ...asObj(prev.background),
    ...asObj(ui.background),
    imageEnabled: bool(colorsUi.enablePatternBg, bool(asObj(prev.background).imageEnabled)),
  };

  return {
    ...prev,
    ...ui,
    general,
    productCard,
    colors,
    whatsapp,
    branding,
    chrome,
    background,
    header: ui.header ?? prev.header ?? SOUQ_COMMON_SETTINGS_DEFAULTS.header,
    footer: ui.footer ?? prev.footer ?? SOUQ_COMMON_SETTINGS_DEFAULTS.footer,
    productPage: ui.productPage ?? prev.productPage ?? SOUQ_COMMON_SETTINGS_DEFAULTS.productPage,
    modules: ui.modules ?? prev.modules ?? SOUQ_COMMON_SETTINGS_DEFAULTS.modules,
    builder: ui.builder ?? prev.builder,
    by_theme: ui.by_theme ?? prev.by_theme,
  };
}
