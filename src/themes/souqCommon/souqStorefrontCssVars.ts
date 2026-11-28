/**
 * Storefront CSS variables for theme-souq-common-* (global color + font + light/dark mode from Customize Themes · PDF ثيمات المتجر).
 */
import { SOUQ_COMMON_SETTINGS_DEFAULTS } from './commonSettingsDefaults';
import type { AllThemeSettings } from '../settings/themeSettingsStore';

export type SouqCssVarMap = Record<`--${string}`, string>;

export function buildSouqStorefrontCssVars(
  settings: AllThemeSettings,
  forceDarkOverride?: boolean,
): SouqCssVarMap {
  const branding = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.branding,
    ...((settings as { branding?: Record<string, string> }).branding || {}),
  };
  const colorsRaw = (settings.colors || {}) as Record<string, any>;
  const apiColors = ((settings as { colors?: Record<string, any> }).colors || {}) as Record<string, any>;
  const footerApi = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.footer,
    ...((settings as { footer?: Record<string, any> }).footer || {}),
  };

  const isDark =
    typeof forceDarkOverride === 'boolean'
      ? forceDarkOverride
      : Boolean(colorsRaw.forceDarkMode ?? apiColors.forceDark ?? false);

  const lightPalette = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.colors.light,
    ...(apiColors.light || {}),
  };
  const darkPalette = {
    ...SOUQ_COMMON_SETTINGS_DEFAULTS.colors.dark,
    ...(apiColors.dark || {}),
  };

  const primary = String(
    branding.primaryColor || SOUQ_COMMON_SETTINGS_DEFAULTS.branding.primaryColor || '#0d9488',
  );
  const accent = String(colorsRaw.promoLabelBgColor || lightPalette.promoLabelBg || '#ef4444');
  const bg = isDark
    ? String(darkPalette.background || '#1d1f1f')
    : String(colorsRaw.primaryBgColor || lightPalette.background || '#ffffff');
  const bgSecondary = isDark
    ? String(darkPalette.backgroundSecondary || '#0e0f0f')
    : String(colorsRaw.secondaryBgColor || lightPalette.backgroundSecondary || '#f8fafc');
  const textMain = isDark
    ? String(darkPalette.text || '#ffffff')
    : String(colorsRaw.mainTextColor || lightPalette.text || '#111827');
  const textMuted = isDark
    ? String(darkPalette.textSecondary || '#cccccc')
    : String(colorsRaw.secondaryTextColor || lightPalette.textSecondary || '#4b5563');
  const headerBg = isDark
    ? String(darkPalette.headerBg || '#0e0f0f')
    : String(colorsRaw.headerBgColor || lightPalette.headerBg || '#ffffff');
  const headerText = isDark
    ? String(darkPalette.headerText || '#ffffff')
    : String(colorsRaw.headerTextColor || lightPalette.headerText || '#272a32');
  const cardBg = isDark
    ? String(darkPalette.productCardBg || '#1d1f1f')
    : String(colorsRaw.productCardBgColor || lightPalette.productCardBg || '#ffffff');
  const footerBg = isDark || footerApi.forceDark
    ? String(darkPalette.footerBg || '#0e0f0f')
    : String(colorsRaw.footerBgColor || footerApi.backgroundColor || lightPalette.footerBg || '#f3f4f6');
  const footerText = isDark || footerApi.forceDark
    ? String(darkPalette.footerText || '#cccccc')
    : String(footerApi.textColor || lightPalette.footerText || '#374151');
  const border = isDark ? '#2d3135' : '#e5e7eb';
  const font = String(
    (settings.general as { fontFamily?: string } | undefined)?.fontFamily ||
      branding.fontFamily ||
      'Tajawal',
  );

  return {
    '--souq-primary': primary,
    '--souq-primary-deep': `color-mix(in srgb, ${primary} 78%, #0f172a 22%)`,
    '--souq-accent': accent,
    '--souq-bg': bg,
    '--souq-bg-secondary': bgSecondary,
    '--souq-text': textMain,
    '--souq-text-muted': textMuted,
    '--souq-border': border,
    '--souq-header-bg': headerBg,
    '--souq-header-text': headerText,
    '--souq-card-bg': cardBg,
    '--souq-footer-bg': footerBg,
    '--souq-footer-text': footerText,
    '--souq-promo-bg': accent,
    '--souq-font': `${font}, system-ui, sans-serif`,
    '--sb-color': primary,
    '--sb-color-deep': `color-mix(in srgb, ${primary} 65%, #0f172a 35%)`,
  };
}
