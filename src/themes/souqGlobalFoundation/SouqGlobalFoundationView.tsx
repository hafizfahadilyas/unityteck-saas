import React, { useEffect, useMemo, useState } from 'react';
import { Globe, Moon, Palette, Sparkles, Store, Sun, Type } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { usePrefs } from '../../i18n/PrefsContext';
import { readAllThemeSettings } from '../settings/themeSettingsStore';
import {
  STORE_ARABIC_FONTS,
  STORE_ENGLISH_FONTS,
  ensureStoreGoogleFontLoaded,
} from '../../data/storeGoogleFontsCatalog';
import { apiFetch, isApiEnabled } from '../../api/client';

interface GlobalFoundationTokens {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  bgLight: string;
  bgSecondaryLight: string;
  surfaceLight: string;
  textLight: string;
  mutedLight: string;
  headerBgLight: string;
  headerTextLight: string;
  footerBgLight: string;
  footerTextLight: string;
  bgDark: string;
  bgSecondaryDark: string;
  surfaceDark: string;
  textDark: string;
  mutedDark: string;
  headerBgDark: string;
  headerTextDark: string;
  footerBgDark: string;
  footerTextDark: string;
  enableModeSwitch: boolean;
  forceDark: boolean;
  fontFamilyAr: string;
  fontFamilyEn: string;
  headingWeight: string;
  bodyWeight: string;
  baseFontSize: number;
  lineHeight: number;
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

  const primaryColor = String(
    tokColors.primary || branding.primaryColor || '#0f766e',
  );
  const secondaryColor = String(
    tokColors.secondary || branding.secondaryColor || '#115e59',
  );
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
      tokColors.backgroundSecondary || colors.secondaryBgColor || light.backgroundSecondary || '#f8fafc',
    ),
    surfaceLight: String(
      tokColors.surface || colors.productCardBgColor || light.productCardBg || '#ffffff',
    ),
    textLight: String(tokColors.text || colors.mainTextColor || light.text || '#0f172a'),
    mutedLight: String(
      tokColors.textSecondary || colors.secondaryTextColor || light.textSecondary || '#475569',
    ),
    headerBgLight: String(tokColors.headerBg || colors.headerBgColor || light.headerBg || '#ffffff'),
    headerTextLight: String(
      tokColors.headerText || colors.headerTextColor || light.headerText || '#0f172a',
    ),
    footerBgLight: String(tokColors.footerBg || colors.footerBgColor || light.footerBg || '#f8fafc'),
    footerTextLight: String(
      tokColors.footerText || colors.footerTextColor || light.footerText || '#334155',
    ),
    bgDark: String(tokDark.background || dark.background || '#0f172a'),
    bgSecondaryDark: String(tokDark.backgroundSecondary || dark.backgroundSecondary || '#1e293b'),
    surfaceDark: String(tokDark.surface || dark.productCardBg || '#1e293b'),
    textDark: String(tokDark.text || dark.text || '#f8fafc'),
    mutedDark: String(tokDark.textSecondary || dark.textSecondary || '#94a3b8'),
    headerBgDark: String(tokDark.headerBg || dark.headerBg || '#0f172a'),
    headerTextDark: String(tokDark.headerText || dark.headerText || '#f8fafc'),
    footerBgDark: String(tokDark.footerBg || dark.footerBg || '#020617'),
    footerTextDark: String(tokDark.footerText || dark.footerText || '#cbd5e1'),
    enableModeSwitch: Boolean(
      tokColors.enableModeSwitch ?? colors.enableDarkModeSwitch ?? colors.enableModeSwitch ?? true,
    ),
    forceDark: Boolean(tokColors.forceDark ?? colors.forceDarkMode ?? colors.forceDark ?? false),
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

