import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  Layout,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Type,
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { usePrefs } from '../../i18n/PrefsContext';
import { readAllThemeSettings } from '../settings/themeSettingsStore';
import { readStoreIdentity } from '../settings/storeIdentity';
import {
  STORE_ARABIC_FONTS,
  STORE_ENGLISH_FONTS,
  ensureStoreGoogleFontLoaded,
} from '../../data/storeGoogleFontsCatalog';
import { apiFetch, isApiEnabled } from '../../api/client';
import { SouqTopBar } from '../souqCommon/components/SouqTopBar';
import {
  normalizeSouqTopBarSettings,
  restoreDismissedTopBarForStore,
  type SouqTopBarAnimationType,
  type SouqTopBarDesignOption,
  type SouqTopBarSettings,
} from '../souqCommon/topBarConfig';

interface GlobalFoundationTokens {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  bgLight: string;
  bgSecondaryLight: string;
  surfaceLight: string;
  textLight: string;
  mutedLight: string;
  bgDark: string;
  bgSecondaryDark: string;
  surfaceDark: string;
  textDark: string;
  mutedDark: string;
  enableModeSwitch: boolean;
  forceDark: boolean;
  arabicNumerals: boolean;
  fontFamilyAr: string;
  fontFamilyEn: string;
  headingWeight: string;
  bodyWeight: string;
  baseFontSize: number;
  lineHeight: number;
}

function hasSavedLocalThemeSettings(storeId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.localStorage.getItem(`unityteck-theme-settings-v1-${storeId}`));
  } catch {
    return false;
  }
}

function resolveTokensFromSettings(
  rawSettings: Record<string, any>,
  apiTokens?: Record<string, any> | null,
): GlobalFoundationTokens {
  const branding = (rawSettings?.branding || {}) as Record<string, any>;
  const general = (rawSettings?.general || {}) as Record<string, any>;
  const colors = (rawSettings?.colors || {}) as Record<string, any>;
  const light = (colors?.light || {}) as Record<string, any>;
  const dark = (colors?.dark || {}) as Record<string, any>;
  const tokColors = (apiTokens?.colors || {}) as Record<string, any>;
  const tokDark = (tokColors?.dark || {}) as Record<string, any>;
  const tokTypo = (apiTokens?.typography || {}) as Record<string, any>;

  const primaryColor = String(tokColors.primary || branding.primaryColor || '#0f766e');
  const secondaryColor = String(tokColors.secondary || branding.secondaryColor || '#115e59');
  const accentColor = String(
    tokColors.accent ||
      branding.accentColor ||
      colors.promoLabelBgColor ||
      light.promoLabelBg ||
      '#d97706',
  );

  const fontFamilyAr = String(
    tokTypo.fontFamilyAr ||
      branding.fontFamilyAr ||
      general.fontFamily ||
      branding.fontFamily ||
      rawSettings?.customCode?.customFontFamily ||
      'Tajawal',
  );
  const fontFamilyEn = String(
    tokTypo.fontFamilyEn ||
      branding.fontFamilyEn ||
      general.fontFamilyEn ||
      'Inter',
  );

  return {
    primaryColor,
    secondaryColor,
    accentColor,
    bgLight: String(tokColors.background || colors.primaryBgColor || light.background || '#ffffff'),
    bgSecondaryLight: String(
      tokColors.backgroundSecondary ||
        colors.secondaryBgColor ||
        light.backgroundSecondary ||
        '#f8fafc',
    ),
    surfaceLight: String(
      tokColors.surface || colors.productCardBgColor || light.productCardBg || '#ffffff',
    ),
    textLight: String(tokColors.text || colors.mainTextColor || light.text || '#0f172a'),
    mutedLight: String(
      tokColors.textSecondary || colors.secondaryTextColor || light.textSecondary || '#475569',
    ),
    bgDark: String(tokDark.background || dark.background || '#0f172a'),
    bgSecondaryDark: String(tokDark.backgroundSecondary || dark.backgroundSecondary || '#1e293b'),
    surfaceDark: String(tokDark.surface || dark.productCardBg || '#1e293b'),
    textDark: String(tokDark.text || dark.text || '#f8fafc'),
    mutedDark: String(tokDark.textSecondary || dark.textSecondary || '#94a3b8'),
    enableModeSwitch: Boolean(
      tokColors.enableModeSwitch ?? colors.enableDarkModeSwitch ?? colors.enableModeSwitch ?? true,
    ),
    forceDark: Boolean(tokColors.forceDark ?? colors.forceDarkMode ?? colors.forceDark ?? false),
    arabicNumerals: Boolean(general.arabicNumerals ?? false),
    fontFamilyAr,
    fontFamilyEn,
    headingWeight: String(tokTypo.headingWeight || branding.headingWeight || '800'),
    bodyWeight: String(
      tokTypo.bodyWeight ||
        branding.bodyWeight ||
        rawSettings?.customCode?.customFontWeight ||
        '400',
    ),
    baseFontSize: Number(tokTypo.baseFontSize || branding.baseFontSize || 16) || 16,
    lineHeight: Number(tokTypo.lineHeight || branding.lineHeight || 1.6) || 1.6,
  };
}

