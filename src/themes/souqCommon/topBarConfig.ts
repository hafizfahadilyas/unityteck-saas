/**
 * Phase 1 — Storefront Top Bar Schema, Presets & Helpers
 * Source of Truth: Store_Themes_English_Edited.docx (Pages 9, 16, 50–54 · image3, image8, image33, image34)
 * Strictly presentation-scoped per store_id; zero mock commerce records.
 */

export type SouqTopBarDesignOption =
  | 'option-1-conversion-utility'
  | 'option-2-minimal-marquee';

export type SouqTopBarIconName =
  | 'Gift'
  | 'Truck'
  | 'Percent'
  | 'Sparkles'
  | 'ShieldCheck'
  | 'Tag';

export type SouqTopBarAnimationType =
  | 'rotate-fade'
  | 'slide-right'
  | 'slide-left'
  | 'marquee'
  | 'typing';

export type SouqTopBarBgType = 'solid' | 'gradient' | 'glass' | 'transparent';

export type SouqTopBarCountdownStyle = 'boxes' | 'minimal';

export type SouqTopBarLinkType =
  | 'Product'
  | 'Category'
  | 'Brand'
  | 'Landing Page'
  | 'Article'
  | 'Blog'
  | 'Discount Page'
  | 'External Link';

export interface SouqTopBarMessage {
  id: string;
  icon: SouqTopBarIconName;
  badgeAr: string;
  badgeEn: string;
  textAr: string;
  textEn: string;
  linkType: SouqTopBarLinkType;
  linkUrl: string;
  active: boolean;
}

export interface SouqTopBarQuickLink {
  id: string;
  labelAr: string;
  labelEn: string;
  url: string;
  active: boolean;
}

export interface SouqTopBarSettings {
  // Visibility & Device Scope (P9, P52–P54)
  enabled: boolean;
  designOption: SouqTopBarDesignOption;
  desktopVersion: boolean;
  mobileVersion: boolean;
  displayScope: 'all' | 'home';
  scheduleEnabled: boolean;
  startDate: string;
  endDate: string;

  // Promotional Messages & Rotation (P51, P53, image34)
  messages: SouqTopBarMessage[];
  autoRotate: boolean;
  rotationIntervalSec: number;
  showBadge: boolean;

  // Appearance & Typography (P52, image34)
  bgType: SouqTopBarBgType;
  bgColor: string;
  bgGradientEnd: string;
  textColor: string;
  iconColor: string;
  fontSizePx: number;
  fontWeight: '500' | '600' | '700';
  textAlign: 'center' | 'start' | 'end';
  letterSpacing: 'normal' | 'wide';
  addTopSpacing: boolean;
  stickyOnScroll: boolean;
  contentWidth: 'full' | 'boxed';

  // Motion & Interaction (P52, P53)
  animationType: SouqTopBarAnimationType;
  animationSpeed: 'slow' | 'medium' | 'fast';
  pauseOnHover: boolean;

  // Inline Countdown (P53, image34)
  enableCountdown: boolean;
  countdownEndDate: string;
  countdownStyle: SouqTopBarCountdownStyle;
  showDays: boolean;
  showHours: boolean;
  showMinutes: boolean;
  showSeconds: boolean;

  // CTA Button (image34)
  showButton: boolean;
  buttonTextAr: string;
  buttonTextEn: string;
  buttonLink: string;
  buttonStyle: 'filled' | 'outline';
  buttonSize: 'sm' | 'md';

  // Dismiss & Choice Persistence (P53, image34)
  showCloseButton: boolean;
  rememberCloseChoice: boolean;
  hideDurationDays: number;

  // Store Utility Strip (P9 Header Top Bar, image3, image8)
  showUtilityBar: boolean;
  darkTopBar: boolean;
  showContactInfo: boolean;
  contactPhone: string;
  contactEmail: string;
  hideImportantLinks: boolean;
  importantLinks: SouqTopBarQuickLink[];
  hideSocialLinks: boolean;
  showCurrencyBadge: boolean;
  showLanguageSwitcher: boolean;
  showDarkModeToggle: boolean;

