import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  Globe,
  Megaphone,
  Moon,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Sun,
  Type,
} from 'lucide-react';
import { useTenant } from '../../../context/TenantContext';
import { usePrefs } from '../../../i18n/PrefsContext';
import { useToast } from '../../common/ToastProvider';
import {
  readAllThemeSettings,
  writeAllThemeSettings,
} from '../../../themes/settings/themeSettingsStore';
import {
  applyStoreCustomCodeLive,
  normalizeStoreCustomCode,
} from '../../../themes/settings/storeScopedCustomCode';
import {
  STORE_ARABIC_FONTS,
  STORE_ENGLISH_FONTS,
  ensureStoreGoogleFontLoaded,
} from '../../../data/storeGoogleFontsCatalog';
import { updateThemeSettingsApi } from '../../../api/tenantApi';
import { apiFetch, isApiEnabled } from '../../../api/client';
import {
  normalizeSouqTopBarSettings,
  type SouqTopBarSettings,
} from '../../../themes/souqCommon/topBarConfig';
import { SouqTopBarSettingsForm } from './SouqTopBarSettingsForm';

const FOUNDATION_THEME_ID = 'theme-souq-global-foundation';

interface GlobalColorFontsDraft {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  primaryBgColor: string;
  secondaryBgColor: string;
  productCardBgColor: string;
  mainTextColor: string;
  secondaryTextColor: string;
  headerBgColor: string;
  headerTextColor: string;
  footerBgColor: string;
  footerTextColor: string;
  enableDarkModeSwitch: boolean;
  forceDarkMode: boolean;
  arabicNumerals: boolean;
  fontFamilyAr: string;
  fontFamilyEn: string;
  headingWeight: string;
  bodyWeight: string;
  baseFontSize: number;
  lineHeight: number;
  customFontUrl: string;
}

const DEFAULT_DRAFT: GlobalColorFontsDraft = {
  primaryColor: '#0f766e',
  secondaryColor: '#115e59',
  accentColor: '#d97706',
  primaryBgColor: '#ffffff',
  secondaryBgColor: '#f8fafc',
  productCardBgColor: '#ffffff',
  mainTextColor: '#0f172a',
  secondaryTextColor: '#475569',
  headerBgColor: '#ffffff',
  headerTextColor: '#0f172a',
  footerBgColor: '#f8fafc',
  footerTextColor: '#334155',
  enableDarkModeSwitch: true,
  forceDarkMode: false,
  arabicNumerals: false,
  fontFamilyAr: 'Tajawal',
  fontFamilyEn: 'Inter',
  headingWeight: '800',
  bodyWeight: '400',
  baseFontSize: 16,
  lineHeight: 1.6,
  customFontUrl: '',
};

const COLOR_PRESETS = [
  {
    id: 'emerald',
    nameEn: 'Saudi Emerald',
    nameAr: 'زمردي سعودي',
    primaryColor: '#0f766e',
    secondaryColor: '#115e59',
    accentColor: '#d97706',
  },
  {
    id: 'indigo',
    nameEn: 'Royal Indigo',
    nameAr: 'نيلي ملكي',
    primaryColor: '#1e3a8a',
    secondaryColor: '#1e40af',
    accentColor: '#0284c7',
  },
  {
    id: 'obsidian',
    nameEn: 'Obsidian Gold',
    nameAr: 'أسود وذهبي',
    primaryColor: '#18181b',
    secondaryColor: '#27272a',
    accentColor: '#ca8a04',
  },
  {
    id: 'ocean',
    nameEn: 'Ocean Slate',
    nameAr: 'أزرق محيطي',
    primaryColor: '#0369a1',
    secondaryColor: '#075985',
    accentColor: '#0d9488',
  },
  {
    id: 'rose',
    nameEn: 'Velvet Crimson',
    nameAr: 'عنابي فاخر',
    primaryColor: '#9f1239',
    secondaryColor: '#881337',
    accentColor: '#d97706',
  },
] as const;