function hasArabicChars(val?: string | null): boolean {
  return Boolean(val && /[\u0600-\u06FF]/.test(val));
}

const TOP_BAR_COLOR_THEMES = [
  {
    id: 'emerald',
    labelAr: 'زمردي سوق (افتراضي)',
    labelEn: 'Souq Emerald (Default)',
    bgType: 'gradient' as const,
    bgColor: '#0f766e',
    bgGradientEnd: '#115e59',
    textColor: '#ffffff',
    iconColor: '#fde68a',
  },
  {
    id: 'obsidian',
    labelAr: 'أسود ملكي داكن',
    labelEn: 'Obsidian Noir',
    bgType: 'solid' as const,
    bgColor: '#0b0f19',
    bgGradientEnd: '#1e293b',
    textColor: '#ffffff',
    iconColor: '#fbbf24',
  },
  {
    id: 'crimson',
    labelAr: 'وردي العروض الحية',
    labelEn: 'Promo Coral Pink',
    bgType: 'gradient' as const,
    bgColor: '#e11d48',
    bgGradientEnd: '#be123c',
    textColor: '#ffffff',
    iconColor: '#fef08a',
  },
  {
    id: 'petrol',
    labelAr: 'بترولي فاخر',
    labelEn: 'Deep Petrol Teal',
    bgType: 'solid' as const,
    bgColor: '#004956',
    bgGradientEnd: '#0f766e',
    textColor: '#ffffff',
    iconColor: '#fde68a',
  },
  {
    id: 'glass',
    labelAr: 'تأثير زجاجي شفاف',
    labelEn: 'Frosted Glass',
    bgType: 'glass' as const,
    bgColor: '#0f766e',
    bgGradientEnd: '#115e59',
    textColor: '#ffffff',
    iconColor: '#fde68a',
  },
] as const;