  // Mobile-Specific Controls (P53, image34 card 9)
  mobileFontSizePx: number;
  mobileAnimationType: 'inherit' | SouqTopBarAnimationType;
  mobileAnimationSpeed: 'slow' | 'medium' | 'fast';
  useMobileMessage: boolean;
  mobileMessageAr: string;
  mobileMessageEn: string;

  // Custom CSS Class (P54)
  customCssClass: string;
}

export const DEFAULT_SOUQ_TOP_BAR_MESSAGES: SouqTopBarMessage[] = [
  {
    id: 'tb-msg-1',
    icon: 'Truck',
    badgeAr: 'شحن سريع',
    badgeEn: 'Fast Delivery',
    textAr: 'شحن مجاني لجميع مناطق المملكة للطلبات فوق ٢٠٠ ر.س',
    textEn: 'Free nationwide KSA shipping on all orders above 200 SAR',
    linkType: 'Discount Page',
    linkUrl: '#offers',
    active: true,
  },
  {
    id: 'tb-msg-2',
    icon: 'Gift',
    badgeAr: 'عرض لفترة محدودة',
    badgeEn: 'Limited Offer',
    textAr: 'خصم إضافي ١٥٪ على التشكيلة المختارة — استخدم الرمز SOUQ15',
    textEn: 'Extra 15% OFF curated seasonal picks — Use code SOUQ15',
    linkType: 'Discount Page',
    linkUrl: '#offers',
    active: true,
  },
  {
    id: 'tb-msg-3',
    icon: 'ShieldCheck',
    badgeAr: 'دفع آمن',
    badgeEn: 'Secure Checkout',
    textAr: 'خيارات دفع مرنة وآمنة عبر مدى وأبل باي وتابي وتمارا',
    textEn: 'Flexible & secure checkout with Mada, Apple Pay, Tabby & Tamara',
    linkType: 'Landing Page',
    linkUrl: '#payment-options',
    active: true,
  },
];

export const DEFAULT_SOUQ_TOP_BAR_LINKS: SouqTopBarQuickLink[] = [
  {
    id: 'tb-link-track',
    labelAr: 'تتبع الطلب',
    labelEn: 'Track Order',
    url: '#track-order',
    active: true,
  },
  {
    id: 'tb-link-returns',
    labelAr: 'سياسة الاستبدال والاسترجاع',
    labelEn: 'Exchange & Returns',
    url: '#returns-policy',
    active: true,
  },
  {
    id: 'tb-link-privacy',
    labelAr: 'سياسة الخصوصية',
    labelEn: 'Privacy Policy',
    url: '#privacy-policy',
    active: true,
  },
];

export const DEFAULT_SOUQ_TOP_BAR_SETTINGS: SouqTopBarSettings = {
  enabled: true,
  designOption: 'option-1-conversion-utility',
  desktopVersion: true,
  mobileVersion: true,
  displayScope: 'all',
  scheduleEnabled: false,
  startDate: '',
  endDate: '',

  messages: DEFAULT_SOUQ_TOP_BAR_MESSAGES,
  autoRotate: true,
  rotationIntervalSec: 4,
  showBadge: true,

  bgType: 'gradient',
  bgColor: '#0f766e',
  bgGradientEnd: '#115e59',
  textColor: '#ffffff',
  iconColor: '#fde68a',
  fontSizePx: 13,
  fontWeight: '600',
  textAlign: 'center',
  letterSpacing: 'normal',
  addTopSpacing: false,
  stickyOnScroll: true,
  contentWidth: 'boxed',

  animationType: 'rotate-fade',
  animationSpeed: 'medium',
  pauseOnHover: true,

  enableCountdown: true,
  countdownEndDate: '',
  countdownStyle: 'boxes',
  showDays: false,
  showHours: true,
  showMinutes: true,
  showSeconds: true,

  showButton: true,
  buttonTextAr: 'تسوق الآن',
  buttonTextEn: 'Shop Now',
  buttonLink: '#offers',
  buttonStyle: 'filled',
  buttonSize: 'sm',

  showCloseButton: true,
  rememberCloseChoice: true,
  hideDurationDays: 7,

  showUtilityBar: true,
  darkTopBar: true,
  showContactInfo: true,
  contactPhone: '+966 50 123 4567',
  contactEmail: 'care@souq-default.mieraf-ksa.com',
  hideImportantLinks: false,
  importantLinks: DEFAULT_SOUQ_TOP_BAR_LINKS,
  hideSocialLinks: false,
  showCurrencyBadge: true,
  showLanguageSwitcher: true,
  showDarkModeToggle: true,

  mobileFontSizePx: 12,
  mobileAnimationType: 'inherit',
  mobileAnimationSpeed: 'medium',
  useMobileMessage: false,
  mobileMessageAr: 'شحن مجاني للطلبات فوق ٢٠٠ ر.س — تسوق الآن',
  mobileMessageEn: 'Free KSA shipping over 200 SAR — Shop Now',

  customCssClass: '',
};