const WEIGHT_CHOICES = [
  { value: '300', labelEn: 'Light (300)', labelAr: 'خفيف (٣٠٠)' },
  { value: '400', labelEn: 'Regular (400)', labelAr: 'عادي (٤٠٠)' },
  { value: '500', labelEn: 'Medium (500)', labelAr: 'متوسط (٥٠٠)' },
  { value: '600', labelEn: 'Semi Bold (600)', labelAr: 'شبه عريض (٦٠٠)' },
  { value: '700', labelEn: 'Bold (700)', labelAr: 'عريض (٧٠٠)' },
  { value: '800', labelEn: 'Extra Bold (800)', labelAr: 'عريض جداً (٨٠٠)' },
  { value: '900', labelEn: 'Black (900)', labelAr: 'أسود (٩٠٠)' },
] as const;

function extractDraftFromSettings(raw: Record<string, any>): GlobalColorFontsDraft {
  const branding = (raw?.branding || {}) as Record<string, any>;
  const general = (raw?.general || {}) as Record<string, any>;
  const colors = (raw?.colors || {}) as Record<string, any>;
  const light = (colors?.light || {}) as Record<string, any>;
  const code = (raw?.customCode || {}) as Record<string, any>;

  return {
    primaryColor: String(branding.primaryColor || DEFAULT_DRAFT.primaryColor),
    secondaryColor: String(branding.secondaryColor || DEFAULT_DRAFT.secondaryColor),
    accentColor: String(
      branding.accentColor || colors.promoLabelBgColor || light.promoLabelBg || DEFAULT_DRAFT.accentColor,
    ),
    primaryBgColor: String(colors.primaryBgColor || light.background || DEFAULT_DRAFT.primaryBgColor),
    secondaryBgColor: String(
      colors.secondaryBgColor || light.backgroundSecondary || DEFAULT_DRAFT.secondaryBgColor,
    ),
    productCardBgColor: String(
      colors.productCardBgColor || light.productCardBg || DEFAULT_DRAFT.productCardBgColor,
    ),
    mainTextColor: String(colors.mainTextColor || light.text || DEFAULT_DRAFT.mainTextColor),
    secondaryTextColor: String(
      colors.secondaryTextColor || light.textSecondary || DEFAULT_DRAFT.secondaryTextColor,
    ),
    headerBgColor: String(colors.headerBgColor || light.headerBg || DEFAULT_DRAFT.headerBgColor),
    headerTextColor: String(
      colors.headerTextColor || light.headerText || DEFAULT_DRAFT.headerTextColor,
    ),
    footerBgColor: String(colors.footerBgColor || light.footerBg || DEFAULT_DRAFT.footerBgColor),
    footerTextColor: String(
      colors.footerTextColor || light.footerText || DEFAULT_DRAFT.footerTextColor,
    ),
    enableDarkModeSwitch: Boolean(
      colors.enableDarkModeSwitch ?? colors.enableModeSwitch ?? DEFAULT_DRAFT.enableDarkModeSwitch,
    ),
    forceDarkMode: Boolean(colors.forceDarkMode ?? colors.forceDark ?? DEFAULT_DRAFT.forceDarkMode),
    arabicNumerals: Boolean(general.arabicNumerals ?? DEFAULT_DRAFT.arabicNumerals),
    fontFamilyAr: String(
      branding.fontFamilyAr || general.fontFamily || branding.fontFamily || code.customFontFamily || DEFAULT_DRAFT.fontFamilyAr,
    ),
    fontFamilyEn: String(
      branding.fontFamilyEn || general.fontFamilyEn || DEFAULT_DRAFT.fontFamilyEn,
    ),
    headingWeight: String(branding.headingWeight || DEFAULT_DRAFT.headingWeight),
    bodyWeight: String(branding.bodyWeight || code.customFontWeight || DEFAULT_DRAFT.bodyWeight),
    baseFontSize: Number(branding.baseFontSize || DEFAULT_DRAFT.baseFontSize) || 16,
    lineHeight: Number(branding.lineHeight || DEFAULT_DRAFT.lineHeight) || 1.6,
    customFontUrl: String(code.customFontUrl || general.customFontUrl || ''),
  };
}