export const SouqGlobalFoundationView: React.FC<{
  initialPage?: string;
  isAdmin?: boolean;
}> = () => {
  const { activeStore } = useTenant();
  const { locale, setLocale } = usePrefs();
  const isAr = locale === 'ar';

  const storeId = activeStore?.id || 'store-souq-default';
  const [tick, setTick] = useState(0);
  const [apiPayload, setApiPayload] = useState<{
    settings?: Record<string, any>;
    tokens?: Record<string, any>;
  } | null>(null);
  const [visitorDark, setVisitorDark] = useState<boolean | null>(null);
  const [previewPatch, setPreviewPatch] = useState<Partial<SouqTopBarSettings>>({});
  const [arabicNumeralsOverride, setArabicNumeralsOverride] = useState<boolean | null>(null);
  const [barDismissedInSession, setBarDismissedInSession] = useState(false);
  const [forceShowBar, setForceShowBar] = useState(false);

  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener('storage', bump);
    window.addEventListener('unityteck-theme-settings', bump);
    window.addEventListener('unityteck-theme-identity', bump);
    window.addEventListener('unityteck-data', bump);
    const onMsg = (e: MessageEvent) => {
      if (
        e.data?.type === 'UNITYTECK_PREVIEW_SYNC' ||
        e.data?.type === 'UNITYTECK_THEME_SYNC'
      ) {
        bump();
      }
    };
    window.addEventListener('message', onMsg);
    return () => {
      window.removeEventListener('storage', bump);
      window.removeEventListener('unityteck-theme-settings', bump);
      window.removeEventListener('unityteck-theme-identity', bump);
      window.removeEventListener('unityteck-data', bump);
      window.removeEventListener('message', onMsg);
    };
  }, []);

  useEffect(() => {
    if (!isApiEnabled() || !storeId) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await apiFetch<{
          theme?: {
            settings?: Record<string, any>;
            tokens?: Record<string, any>;
          };
        }>(`/storefront/theme?store_id=${encodeURIComponent(storeId)}`, {
          skipAuth: true,
        });
        if (cancelled || !res?.theme) return;
        setApiPayload({
          settings: res.theme.settings || {},
          tokens: res.theme.tokens || {},
        });
      } catch {
        /* fallback to local store settings */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [storeId, tick]);

  const localSettings = useMemo(
    () => readAllThemeSettings(storeId, activeStore || { name: '' }) as Record<string, any>,
    [storeId, activeStore, tick],
  );

  const identity = useMemo(() => {
    try {
      return readStoreIdentity(storeId, activeStore);
    } catch {
      return null;
    }
  }, [storeId, activeStore, tick]);

  // Prefer live API settings for fresh visitors; overlay localSettings only if explicitly saved locally
  const effectiveRawSettings = useMemo(() => {
    const remote = apiPayload?.settings || {};
    const hasLocal = hasSavedLocalThemeSettings(storeId);
    if (!hasLocal && Object.keys(remote).length > 0) {
      return remote;
    }
    return {
      ...remote,
      ...localSettings,
      branding: { ...(remote.branding || {}), ...(localSettings.branding || {}) },
      colors: { ...(remote.colors || {}), ...(localSettings.colors || {}) },
      general: { ...(remote.general || {}), ...(localSettings.general || {}) },
      header: { ...(remote.header || {}), ...(localSettings.header || {}) },
      topBar: localSettings.topBar || remote.topBar,
      customCode: { ...(remote.customCode || {}), ...(localSettings.customCode || {}) },
    };
  }, [apiPayload, localSettings, storeId]);

  const tokens = useMemo(
    () => resolveTokensFromSettings(effectiveRawSettings, apiPayload?.tokens || null),
    [effectiveRawSettings, apiPayload],
  );

  const baseTopBarSettings = useMemo(
    () => normalizeSouqTopBarSettings(effectiveRawSettings),
    [effectiveRawSettings],
  );

  const activeTopBarSettings = useMemo<SouqTopBarSettings>(
    () => ({
      ...baseTopBarSettings,
      ...previewPatch,
    }),
    [baseTopBarSettings, previewPatch],
  );

  useEffect(() => {
    if (tokens.fontFamilyAr) ensureStoreGoogleFontLoaded(tokens.fontFamilyAr);
    if (tokens.fontFamilyEn) ensureStoreGoogleFontLoaded(tokens.fontFamilyEn);
  }, [tokens.fontFamilyAr, tokens.fontFamilyEn]);

  const isDark = tokens.forceDark ? true : visitorDark ?? false;
  const activeFontName = isAr ? tokens.fontFamilyAr : tokens.fontFamilyEn;
  const useArabicDigits = arabicNumeralsOverride ?? tokens.arabicNumerals;

  const fontDisplayLabel = useMemo(() => {
    if (!isAr) return activeFontName;
    const arMatch = STORE_ARABIC_FONTS.find((f) => f.name === activeFontName);
    if (arMatch) return arMatch.labelAr;
    const enMatch = STORE_ENGLISH_FONTS.find((f) => f.name === activeFontName);
    if (enMatch) return enMatch.labelAr;
    return 'الخط المختار';
  }, [isAr, activeFontName]);

  const storeTitle = useMemo(() => {
    if (isAr) {
      const candidateAr = activeStore?.nameAr || activeStore?.name || '';
      return hasArabicChars(candidateAr) ? candidateAr : 'متجر سوق الافتراضي';
    }
    const candidateEn = activeStore?.nameEn || activeStore?.name || '';
    return candidateEn && !hasArabicChars(candidateEn) ? candidateEn : 'Souq Default Showcase';
  }, [isAr, activeStore?.name, activeStore?.nameAr, activeStore?.nameEn]);

  const bg = isDark ? tokens.bgDark : tokens.bgLight;
  const bgAlt = isDark ? tokens.bgSecondaryDark : tokens.bgSecondaryLight;
  const surface = isDark ? tokens.surfaceDark : tokens.surfaceLight;
  const textMain = isDark ? tokens.textDark : tokens.textLight;
  const textMuted = isDark ? tokens.mutedDark : tokens.mutedLight;
  const borderCol = isDark ? '#334155' : '#e2e8f0';

  const storePhone =
    (identity as any)?.mobileNumber ||
    (identity as any)?.whatsappNumber ||
    (activeStore as any)?.phone ||
    activeTopBarSettings.contactPhone;

  const storeEmail =
    ((identity as any)?.email && !String((identity as any).email).includes('salla'))
      ? String((identity as any).email)
      : activeTopBarSettings.contactEmail;

  const swatches = isAr
    ? [
        { label: 'اللون الأساسي', color: tokens.primaryColor },
        { label: 'اللون الثانوي', color: tokens.secondaryColor },
        { label: 'لون التمييز', color: tokens.accentColor },
        { label: 'خلفية الصفحة', color: bg },
        { label: 'سطح البطاقات', color: surface },
        { label: 'لون النصوص', color: textMain },
      ]
    : [
        { label: 'Primary Brand', color: tokens.primaryColor },
        { label: 'Secondary Brand', color: tokens.secondaryColor },
        { label: 'Accent Highlight', color: tokens.accentColor },
        { label: 'Page Background', color: bg },
        { label: 'Card Surface', color: surface },
        { label: 'Main Typography', color: textMain },
      ];

  const patchPreview = (patch: Partial<SouqTopBarSettings>) => {
    setPreviewPatch((prev) => ({ ...prev, ...patch }));
  };

  const resetInteractivePreview = () => {
    setPreviewPatch({});
    setArabicNumeralsOverride(null);
    restoreDismissedTopBarForStore(storeId);
    setBarDismissedInSession(false);
    setForceShowBar(true);
    window.setTimeout(() => setForceShowBar(false), 120);
  };

  const hasCustomPreview =
    Object.keys(previewPatch).length > 0 || arabicNumeralsOverride !== null;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      lang={isAr ? 'ar' : 'en'}
      data-store-id={storeId}
      data-theme="souq-global-foundation"
      data-showcase-phase="phase-1-top-bar"
      className="min-h-screen flex flex-col w-full max-w-full overflow-x-clip transition-colors duration-200"
      style={
        {
          backgroundColor: bg,
          color: textMain,
          fontFamily: `'${activeFontName}', system-ui, sans-serif`,
          fontSize: `${tokens.baseFontSize}px`,
          lineHeight: tokens.lineHeight,
          fontWeight: Number(tokens.bodyWeight) || 400,
          '--gf-primary': tokens.primaryColor,
          '--gf-secondary': tokens.secondaryColor,
          '--gf-accent': tokens.accentColor,
        } as React.CSSProperties
      }
    >
      {/* =====================================================================
          PHASE 1 — STOREFRONT TOP BAR ONLY
          (No Navigation Bar, Slider, Products, or Footer built until approved)
          ===================================================================== */}
      <SouqTopBar
        storeId={storeId}
        settings={activeTopBarSettings}
        locale={isAr ? 'ar' : 'en'}
        onToggleLocale={() => setLocale(isAr ? 'en' : 'ar')}
        isDark={isDark}
        enableModeSwitch={tokens.enableModeSwitch && !tokens.forceDark}
        onToggleDark={() => setVisitorDark((prev) => !(prev ?? false))}
        useArabicNumerals={useArabicDigits}
        storePhone={storePhone}
        storeEmail={storeEmail}
        socialUrls={{
          instagram: (identity as any)?.instagram || '#instagram',
          x: (identity as any)?.twitter || '#x',
          snapchat: (identity as any)?.snapchat || '#snapchat',
          tiktok: (identity as any)?.tiktok || '#tiktok',
        }}
        forceVisible={forceShowBar}
        onDismissChange={(closed) => setBarDismissedInSession(closed)}
      />

      {/* =====================================================================
          SHOWCASE REVIEW STAGE FOR PHASE 1 (TOP BAR ONLY)
          ===================================================================== */}
      <main className="flex-1 w-full">
        {/* Restore Banner if Visitor Tested the Top Bar Close (×) Button */}
        {barDismissedInSession && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4">
            <div
              className="rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              style={{ backgroundColor: surface, borderColor: tokens.primaryColor }}
            >
              <span className="font-bold">
                {isAr
                  ? 'تم إخفاء الشريط العلوي بنجاح وحفظ اختيارك. يمكنك إعادة إظهاره فوراً للمتابعة في المعاينة.'
                  : 'Top Bar was dismissed and remembered. Click below to restore it for preview testing.'}
              </span>
              <button
                type="button"
                onClick={() => {
                  restoreDismissedTopBarForStore(storeId);
                  setBarDismissedInSession(false);
                  setForceShowBar(true);
                  window.setTimeout(() => setForceShowBar(false), 120);
                }}
                className="px-3.5 py-1.5 rounded-xl text-white font-bold cursor-pointer"
                style={{ backgroundColor: tokens.primaryColor }}
              >
                {isAr ? 'إعادة إظهار الشريط العلوي' : 'Restore Top Bar'}
              </button>
            </div>
          </div>
        )}

        {/* Phase 1 Status & Option Comparison Hero Stage */}
        <section
          className="border-b py-10 sm:py-14 px-4 sm:px-6"
          style={{ backgroundColor: bgAlt, borderColor: borderCol }}
        >
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="text-center space-y-3">
              <div
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border"
                style={{
                  borderColor: tokens.primaryColor,
                  color: tokens.primaryColor,
                  backgroundColor: surface,
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {isAr
                    ? 'المرحلة ١ جاهزة للمراجعة — الشريط العلوي فقط'
                    : 'Phase 1 Ready for Review — Top Bar Only'}
                </span>
              </div>

              <h1
                className="text-2xl sm:text-4xl tracking-tight"
                style={{ fontWeight: Number(tokens.headingWeight) || 800 }}
              >
                {storeTitle}
              </h1>

              <p className="text-sm sm:text-base max-w-2xl mx-auto" style={{ color: textMuted }}>
                {isAr
                  ? 'تم تنفيذ الشريط العلوي أعلى الصفحة بتصميم متجاوب كامل لسطح المكتب والجوال وباللغتين العربية والإنجليزية. لم يتم البدء في شريط التنقل (المرحلة ٢) بانتظار اعتمادكم.'
                  : 'Phase 1 Top Bar is live at the top of this viewport across Desktop, Tablet, and Mobile in both Arabic RTL and English LTR. Phase 2 (Navigation Bar) remains untouched awaiting your approval.'}
              </p>
            </div>

            {/* Side-by-Side Comparison of the 2 Best Documented Top Bar Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(
                [
                  {
                    id: 'option-1-conversion-utility' as SouqTopBarDesignOption,
                    tagAr: 'الخيار الأقوى والمطبق افتراضياً',
                    tagEn: 'Selected Strongest Default',
                    titleAr: 'الخيار ١: شريط العروض والعد التنازلي والخدمات الموحد',
                    titleEn: 'Option 1: Interactive Promo, Countdown & Utility Top Bar',
                    diffAr:
                      'يجمع رسائل العروض المتبدلة، مؤقت العد التنازلي الحي، زر الشراء السريع، مع شريط خدمات المتجر (الهاتف، الروابط السريعة، العملة، المظهر، واللغة) بتكيف ذكي على الجوال دون أي تجاوز أفقي.',
                    diffEn:
                      'Unites rotating promo messages, live ticking countdown boxes, and quick CTA pill with a store utility row (support phone/email, quick links, social icons, currency, mode, and language switch).',
                  },
                  {
                    id: 'option-2-minimal-marquee' as SouqTopBarDesignOption,
                    tagAr: 'الخيار الثاني للمقارنة الحية',
                    tagEn: 'Option 2 — Live Comparison',
                    titleAr: 'الخيار ٢: الشريط الإعلاني الداكن المتحرك المستمر',
                    titleEn: 'Option 2: Minimal Dark Continuous Marquee Bar',
                    diffAr:
                      'شريط علوي داكن نحيف في صف واحد يعرض الرسائل بحركة انسيابية مستمرة تتوقف عند مرور المؤشر، مع أزرار اللغة والمظهر والإغلاق في الطرف بدون أزرار إضافية.',
                    diffEn:
                      'Single-track sleek dark ticker continuously scrolling announcements with pause-on-hover and compact end-pinned language, mode, and dismiss buttons.',
                  },
                ] as const
              ).map((card) => {
                const active = activeTopBarSettings.designOption === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() =>
                      patchPreview(
                        card.id === 'option-2-minimal-marquee'
                          ? {
                              designOption: card.id,
                              bgType: 'solid',
                              bgColor: '#0b0f19',
                              textColor: '#ffffff',
                            }
                          : {
                              designOption: card.id,
                              bgType: baseTopBarSettings.bgType,
                              bgColor: baseTopBarSettings.bgColor,
                              bgGradientEnd: baseTopBarSettings.bgGradientEnd,
                            },
                      )
                    }
                    className="text-start rounded-2xl border-2 p-5 space-y-2.5 transition-all cursor-pointer"
                    style={{
                      backgroundColor: surface,
                      borderColor: active ? tokens.primaryColor : borderCol,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white"
                        style={{
                          backgroundColor: active ? tokens.primaryColor : '#64748b',
                        }}
                      >
                        {isAr ? card.tagAr : card.tagEn}
                      </span>
                      <span
                        className="w-6 h-6 rounded-full border flex items-center justify-center"
                        style={{
                          borderColor: active ? tokens.primaryColor : borderCol,
                          backgroundColor: active ? tokens.primaryColor : 'transparent',
                          color: '#ffffff',
                        }}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </div>
                    <h2
                      className="text-base sm:text-lg"
                      style={{ fontWeight: Number(tokens.headingWeight) || 800 }}
                    >
                      {isAr ? card.titleAr : card.titleEn}
                    </h2>
                    <p className="text-xs leading-relaxed" style={{ color: textMuted }}>
                      {isAr ? card.diffAr : card.diffEn}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Interactive Showcase Control Strip for Testing All Top Bar Controls */}
            <div
              className="rounded-2xl border p-5 space-y-5"
              style={{ backgroundColor: surface, borderColor: borderCol }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: borderCol }}>
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4" style={{ color: tokens.primaryColor }} />
                  <h3
                    className="text-sm sm:text-base"
                    style={{ fontWeight: Number(tokens.headingWeight) || 800 }}
                  >
                    {isAr
                      ? 'اختبار حي لكافة عناصر الشريط العلوي (للمراجعة)'
                      : 'Interactive Top Bar Control Tester (Review Mode)'}
                  </h3>
                </div>

                {hasCustomPreview && (
                  <button
                    type="button"
                    onClick={resetInteractivePreview}
                    className="px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-85"
                    style={{ borderColor: borderCol, color: textMain }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'استعادة الإعداد المنشور' : 'Reset Preview'}</span>
                  </button>
                )}
              </div>

              {/* Palette & Animation Selectors */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-bold block" style={{ color: textMuted }}>
                    {isAr ? 'مظهر وخلفية الشريط الترويجي:' : 'Promotional Bar Color Style:'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {TOP_BAR_COLOR_THEMES.map((th) => {
                      const selected =
                        activeTopBarSettings.bgType === th.bgType &&
                        activeTopBarSettings.bgColor.toLowerCase() === th.bgColor.toLowerCase();
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() =>
                            patchPreview({
                              bgType: th.bgType,
                              bgColor: th.bgColor,
                              bgGradientEnd: th.bgGradientEnd,
                              textColor: th.textColor,
                              iconColor: th.iconColor,
                            })
                          }
                          className="px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-all"
                          style={{
                            borderColor: selected ? tokens.primaryColor : borderCol,
                            backgroundColor: bgAlt,
                          }}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
                            style={{ backgroundColor: th.bgColor }}
                          />
                          <span>{isAr ? th.labelAr : th.labelEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold block" style={{ color: textMuted }}>
                    {isAr ? 'حركة الرسائل الإعلانية:' : 'Message Animation Style:'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'rotate-fade', ar: 'تلاشي متبدل', en: 'Fade Rotate' },
                        { id: 'slide-right', ar: 'انزلاق جانبي', en: 'Slide Motion' },
                        { id: 'marquee', ar: 'شريط متحرك', en: 'Marquee Ticker' },
                        { id: 'typing', ar: 'كتابة حية', en: 'Typing Effect' },
                      ] as Array<{ id: SouqTopBarAnimationType; ar: string; en: string }>
                    ).map((anim) => {
                      const selected = activeTopBarSettings.animationType === anim.id;
                      return (
                        <button
                          key={anim.id}
                          type="button"
                          onClick={() => patchPreview({ animationType: anim.id })}
                          className="px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all"
                          style={{
                            borderColor: selected ? tokens.primaryColor : borderCol,
                            backgroundColor: selected ? tokens.primaryColor : bgAlt,
                            color: selected ? '#ffffff' : textMain,
                          }}
                        >
                          {isAr ? anim.ar : anim.en}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Feature Toggles Row */}
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  {
                    key: 'countdown',
                    active: activeTopBarSettings.enableCountdown,
                    ar: 'العد التنازلي',
                    en: 'Countdown Timer',
                    onClick: () =>
                      patchPreview({ enableCountdown: !activeTopBarSettings.enableCountdown }),
                  },
                  {
                    key: 'button',
                    active: activeTopBarSettings.showButton,
                    ar: 'زر التسوق السريع',
                    en: 'CTA Button',
                    onClick: () => patchPreview({ showButton: !activeTopBarSettings.showButton }),
                  },
                  {
                    key: 'utility',
                    active: activeTopBarSettings.showUtilityBar,
                    ar: 'شريط الخدمات العلوي',
                    en: 'Utility Strip',
                    onClick: () =>
                      patchPreview({ showUtilityBar: !activeTopBarSettings.showUtilityBar }),
                  },
                  {
                    key: 'darkUtility',
                    active: activeTopBarSettings.darkTopBar,
                    ar: 'شريط خدمات داكن',
                    en: 'Dark Utility Bar',
                    onClick: () => patchPreview({ darkTopBar: !activeTopBarSettings.darkTopBar }),
                  },
                  {
                    key: 'links',
                    active: !activeTopBarSettings.hideImportantLinks,
                    ar: 'الروابط المهمة',
                    en: 'Quick Links',
                    onClick: () =>
                      patchPreview({
                        hideImportantLinks: !activeTopBarSettings.hideImportantLinks,
                      }),
                  },
                  {
                    key: 'social',
                    active: !activeTopBarSettings.hideSocialLinks,
                    ar: 'أيقونات التواصل',
                    en: 'Social Icons',
                    onClick: () =>
                      patchPreview({ hideSocialLinks: !activeTopBarSettings.hideSocialLinks }),
                  },
                  {
                    key: 'sticky',
                    active: activeTopBarSettings.stickyOnScroll,
                    ar: 'تثبيت عند التمرير',
                    en: 'Sticky on Scroll',
                    onClick: () =>
                      patchPreview({ stickyOnScroll: !activeTopBarSettings.stickyOnScroll }),
                  },
                  {
                    key: 'numerals',
                    active: useArabicDigits,
                    ar: 'الأرقام العربية (٠-٩)',
                    en: 'Arabic Numerals',
                    onClick: () => setArabicNumeralsOverride(!useArabicDigits),
                  },
                ].map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onClick}
                    className="px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
                    style={{
                      borderColor: chip.active ? tokens.primaryColor : borderCol,
                      backgroundColor: chip.active ? tokens.primaryColor : bgAlt,
                      color: chip.active ? '#ffffff' : textMain,
                    }}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isAr ? chip.ar : chip.en}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Active Global Color & Typography Foundation (Also allows scroll testing for Sticky Top Bar) */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div
            className="rounded-2xl border p-5 sm:p-6 space-y-5"
            style={{ backgroundColor: surface, borderColor: borderCol }}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: tokens.primaryColor }}
              >
                <Palette className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h3
                  className="text-base sm:text-lg"
                  style={{ fontWeight: Number(tokens.headingWeight) || 800 }}
                >
                  {isAr ? 'لوحة الألوان الشاملة المعتمدة' : 'Installed Global Color Tokens'}
                </h3>
                <p className="text-xs" style={{ color: textMuted }}>
                  {isAr
                    ? 'مرر لأسفل لاختبار ثبات الشريط العلوي أثناء التصفح'
                    : 'Scroll down to test Top Bar sticky behavior across viewports'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {swatches.map((sw) => (
                <div
                  key={sw.label}
                  className="rounded-xl border p-3 space-y-2 min-w-0"
                  style={{ borderColor: borderCol, backgroundColor: bgAlt }}
                >
                  <div
                    className="w-full h-10 rounded-lg border"
                    style={{ backgroundColor: sw.color, borderColor: borderCol }}
                  />
                  <p className="text-xs font-bold truncate">{sw.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div
            className="rounded-2xl border p-5 sm:p-6 space-y-5"
            style={{ backgroundColor: surface, borderColor: borderCol }}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: tokens.secondaryColor }}
              >
                <Type className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h3
                  className="text-base sm:text-lg"
                  style={{ fontWeight: Number(tokens.headingWeight) || 800 }}
                >
                  {isAr ? 'الخطوط الشاملة المعتمدة' : 'Installed Global Typography'}
                </h3>
                <p className="text-xs" style={{ color: textMuted }}>
                  {isAr
                    ? `عائلة الخط النشطة: ${fontDisplayLabel}`
                    : `Active font family: ${fontDisplayLabel}`}
                </p>
              </div>
            </div>

            <div
              className="rounded-xl border p-4 space-y-3"
              style={{ borderColor: borderCol, backgroundColor: bgAlt }}
            >
              <p
                className="text-xl sm:text-2xl"
                style={{ fontWeight: Number(tokens.headingWeight) || 800 }}
              >
                {isAr
                  ? 'نموذج عنوان رئيسي بالخط الشامل للمتجر'
                  : 'Primary Heading Specimen in Global Store Font'}
              </p>
              <p className="text-sm leading-relaxed" style={{ color: textMuted }}>
                {isAr
                  ? 'يرث الشريط العلوي وكافة أقسام المتجر القادمة هذا النظام اللوني والطباعي تلقائياً مع دعم كامل للعربية والإنجليزية.'
                  : 'The Top Bar and every upcoming approved section inherit these global color and typography tokens automatically in both RTL and LTR.'}
              </p>

              <div className="pt-1 flex items-center gap-2 text-xs font-bold" style={{ color: tokens.primaryColor }}>
                <Layout className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'الخطوة التالية بعد موافقتكم: المرحلة ٢ — شريط التنقل الرئيسي'
                    : 'Next step after your approval: Phase 2 — Main Navigation Bar'}
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