export const SouqGlobalFoundationView: React.FC<{
  initialPage?: string;
  isAdmin?: boolean;
}> = () => {
  const { activeStore, currentProducts } = useTenant();
  const { locale, setLocale } = usePrefs();
  const isAr = locale === 'ar';

  const storeId = activeStore?.id || 'store-souq-default';
  const [tick, setTick] = useState(0);
  const [apiPayload, setApiPayload] = useState<{
    settings?: Record<string, any>;
    tokens?: Record<string, any>;
  } | null>(null);
  const [visitorDark, setVisitorDark] = useState<boolean | null>(null);

  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener('storage', bump);
    window.addEventListener('unityteck-theme-settings', bump);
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

  const tokens = useMemo(() => {
    const merged = {
      ...(apiPayload?.settings || {}),
      ...localSettings,
      branding: {
        ...(apiPayload?.settings?.branding || {}),
        ...(localSettings?.branding || {}),
      },
      colors: {
        ...(apiPayload?.settings?.colors || {}),
        ...(localSettings?.colors || {}),
      },
      general: {
        ...(apiPayload?.settings?.general || {}),
        ...(localSettings?.general || {}),
      },
      customCode: {
        ...(apiPayload?.settings?.customCode || {}),
        ...(localSettings?.customCode || {}),
      },
    };
    return resolveTokensFromSettings(merged, apiPayload?.tokens || null);
  }, [localSettings, apiPayload]);

  useEffect(() => {
    if (tokens.fontFamilyAr) ensureStoreGoogleFontLoaded(tokens.fontFamilyAr);
    if (tokens.fontFamilyEn) ensureStoreGoogleFontLoaded(tokens.fontFamilyEn);
  }, [tokens.fontFamilyAr, tokens.fontFamilyEn]);

  const isDark = tokens.forceDark ? true : visitorDark ?? false;
  const activeFontName = isAr ? tokens.fontFamilyAr : tokens.fontFamilyEn;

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
    return candidateEn && !hasArabicChars(candidateEn) ? candidateEn : 'Souq Default Store';
  }, [isAr, activeStore?.name, activeStore?.nameAr, activeStore?.nameEn]);

  const bg = isDark ? tokens.bgDark : tokens.bgLight;
  const bgAlt = isDark ? tokens.bgSecondaryDark : tokens.bgSecondaryLight;
  const surface = isDark ? tokens.surfaceDark : tokens.surfaceLight;
  const textMain = isDark ? tokens.textDark : tokens.textLight;
  const textMuted = isDark ? tokens.mutedDark : tokens.mutedLight;
  const headerBg = isDark ? tokens.headerBgDark : tokens.headerBgLight;
  const headerText = isDark ? tokens.headerTextDark : tokens.headerTextLight;
  const footerBg = isDark ? tokens.footerBgDark : tokens.footerBgLight;
  const footerText = isDark ? tokens.footerTextDark : tokens.footerTextLight;
  const borderCol = isDark ? '#334155' : '#e2e8f0';

  const productCount = Array.isArray(currentProducts) ? currentProducts.length : 0;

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

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      lang={isAr ? 'ar' : 'en'}
      data-store-id={storeId}
      data-theme="souq-global-foundation"
      className="min-h-screen flex flex-col w-full transition-colors duration-200"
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
      {/* Storefront Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md transition-colors"
        style={{
          backgroundColor: headerBg,
          color: headerText,
          borderColor: borderCol,
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
              style={{ backgroundColor: tokens.primaryColor }}
            >
              <Store className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h1
                className="text-base sm:text-lg truncate"
                style={{ fontWeight: Number(tokens.headingWeight) || 800 }}
              >
                {storeTitle}
              </h1>
              <p className="text-[11px] truncate opacity-75">
                {isAr ? 'نظام الألوان والخطوط الشاملة نشط' : 'Global Color & Fonts System Active'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {tokens.enableModeSwitch && !tokens.forceDark && (
              <button
                type="button"
                onClick={() => setVisitorDark((prev) => !(prev ?? false))}
                className="p-2.5 rounded-xl border cursor-pointer transition-opacity hover:opacity-85"
                style={{ borderColor: borderCol, backgroundColor: surface, color: textMain }}
                title={isAr ? 'تبديل المظهر' : 'Toggle theme mode'}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setLocale(isAr ? 'en' : 'ar')}
              className="px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-85"
              style={{ borderColor: borderCol, backgroundColor: surface, color: textMain }}
            >
              <Globe className="w-3.5 h-3.5" style={{ color: tokens.primaryColor }} />
              <span>{isAr ? 'تغيير اللغة' : 'Switch Language'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Clean Fresh-Start Main Canvas */}
      <main className="flex-1 w-full">
        <section
          className="border-b py-12 sm:py-16 px-4 sm:px-6"
          style={{ backgroundColor: bgAlt, borderColor: borderCol }}
        >
          <div className="max-w-4xl mx-auto text-center space-y-4">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border"
              style={{
                borderColor: tokens.primaryColor,
                color: tokens.primaryColor,
                backgroundColor: surface,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isAr ? 'بداية جديدة نظيفة للمتجر' : 'Clean Storefront Foundation'}
              </span>
            </div>

            <h2
              className="text-2xl sm:text-4xl tracking-tight"
              style={{ fontWeight: Number(tokens.headingWeight) || 800 }}
            >
              {storeTitle}
            </h2>

            <p className="text-sm sm:text-base max-w-2xl mx-auto" style={{ color: textMuted }}>
              {isAr
                ? 'تم حذف جميع القوالب والبيانات السابقة بالكامل وتثبيت نظام الألوان والخطوط الشاملة لهذا النطاق فقط.'
                : 'All previous themes and demo data have been removed. Global Colors and Global Fonts are installed exclusively for this domain.'}
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <span
                className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shadow-sm"
                style={{ backgroundColor: tokens.primaryColor }}
              >
                {isAr
                  ? `عدد المنتجات الحالية: ${productCount}`
                  : `Current Catalog Products: ${productCount}`}
              </span>
              <span
                className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border"
                style={{
                  borderColor: tokens.accentColor,
                  color: tokens.accentColor,
                  backgroundColor: surface,
                }}
              >
                {isAr ? `الخط النشط: ${fontDisplayLabel}` : `Active Font: ${fontDisplayLabel}`}
              </span>
            </div>
          </div>
        </section>

        {/* Live Global Color & Typography Tokens Specimen */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Global Colors Card */}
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
                  {isAr ? 'لوحة الألوان الشاملة' : 'Global Color Palette'}
                </h3>
                <p className="text-xs" style={{ color: textMuted }}>
                  {isAr
                    ? 'الألوان المعتمدة على مستوى المتجر بالكامل'
                    : 'Store-wide active design color tokens'}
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

          {/* Global Typography Card */}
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
                  {isAr ? 'نظام الخطوط الشاملة' : 'Global Typography System'}
                </h3>
                <p className="text-xs" style={{ color: textMuted }}>
                  {isAr
                    ? `عائلة الخط المطبقة: ${fontDisplayLabel}`
                    : `Applied font family: ${fontDisplayLabel}`}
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
                  ? 'هذا النص يعرض شكل الفقرات، تباعد الأسطر، ووزن الخط المختار من لوحة تحكم المتجر لضمان قراءة واضحة ومتناسقة على جميع الشاشات.'
                  : 'This paragraph demonstrates the active body font weight, base size, and line height configured from your store dashboard across all devices.'}
              </p>
              <div className="pt-1 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: tokens.primaryColor }}
                >
                  {isAr ? 'زر أساسي' : 'Primary Button'}
                </button>
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: tokens.accentColor }}
                >
                  {isAr ? 'زر التمييز' : 'Accent Action'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer
        className="border-t py-6 px-4 sm:px-6 text-center text-xs"
        style={{
          backgroundColor: footerBg,
          color: footerText,
          borderColor: borderCol,
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-bold">{storeTitle}</span>
          <span>
            {isAr ? 'جميع الحقوق محفوظة' : 'All rights reserved'}
          </span>
        </div>
      </footer>
    </div>
  );
};