export const SouqGlobalColorFontsPanel: React.FC<{
  storefrontHref: string;
  onOpenStorefront?: () => void;
}> = ({ storefrontHref, onOpenStorefront }) => {
  const { activeStore } = useTenant();
  const { locale } = usePrefs();
  const { toast } = useToast();
  const isAr = locale === 'ar';
  const storeId = activeStore?.id || 'store-souq-default';

  const [activeStudioTab, setActiveStudioTab] = useState<'topbar' | 'foundation'>('topbar');

  const [draft, setDraft] = useState<GlobalColorFontsDraft>(() => {
    const full = readAllThemeSettings(storeId, activeStore || { name: '' }) as Record<string, any>;
    return extractDraftFromSettings(full);
  });

  const [topBarDraft, setTopBarDraft] = useState<SouqTopBarSettings>(() => {
    const full = readAllThemeSettings(storeId, activeStore || { name: '' }) as Record<string, any>;
    return normalizeSouqTopBarSettings(full);
  });

  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [previewDark, setPreviewDark] = useState(false);

  // Hydrate from server theme settings on open so admin always reflects live MySQL state
  useEffect(() => {
    const full = readAllThemeSettings(storeId, activeStore || { name: '' }) as Record<string, any>;
    setDraft(extractDraftFromSettings(full));
    setTopBarDraft(normalizeSouqTopBarSettings(full));

    if (!isApiEnabled()) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await apiFetch<{
          data?: { settings?: Record<string, any> };
        }>(`/stores/${encodeURIComponent(storeId)}/theme-settings`, { storeId });
        if (cancelled || !res?.data?.settings) return;
        const remote = res.data.settings;
        if (remote.branding || remote.colors || remote.general) {
          setDraft(extractDraftFromSettings(remote));
        }
        if (remote.topBar) {
          setTopBarDraft(normalizeSouqTopBarSettings(remote));
        }
      } catch {
        /* local fallback stays active */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [storeId]);

  useEffect(() => {
    if (draft.fontFamilyAr) ensureStoreGoogleFontLoaded(draft.fontFamilyAr);
    if (draft.fontFamilyEn) ensureStoreGoogleFontLoaded(draft.fontFamilyEn);
  }, [draft.fontFamilyAr, draft.fontFamilyEn]);

  const setField = <K extends keyof GlobalColorFontsDraft>(
    key: K,
    val: GlobalColorFontsDraft[K],
  ) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleResetDefaults = () => {
    setDraft({ ...DEFAULT_DRAFT });
    toast(
      isAr
        ? 'تمت استعادة الألوان والخطوط الافتراضية'
        : 'Restored default global colors and fonts',
      'info',
    );
  };

  const persistAllSettings = async () => {
    setSaving(true);
    try {
      const full = readAllThemeSettings(storeId, activeStore || { name: '' }) as Record<string, any>;
      const nextBranding = {
        ...(full.branding || {}),
        primaryColor: draft.primaryColor,
        secondaryColor: draft.secondaryColor,
        accentColor: draft.accentColor,
        fontFamily: draft.fontFamilyAr,
        fontFamilyAr: draft.fontFamilyAr,
        fontFamilyEn: draft.fontFamilyEn,
        headingWeight: draft.headingWeight,
        bodyWeight: draft.bodyWeight,
        baseFontSize: draft.baseFontSize,
        lineHeight: draft.lineHeight,
      };
      const nextGeneral = {
        ...(full.general || {}),
        arabicNumerals: draft.arabicNumerals,
        fontFamily: draft.fontFamilyAr,
        fontFamilyEn: draft.fontFamilyEn,
        customFontUrl: draft.customFontUrl || undefined,
      };
      const nextColors = {
        ...(full.colors || {}),
        enableDarkModeSwitch: draft.enableDarkModeSwitch,
        enableModeSwitch: draft.enableDarkModeSwitch,
        forceDarkMode: draft.forceDarkMode,
        forceDark: draft.forceDarkMode,
        primaryBgColor: draft.primaryBgColor,
        secondaryBgColor: draft.secondaryBgColor,
        productCardBgColor: draft.productCardBgColor,
        mainTextColor: draft.mainTextColor,
        secondaryTextColor: draft.secondaryTextColor,
        headerBgColor: draft.headerBgColor,
        headerTextColor: draft.headerTextColor,
        footerBgColor: draft.footerBgColor,
        footerTextColor: draft.footerTextColor,
        promoLabelBgColor: draft.accentColor,
        light: {
          background: draft.primaryBgColor,
          backgroundSecondary: draft.secondaryBgColor,
          productCardBg: draft.productCardBgColor,
          text: draft.mainTextColor,
          textSecondary: draft.secondaryTextColor,
          headerBg: draft.headerBgColor,
          headerText: draft.headerTextColor,
          footerBg: draft.footerBgColor,
          footerText: draft.footerTextColor,
          promoLabelBg: draft.accentColor,
        },
      };
      const nextCustomCode = normalizeStoreCustomCode({
        ...(full.customCode || {}),
        customFontFamily: draft.fontFamilyAr,
        customFontUrl: draft.customFontUrl,
        customFontWeight: draft.bodyWeight,
      });
      const nextHeader = {
        ...(full.header || {}),
        hideTopBar: !topBarDraft.enabled,
        darkTopBar: topBarDraft.darkTopBar,
        hideImportantLinks: topBarDraft.hideImportantLinks,
        hideSocial: topBarDraft.hideSocialLinks,
      };

      full.branding = nextBranding;
      full.general = nextGeneral;
      full.colors = nextColors;
      full.customCode = nextCustomCode;
      full.header = nextHeader;
      (full as any).topBar = topBarDraft;

      writeAllThemeSettings(storeId, full as any);
      applyStoreCustomCodeLive(storeId, nextCustomCode);

      if (isApiEnabled()) {
        await updateThemeSettingsApi(storeId, {
          theme_id: FOUNDATION_THEME_ID,
          homepage_style: 'Phase 1 — Top Bar Showcase',
          settings: {
            branding: nextBranding,
            general: nextGeneral,
            colors: nextColors,
            customCode: nextCustomCode,
            header: nextHeader,
            topBar: topBarDraft,
          },
          publish: true,
        });

        await apiFetch(`/stores/${encodeURIComponent(storeId)}/global-styles`, {
          method: 'PUT',
          storeId,
          body: JSON.stringify({
            publish: true,
            styles: {
              colors: {
                primary: draft.primaryColor,
                secondary: draft.secondaryColor,
                accent: draft.accentColor,
                background: draft.primaryBgColor,
                backgroundSecondary: draft.secondaryBgColor,
                surface: draft.productCardBgColor,
                text: draft.mainTextColor,
                textSecondary: draft.secondaryTextColor,
                headerBg: draft.headerBgColor,
                headerText: draft.headerTextColor,
                footerBg: draft.footerBgColor,
                footerText: draft.footerTextColor,
                buttonBg: draft.primaryColor,
                buttonText: '#ffffff',
                enableModeSwitch: draft.enableDarkModeSwitch,
                forceDark: draft.forceDarkMode,
              },
              typography: {
                fontFamilyAr: draft.fontFamilyAr,
                fontFamilyEn: draft.fontFamilyEn,
                fontFamily: draft.fontFamilyAr,
                headingWeight: draft.headingWeight,
                bodyWeight: draft.bodyWeight,
                baseFontSize: draft.baseFontSize,
                lineHeight: draft.lineHeight,
              },
            },
          }),
        }).catch(() => {
          /* theme-settings already saved */
        });
      }

      setSavedOk(true);
      window.setTimeout(() => setSavedOk(false), 2500);
      toast(
        isAr
          ? 'تم حفظ ونشر إعدادات المتجر والشريط العلوي بنجاح'
          : 'Top Bar and store theme settings saved and published',
        'success',
      );
    } catch {
      toast(
        isAr
          ? 'تعذر مزامنة الإعدادات مع الخادم، يرجى المحاولة مرة أخرى'
          : 'Could not sync settings with server, please try again',
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistAllSettings();
  };

  const previewFont = isAr ? draft.fontFamilyAr : draft.fontFamilyEn;
  const effectivePreviewDark = draft.forceDarkMode || previewDark;

  const colorFields: Array<{
    key:
      | 'primaryColor'
      | 'secondaryColor'
      | 'accentColor'
      | 'primaryBgColor'
      | 'secondaryBgColor'
      | 'productCardBgColor'
      | 'mainTextColor'
      | 'secondaryTextColor'
      | 'headerBgColor'
      | 'headerTextColor'
      | 'footerBgColor'
      | 'footerTextColor';
    labelEn: string;
    labelAr: string;
  }> = useMemo(
    () => [
      { key: 'primaryColor', labelEn: 'Primary Brand Color', labelAr: 'اللون الأساسي للهوية' },
      { key: 'secondaryColor', labelEn: 'Secondary Brand Color', labelAr: 'اللون الثانوي للهوية' },
      { key: 'accentColor', labelEn: 'Accent & Highlight Color', labelAr: 'لون التمييز والإبراز' },
      { key: 'primaryBgColor', labelEn: 'Page Background', labelAr: 'خلفية الصفحة الرئيسية' },
      { key: 'secondaryBgColor', labelEn: 'Section Background', labelAr: 'خلفية الأقسام الفرعية' },
      { key: 'productCardBgColor', labelEn: 'Card Surface Color', labelAr: 'لون سطح البطاقات' },
      { key: 'mainTextColor', labelEn: 'Main Text Color', labelAr: 'لون النص الأساسي' },
      { key: 'secondaryTextColor', labelEn: 'Muted Text Color', labelAr: 'لون النص الفرعي' },
      { key: 'headerBgColor', labelEn: 'Header Background', labelAr: 'خلفية الترويسة العلوية' },
      { key: 'headerTextColor', labelEn: 'Header Text Color', labelAr: 'لون نص الترويسة' },
      { key: 'footerBgColor', labelEn: 'Footer Background', labelAr: 'خلفية التذييل السفلي' },
      { key: 'footerTextColor', labelEn: 'Footer Text Color', labelAr: 'لون نص التذييل' },
    ],
    [],
  );

  return (
    <form
      onSubmit={handleSave}
      className="space-y-6"
      style={{ color: 'var(--text)', fontFamily: 'var(--font-ui)' }}
    >
      {/* Top Header Banner */}
      <div
        className="rounded-2xl border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white unity-icon-box shrink-0">
              <Palette className="w-4 h-4" />
            </span>
            <h1 className="text-lg sm:text-xl font-black tracking-tight">
              {isAr
                ? 'استوديو الثيم الافتراضي — المرحلة ١: الشريط العلوي'
                : 'Default Theme Studio — Phase 1: Top Bar'}
            </h1>
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border inline-flex items-center gap-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--hover-bg)',
                color: 'var(--accent)',
              }}
            >
              <Sparkles className="w-3 h-3" />
              <span>{isAr ? 'معزول لهذا النطاق فقط' : 'Isolated to this domain only'}</span>
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            {isAr
              ? 'تطوير تدريجي قسمًا بقسم: المرحلة ١ (الشريط العلوي فقط) إلى جانب الألوان والخطوط الشاملة.'
              : 'Step-by-step section workflow: Phase 1 (Top Bar only) alongside Global Colors & Fonts.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={storefrontHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (onOpenStorefront) {
                e.preventDefault();
                onOpenStorefront();
              }
            }}
            className="px-4 py-2.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
            style={{
              background: 'var(--hover-bg)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            <Globe className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <span>{isAr ? 'فتح واجهة المتجر' : 'Open Storefront'}</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </a>

          <button
            type="submit"
            disabled={saving}
            className="unity-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {savedOk ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            <span>
              {saving
                ? isAr
                  ? 'جارٍ الحفظ…'
                  : 'Saving…'
                : savedOk
                  ? isAr
                    ? 'تم الحفظ والنشر'
                    : 'Saved & Published'
                  : isAr
                    ? 'حفظ ونشر'
                    : 'Save & Publish'}
            </span>
          </button>
        </div>
      </div>

      {/* Studio Section Switcher */}
      <div
        className="rounded-2xl border p-1.5 inline-flex flex-wrap items-center gap-1.5"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <button
          type="button"
          onClick={() => setActiveStudioTab('topbar')}
          className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 cursor-pointer transition-all ${
            activeStudioTab === 'topbar' ? 'bg-emerald-600 text-white shadow-xs' : ''
          }`}
        >
          <Megaphone className="w-4 h-4" />
          <span>{isAr ? 'المرحلة ١: الشريط العلوي' : 'Phase 1: Top Bar'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveStudioTab('foundation')}
          className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 cursor-pointer transition-all ${
            activeStudioTab === 'foundation' ? 'bg-emerald-600 text-white shadow-xs' : ''
          }`}
        >
          <Palette className="w-4 h-4" />
          <span>{isAr ? 'الألوان والخطوط الشاملة' : 'Global Colors & Fonts'}</span>
        </button>
      </div>

      {activeStudioTab === 'topbar' ? (
        <SouqTopBarSettingsForm
          storeId={storeId}
          value={topBarDraft}
          onChange={setTopBarDraft}
          onSave={persistAllSettings}
          saving={saving}
          savedOk={savedOk}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Global Colors */}
          <div
            className="xl:col-span-7 rounded-2xl border p-5 space-y-5"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h2 className="text-sm font-black">
                  {isAr ? 'لوحة الألوان الشاملة' : 'Global Brand & Surface Colors'}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
                style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'افتراضي' : 'Reset'}</span>
              </button>
            </div>

            {/* Quick Presets */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold block" style={{ color: 'var(--muted)' }}>
                {isAr ? 'قوالب ألوان جاهزة:' : 'Quick Color Presets:'}
              </span>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((preset) => {
                  const active =
                    draft.primaryColor.toLowerCase() === preset.primaryColor.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          primaryColor: preset.primaryColor,
                          secondaryColor: preset.secondaryColor,
                          accentColor: preset.accentColor,
                        }))
                      }
                      className="px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-all"
                      style={{
                        borderColor: active ? preset.primaryColor : 'var(--border)',
                        background: 'var(--hover-bg)',
                      }}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: preset.primaryColor }}
                      />
                      <span>{isAr ? preset.nameAr : preset.nameEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Pickers Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {colorFields.map((f) => (
                <div
                  key={f.key}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border"
                  style={{ borderColor: 'var(--border)', background: 'var(--hover-bg)' }}
                >
                  <span className="text-xs font-bold truncate">
                    {isAr ? f.labelAr : f.labelEn}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="text"
                      dir="ltr"
                      value={draft[f.key]}
                      onChange={(e) => setField(f.key, e.target.value)}
                      className="w-20 px-2 py-1 text-xs font-mono rounded-lg border text-center outline-none"
                      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                    />
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(draft[f.key]) ? draft[f.key] : '#0f766e'}
                      onChange={(e) => setField(f.key, e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer border p-0.5"
                      style={{ borderColor: 'var(--border)' }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Dark Mode & Arabic Numerals Toggles */}
            <div
              className="rounded-xl border p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-4"
              style={{ borderColor: 'var(--border)', background: 'var(--hover-bg)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold block">
                    {isAr ? 'زر الوضع الداكن والفاتح' : 'Light / Dark Switch'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setField('enableDarkModeSwitch', !draft.enableDarkModeSwitch)}
                  className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                    draft.enableDarkModeSwitch ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="bg-white w-4 h-4 rounded-full shadow-xs" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold block">
                    {isAr ? 'الوضع الداكن افتراضياً' : 'Force Dark Default'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setField('forceDarkMode', !draft.forceDarkMode)}
                  className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                    draft.forceDarkMode ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="bg-white w-4 h-4 rounded-full shadow-xs" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold block">
                    {isAr ? 'الأرقام العربية (٠-٩)' : 'Arabic Numerals'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setField('arabicNumerals', !draft.arabicNumerals)}
                  className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                    draft.arabicNumerals ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="bg-white w-4 h-4 rounded-full shadow-xs" />
                </button>
              </div>
            </div>
          </div>

          {/* Right: Global Fonts & Live Preview */}
          <div className="xl:col-span-5 space-y-6">
            <div
              className="rounded-2xl border p-5 space-y-4"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
                <Type className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h2 className="text-sm font-black">
                  {isAr ? 'نظام الخطوط الشاملة' : 'Global Typography & Fonts'}
                </h2>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold block">
                  {isAr ? 'الخط العربي الشامل للمتجر' : 'Global Arabic Font Family'}
                </label>
                <select
                  value={draft.fontFamilyAr}
                  onChange={(e) => setField('fontFamilyAr', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border text-xs font-bold outline-none cursor-pointer"
                  style={{ background: 'var(--input-bg, var(--surface))', borderColor: 'var(--border)' }}
                >
                  {STORE_ARABIC_FONTS.map((f) => (
                    <option key={f.name} value={f.name}>
                      {isAr ? f.labelAr : f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold block">
                  {isAr ? 'الخط الإنجليزي الشامل للمتجر' : 'Global English Font Family'}
                </label>
                <select
                  value={draft.fontFamilyEn}
                  onChange={(e) => setField('fontFamilyEn', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border text-xs font-bold outline-none cursor-pointer"
                  style={{ background: 'var(--input-bg, var(--surface))', borderColor: 'var(--border)' }}
                >
                  {STORE_ENGLISH_FONTS.map((f) => (
                    <option key={f.name} value={f.name}>
                      {isAr ? f.labelAr : f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold block">
                    {isAr ? 'سُمك العناوين' : 'Heading Weight'}
                  </label>
                  <select
                    value={draft.headingWeight}
                    onChange={(e) => setField('headingWeight', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none cursor-pointer"
                    style={{ background: 'var(--input-bg, var(--surface))', borderColor: 'var(--border)' }}
                  >
                    {WEIGHT_CHOICES.map((w) => (
                      <option key={w.value} value={w.value}>
                        {isAr ? w.labelAr : w.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold block">
                    {isAr ? 'سُمك النصوص' : 'Body Weight'}
                  </label>
                  <select
                    value={draft.bodyWeight}
                    onChange={(e) => setField('bodyWeight', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none cursor-pointer"
                    style={{ background: 'var(--input-bg, var(--surface))', borderColor: 'var(--border)' }}
                  >
                    {WEIGHT_CHOICES.map((w) => (
                      <option key={w.value} value={w.value}>
                        {isAr ? w.labelAr : w.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold block">
                    {isAr ? `حجم الخط الأساسي (${draft.baseFontSize})` : `Base Size (${draft.baseFontSize}px)`}
                  </label>
                  <input
                    type="range"
                    min={14}
                    max={20}
                    step={1}
                    value={draft.baseFontSize}
                    onChange={(e) => setField('baseFontSize', Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold block">
                    {isAr ? `ارتفاع السطر (${draft.lineHeight})` : `Line Height (${draft.lineHeight})`}
                  </label>
                  <input
                    type="range"
                    min={1.3}
                    max={2.0}
                    step={0.1}
                    value={draft.lineHeight}
                    onChange={(e) => setField('lineHeight', Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div
              className="rounded-2xl border p-5 space-y-4 transition-colors"
              style={{
                backgroundColor: effectivePreviewDark ? '#0f172a' : draft.primaryBgColor,
                color: effectivePreviewDark ? '#f8fafc' : draft.mainTextColor,
                borderColor: 'var(--border)',
                fontFamily: `'${previewFont}', system-ui, sans-serif`,
                fontSize: `${draft.baseFontSize}px`,
                lineHeight: draft.lineHeight,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: draft.primaryColor }}
                >
                  {isAr ? 'معاينة حية فورية' : 'Live Instant Preview'}
                </span>

                <button
                  type="button"
                  onClick={() => setPreviewDark((v) => !v)}
                  className="p-2 rounded-lg border cursor-pointer"
                  style={{
                    borderColor: effectivePreviewDark ? '#334155' : '#cbd5e1',
                    backgroundColor: effectivePreviewDark ? '#1e293b' : draft.productCardBgColor,
                  }}
                >
                  {effectivePreviewDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div
                className="rounded-xl border p-4 space-y-2.5"
                style={{
                  backgroundColor: effectivePreviewDark ? '#1e293b' : draft.productCardBgColor,
                  borderColor: effectivePreviewDark ? '#334155' : '#e2e8f0',
                }}
              >
                <h3
                  className="text-lg"
                  style={{ fontWeight: Number(draft.headingWeight) || 800 }}
                >
                  {isAr
                    ? 'معاينة عنوان المتجر بالخط واللون المختار'
                    : 'Store Heading Preview in Active Global Font'}
                </h3>
                <p
                  className="text-xs"
                  style={{
                    color: effectivePreviewDark ? '#94a3b8' : draft.secondaryTextColor,
                    fontWeight: Number(draft.bodyWeight) || 400,
                  }}
                >
                  {isAr
                    ? 'يتم تطبيق هذه الألوان والخطوط تلقائياً على كامل واجهة هذا المتجر فور الضغط على حفظ ونشر.'
                    : 'These colors and typography rules apply across this entire storefront immediately upon saving.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