function asObj(val: unknown): Record<string, any> {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, any>)
    : {};
}

function bool(val: unknown, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

function num(val: unknown, fallback: number, min?: number, max?: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  let out = n;
  if (typeof min === 'number') out = Math.max(min, out);
  if (typeof max === 'number') out = Math.min(max, out);
  return out;
}

function str(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.trim() !== '' ? val.trim() : fallback;
}

export function normalizeSouqTopBarSettings(
  rawSettings?: Record<string, any> | null,
): SouqTopBarSettings {
  const root = asObj(rawSettings);
  const tb = asObj(root.topBar);
  const ann = asObj(root.announcementBar);
  const hdr = asObj(root.header);
  const d = DEFAULT_SOUQ_TOP_BAR_SETTINGS;

  let messages: SouqTopBarMessage[] = d.messages;
  if (Array.isArray(tb.messages) && tb.messages.length > 0) {
    messages = tb.messages.map((m: any, idx: number) => ({
      id: str(m?.id, `tb-msg-${idx + 1}`),
      icon: (['Gift', 'Truck', 'Percent', 'Sparkles', 'ShieldCheck', 'Tag'].includes(m?.icon)
        ? m.icon
        : 'Sparkles') as SouqTopBarIconName,
      badgeAr: typeof m?.badgeAr === 'string' ? m.badgeAr : d.messages[0].badgeAr,
      badgeEn: typeof m?.badgeEn === 'string' ? m.badgeEn : d.messages[0].badgeEn,
      textAr: str(m?.textAr || m?.text, d.messages[idx % d.messages.length].textAr),
      textEn: str(m?.textEn || m?.text, d.messages[idx % d.messages.length].textEn),
      linkType: (m?.linkType || 'Discount Page') as SouqTopBarLinkType,
      linkUrl: typeof m?.linkUrl === 'string' ? m.linkUrl : '#offers',
      active: bool(m?.active, true),
    }));
  } else if (Array.isArray(ann.messages) && ann.messages.length > 0 && Object.keys(tb).length === 0) {
    // Only bridge legacy announcementBar messages when topBar hasn't been configured yet
    messages = ann.messages.map((m: any, idx: number) => ({
      id: str(m?.id, `tb-ann-${idx + 1}`),
      icon: (['Gift', 'Truck', 'Percent', 'Sparkles', 'ShieldCheck', 'Tag'].includes(m?.icon)
        ? m.icon
        : 'Gift') as SouqTopBarIconName,
      badgeAr: d.messages[idx % d.messages.length].badgeAr,
      badgeEn: d.messages[idx % d.messages.length].badgeEn,
      textAr: str(m?.textAr, d.messages[idx % d.messages.length].textAr),
      textEn: str(m?.textEn || m?.text, d.messages[idx % d.messages.length].textEn),
      linkType: 'Discount Page',
      linkUrl: typeof m?.link === 'string' ? m.link : '#offers',
      active: bool(m?.active, true),
    }));
  }

  let importantLinks: SouqTopBarQuickLink[] = d.importantLinks;
  if (Array.isArray(tb.importantLinks) && tb.importantLinks.length > 0) {
    importantLinks = tb.importantLinks.map((l: any, idx: number) => ({
      id: str(l?.id, `tb-link-${idx + 1}`),
      labelAr: str(l?.labelAr, d.importantLinks[idx % d.importantLinks.length].labelAr),
      labelEn: str(l?.labelEn, d.importantLinks[idx % d.importantLinks.length].labelEn),
      url: typeof l?.url === 'string' ? l.url : '#',
      active: bool(l?.active, true),
    }));
  }

  const hideTopBar = bool(hdr.hideTopBar, false);

  return {
    enabled:
      typeof tb.enabled === 'boolean'
        ? tb.enabled
        : hideTopBar
          ? false
          : bool(ann.enabled, d.enabled),
    designOption:
      tb.designOption === 'option-2-minimal-marquee'
        ? 'option-2-minimal-marquee'
        : 'option-1-conversion-utility',
    desktopVersion: bool(tb.desktopVersion ?? ann.desktopVersion, d.desktopVersion),
    mobileVersion: bool(tb.mobileVersion ?? ann.mobileVersion, d.mobileVersion),
    displayScope: tb.displayScope === 'home' ? 'home' : 'all',
    scheduleEnabled: bool(tb.scheduleEnabled, d.scheduleEnabled),
    startDate: typeof tb.startDate === 'string' ? tb.startDate : d.startDate,
    endDate: typeof tb.endDate === 'string' ? tb.endDate : d.endDate,

    messages,
    autoRotate: bool(tb.autoRotate, d.autoRotate),
    rotationIntervalSec: num(tb.rotationIntervalSec, d.rotationIntervalSec, 2, 20),
    showBadge: bool(tb.showBadge, d.showBadge),

    bgType: (['solid', 'gradient', 'glass', 'transparent'].includes(tb.bgType)
      ? tb.bgType
      : d.bgType) as SouqTopBarBgType,
    bgColor: str(tb.bgColor, d.bgColor),
    bgGradientEnd: str(tb.bgGradientEnd, d.bgGradientEnd),
    textColor: str(tb.textColor, d.textColor),
    iconColor: str(tb.iconColor, d.iconColor),
    fontSizePx: num(tb.fontSizePx, d.fontSizePx, 11, 18),
    fontWeight: (['500', '600', '700'].includes(tb.fontWeight)
      ? tb.fontWeight
      : d.fontWeight) as '500' | '600' | '700',
    textAlign: (['center', 'start', 'end'].includes(tb.textAlign)
      ? tb.textAlign
      : d.textAlign) as 'center' | 'start' | 'end',
    letterSpacing: tb.letterSpacing === 'wide' ? 'wide' : 'normal',
    addTopSpacing: bool(tb.addTopSpacing, d.addTopSpacing),
    stickyOnScroll: bool(tb.stickyOnScroll, d.stickyOnScroll),
    contentWidth: tb.contentWidth === 'full' ? 'full' : 'boxed',

    animationType: (
      ['rotate-fade', 'slide-right', 'slide-left', 'marquee', 'typing'].includes(tb.animationType)
        ? tb.animationType
        : d.animationType
    ) as SouqTopBarAnimationType,
    animationSpeed: (['slow', 'medium', 'fast'].includes(tb.animationSpeed)
      ? tb.animationSpeed
      : d.animationSpeed) as 'slow' | 'medium' | 'fast',
    pauseOnHover: bool(tb.pauseOnHover, d.pauseOnHover),

    enableCountdown: bool(tb.enableCountdown, d.enableCountdown),
    countdownEndDate:
      typeof tb.countdownEndDate === 'string' ? tb.countdownEndDate : d.countdownEndDate,
    countdownStyle: tb.countdownStyle === 'minimal' ? 'minimal' : 'boxes',
    showDays: bool(tb.showDays, d.showDays),
    showHours: bool(tb.showHours, d.showHours),
    showMinutes: bool(tb.showMinutes, d.showMinutes),
    showSeconds: bool(tb.showSeconds, d.showSeconds),

    showButton: bool(tb.showButton, d.showButton),
    buttonTextAr: str(tb.buttonTextAr, d.buttonTextAr),
    buttonTextEn: str(tb.buttonTextEn, d.buttonTextEn),
    buttonLink: typeof tb.buttonLink === 'string' ? tb.buttonLink : d.buttonLink,
    buttonStyle: tb.buttonStyle === 'outline' ? 'outline' : 'filled',
    buttonSize: tb.buttonSize === 'md' ? 'md' : 'sm',

    showCloseButton: bool(tb.showCloseButton, d.showCloseButton),
    rememberCloseChoice: bool(tb.rememberCloseChoice, d.rememberCloseChoice),
    hideDurationDays: num(tb.hideDurationDays, d.hideDurationDays, 1, 90),

    showUtilityBar: bool(tb.showUtilityBar, d.showUtilityBar),
    darkTopBar: bool(tb.darkTopBar ?? hdr.darkTopBar, d.darkTopBar),
    showContactInfo: bool(tb.showContactInfo, d.showContactInfo),
    contactPhone: typeof tb.contactPhone === 'string' ? tb.contactPhone : d.contactPhone,
    contactEmail: typeof tb.contactEmail === 'string' ? tb.contactEmail : d.contactEmail,
    hideImportantLinks: bool(tb.hideImportantLinks ?? hdr.hideImportantLinks, d.hideImportantLinks),
    importantLinks,
    hideSocialLinks: bool(tb.hideSocialLinks ?? hdr.hideSocial, d.hideSocialLinks),
    showCurrencyBadge: bool(tb.showCurrencyBadge, d.showCurrencyBadge),
    showLanguageSwitcher: bool(tb.showLanguageSwitcher, d.showLanguageSwitcher),
    showDarkModeToggle: bool(tb.showDarkModeToggle, d.showDarkModeToggle),

    mobileFontSizePx: num(tb.mobileFontSizePx, d.mobileFontSizePx, 10, 16),
    mobileAnimationType: (
      ['inherit', 'rotate-fade', 'slide-right', 'slide-left', 'marquee', 'typing'].includes(
        tb.mobileAnimationType,
      )
        ? tb.mobileAnimationType
        : 'inherit'
    ) as 'inherit' | SouqTopBarAnimationType,
    mobileAnimationSpeed: (['slow', 'medium', 'fast'].includes(tb.mobileAnimationSpeed)
      ? tb.mobileAnimationSpeed
      : d.mobileAnimationSpeed) as 'slow' | 'medium' | 'fast',
    useMobileMessage: bool(tb.useMobileMessage, d.useMobileMessage),
    mobileMessageAr: str(tb.mobileMessageAr, d.mobileMessageAr),
    mobileMessageEn: str(tb.mobileMessageEn, d.mobileMessageEn),

    customCssClass: typeof tb.customCssClass === 'string' ? tb.customCssClass.trim() : '',
  };
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

export function formatTopBarNumerals(
  input: string | number,
  useArabicNumerals: boolean,
): string {
  const raw = String(input);
  if (!useArabicNumerals) return raw;
  return raw.replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export function isWithinTopBarSchedule(
  settings: Pick<SouqTopBarSettings, 'scheduleEnabled' | 'startDate' | 'endDate'>,
  now: Date = new Date(),
): boolean {
  if (!settings.scheduleEnabled) return true;
  const ts = now.getTime();
  if (settings.startDate) {
    const startTs = Date.parse(settings.startDate);
    if (Number.isFinite(startTs) && ts < startTs) return false;
  }
  if (settings.endDate) {
    const endTs = Date.parse(settings.endDate);
    if (Number.isFinite(endTs) && ts > endTs) return false;
  }
  return true;
}

function dismissStorageKey(storeId: string): string {
  return `souq_topbar_dismissed_${(storeId || 'default').toLowerCase()}`;
}

export function isTopBarDismissedForStore(storeId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(dismissStorageKey(storeId));
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { expiresAt?: number };
    if (typeof parsed?.expiresAt === 'number' && Date.now() < parsed.expiresAt) {
      return true;
    }
    window.localStorage.removeItem(dismissStorageKey(storeId));
    return false;
  } catch {
    return false;
  }
}

export function dismissTopBarForStore(
  storeId: string,
  remember: boolean,
  days: number,
): void {
  if (!remember || typeof window === 'undefined') return;
  try {
    const safeDays = Math.max(1, Math.min(90, Number(days) || 7));
    const expiresAt = Date.now() + safeDays * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(
      dismissStorageKey(storeId),
      JSON.stringify({ expiresAt }),
    );
  } catch {
    /* ignore storage quota errors */
  }
}

export function restoreDismissedTopBarForStore(storeId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(dismissStorageKey(storeId));
  } catch {
    /* ignore */
  }
}
