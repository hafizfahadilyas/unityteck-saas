import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gift,
  Globe,
  Mail,
  Moon,
  Percent,
  Phone,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import {
  dismissTopBarForStore,
  formatTopBarNumerals,
  isTopBarDismissedForStore,
  isWithinTopBarSchedule,
  type SouqTopBarAnimationType,
  type SouqTopBarIconName,
  type SouqTopBarMessage,
  type SouqTopBarSettings,
} from '../topBarConfig';

export interface SouqTopBarSocialUrls {
  instagram?: string;
  x?: string;
  snapchat?: string;
  tiktok?: string;
  youtube?: string;
  facebook?: string;
}

export interface SouqTopBarProps {
  storeId: string;
  settings: SouqTopBarSettings;
  locale: 'ar' | 'en';
  onToggleLocale?: () => void;
  isDark?: boolean;
  enableModeSwitch?: boolean;
  onToggleDark?: () => void;
  useArabicNumerals?: boolean;
  storePhone?: string;
  storeEmail?: string;
  socialUrls?: SouqTopBarSocialUrls;
  isHomePage?: boolean;
  /** Preview mode ignores localStorage dismissal when forced open and notifies caller on dismiss */
  forceVisible?: boolean;
  onDismissChange?: (dismissed: boolean) => void;
  onActionClick?: (url: string) => void;
}

function renderTopBarIcon(name: SouqTopBarIconName, className: string, color?: string) {
  const style = color ? { color } : undefined;
  switch (name) {
    case 'Gift':
      return <Gift className={className} style={style} aria-hidden="true" />;
    case 'Truck':
      return <Truck className={className} style={style} aria-hidden="true" />;
    case 'Percent':
      return <Percent className={className} style={style} aria-hidden="true" />;
    case 'ShieldCheck':
      return <ShieldCheck className={className} style={style} aria-hidden="true" />;
    case 'Tag':
      return <Tag className={className} style={style} aria-hidden="true" />;
    case 'Sparkles':
    default:
      return <Sparkles className={className} style={style} aria-hidden="true" />;
  }
}

function SocialGlyph({
  network,
  className = 'w-3.5 h-3.5',
}: {
  network: 'instagram' | 'x' | 'snapchat' | 'tiktok';
  className?: string;
}) {
  if (network === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (network === 'x') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (network === 'tiktok') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.86 4.43v-7.15a8.16 8.16 0 0 0 5.73 2.36V11.9a4.85 4.85 0 0 1-3.77-1.82v-.02z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
      <path d="M12 3c-3.2 0-5.4 2.3-5.4 5.6 0 1.1.2 2.1.4 2.8-.4.2-1 .4-1.5.5-.5.1-.7.5-.5.9.3.5 1.1.8 1.8 1-.3.9-1.2 1.8-2.5 2.3-.5.2-.6.8-.1 1.1.9.6 2.2.8 3.3.9.4.8 1 1.4 2 1.4.9 0 1.5-.4 2.5-.4s1.6.4 2.5.4c1 0 1.6-.6 2-1.4 1.1-.1 2.4-.3 3.3-.9.5-.3.4-.9-.1-1.1-1.3-.5-2.2-1.4-2.5-2.3.7-.2 1.5-.5 1.8-1 .2-.4 0-.8-.5-.9-.5-.1-1.1-.3-1.5-.5.2-.7.4-1.7.4-2.8C17.4 5.3 15.2 3 12 3Z" />
    </svg>
  );
}

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  expired: boolean;
}

function computeCountdownParts(targetMs: number, nowMs: number): CountdownParts {
  const diff = Math.max(0, targetMs - nowMs);
  if (diff <= 0) {
    return { days: '00', hours: '00', minutes: '00', seconds: '00', expired: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (v: number) => String(v).padStart(2, '0');
  return {
    days: pad(d),
    hours: pad(h),
    minutes: pad(m),
    seconds: pad(s),
    expired: false,
  };
}

export const SouqTopBar: React.FC<SouqTopBarProps> = ({
  storeId,
  settings,
  locale,
  onToggleLocale,
  isDark = false,
  enableModeSwitch = true,
  onToggleDark,
  useArabicNumerals = false,
  storePhone,
  storeEmail,
  socialUrls,
  isHomePage = true,
  forceVisible = false,
  onDismissChange,
  onActionClick,
}) => {
  const isAr = locale === 'ar';

  const [dismissed, setDismissed] = useState<boolean>(() =>
    forceVisible ? false : isTopBarDismissedForStore(storeId),
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mobileLinksOpen, setMobileLinksOpen] = useState(false);
  const [typedChars, setTypedChars] = useState(120);

  // Rolling fallback countdown target (2h 15m 30s matching spec P53 "02:15:30") when no explicit end date is set
  const [fallbackTargetMs] = useState<number>(() => Date.now() + (2 * 3600 + 15 * 60 + 30) * 1000);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (forceVisible) {
      setDismissed(false);
      return;
    }
    setDismissed(isTopBarDismissedForStore(storeId));
  }, [storeId, forceVisible]);

  const activeMessages = useMemo<SouqTopBarMessage[]>(() => {
    const filtered = (settings.messages || []).filter((m) => {
      if (!m || m.active === false) return false;
      const text = isAr ? m.textAr : m.textEn;
      return Boolean(text && text.trim());
    });
    return filtered.length > 0 ? filtered : settings.messages.slice(0, 1);
  }, [settings.messages, isAr]);

  useEffect(() => {
    if (activeIndex >= activeMessages.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, activeMessages.length]);

  // Countdown ticker (1s)
  useEffect(() => {
    if (!settings.enableCountdown) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [settings.enableCountdown]);

  // Message auto-rotation
  useEffect(() => {
    if (
      !settings.autoRotate ||
      activeMessages.length <= 1 ||
      settings.animationType === 'marquee' ||
      (paused && settings.pauseOnHover)
    ) {
      return;
    }
    const ms = Math.max(2000, (settings.rotationIntervalSec || 4) * 1000);
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeMessages.length);
    }, ms);
    return () => window.clearInterval(id);
  }, [
    settings.autoRotate,
    settings.rotationIntervalSec,
    settings.animationType,
    settings.pauseOnHover,
    activeMessages.length,
    paused,
  ]);

  const currentMsg = activeMessages[activeIndex] || activeMessages[0];
  const currentDesktopText = currentMsg
    ? isAr
      ? currentMsg.textAr
      : currentMsg.textEn
    : '';
  const currentMobileText =
    settings.useMobileMessage &&
    (isAr ? settings.mobileMessageAr.trim() : settings.mobileMessageEn.trim())
      ? isAr
        ? settings.mobileMessageAr.trim()
        : settings.mobileMessageEn.trim()
      : currentDesktopText;

  // Typing animation support (P52)
  useEffect(() => {
    const usesTyping =
      settings.animationType === 'typing' || settings.mobileAnimationType === 'typing';
    if (!usesTyping) {
      setTypedChars(200);
      return;
    }
    setTypedChars(0);
    const targetLen = Math.max(currentDesktopText.length, currentMobileText.length, 1);
    const stepMs =
      settings.animationSpeed === 'fast' ? 28 : settings.animationSpeed === 'slow' ? 65 : 42;
    const id = window.setInterval(() => {
      setTypedChars((c) => (c >= targetLen ? targetLen : c + 1));
    }, stepMs);
    return () => window.clearInterval(id);
  }, [
    activeIndex,
    currentDesktopText,
    currentMobileText,
    settings.animationType,
    settings.mobileAnimationType,
    settings.animationSpeed,
  ]);

  const targetCountdownMs = useMemo(() => {
    if (settings.countdownEndDate) {
      const parsed = Date.parse(settings.countdownEndDate);
      if (Number.isFinite(parsed)) return parsed;
    }
    return fallbackTargetMs;
  }, [settings.countdownEndDate, fallbackTargetMs]);

  const countdown = useMemo(
    () => computeCountdownParts(targetCountdownMs, nowMs),
    [targetCountdownMs, nowMs],
  );

  const effectivePhone = (storePhone || settings.contactPhone || '').trim();
  const effectiveEmail = (storeEmail || settings.contactEmail || '').trim();
  const activeQuickLinks = useMemo(
    () => (settings.importantLinks || []).filter((l) => l.active !== false),
    [settings.importantLinks],
  );

  // Visibility gates
  if (!settings.enabled) return null;
  if (!settings.desktopVersion && !settings.mobileVersion) return null;
  if (settings.displayScope === 'home' && !isHomePage) return null;
  if (!isWithinTopBarSchedule(settings)) return null;
  if (dismissed && !forceVisible) return null;

  const deviceVisibilityClass =
    settings.desktopVersion && settings.mobileVersion
      ? 'block'
      : settings.desktopVersion
        ? 'hidden md:block'
        : 'block md:hidden';

  const handleDismiss = () => {
    setDismissed(true);
    dismissTopBarForStore(storeId, settings.rememberCloseChoice, settings.hideDurationDays);
    onDismissChange?.(true);
  };

  const handleNavigate = (url?: string) => {
    const clean = (url || '').trim();
    if (!clean) return;
    if (onActionClick) {
      onActionClick(clean);
      return;
    }
    if (/^https?:\/\//i.test(clean)) {
      window.open(clean, '_blank', 'noopener,noreferrer');
    }
  };

  const promoBackgroundStyle = (): React.CSSProperties => {
    if (settings.designOption === 'option-2-minimal-marquee' && settings.bgType === 'solid') {
      return {
        backgroundColor: settings.bgColor || '#0b0f19',
        color: settings.textColor || '#ffffff',
      };
    }
    switch (settings.bgType) {
      case 'gradient':
        return {
          backgroundImage: `linear-gradient(90deg, ${settings.bgColor} 0%, ${settings.bgGradientEnd || settings.bgColor} 100%)`,
          color: settings.textColor,
        };
      case 'glass':
        return {
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(15, 118, 110, 0.90)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          color: settings.textColor,
        };
      case 'transparent':
        return {
          backgroundColor: isDark ? '#0f172a' : '#f1f5f9',
          color: isDark ? '#f8fafc' : '#0f172a',
          borderBottom: `1px solid ${isDark ? '#1e293b' : '#cbd5e1'}`,
        };
      case 'solid':
      default:
        return {
          backgroundColor: settings.bgColor,
          color: settings.textColor,
        };
    }
  };

  const marqueeDurationSec =
    settings.animationSpeed === 'fast' ? 18 : settings.animationSpeed === 'slow' ? 38 : 26;
  const mobileMarqueeDurationSec =
    settings.mobileAnimationSpeed === 'fast'
      ? 15
      : settings.mobileAnimationSpeed === 'slow'
        ? 32
        : 22;

  const effectiveMobileAnimation: SouqTopBarAnimationType =
    settings.mobileAnimationType === 'inherit'
      ? settings.animationType
      : settings.mobileAnimationType;

  const showLiveCountdown = settings.enableCountdown && !countdown.expired;

  const renderCountdownUnits = (compact = false) => {
    if (!showLiveCountdown) return null;
    const units: Array<{ key: string; val: string; labelAr: string; labelEn: string }> = [];
    if (settings.showDays) {
      units.push({
        key: 'd',
        val: formatTopBarNumerals(countdown.days, useArabicNumerals),
        labelAr: 'ي',
        labelEn: 'd',
      });
    }
    if (settings.showHours) {
      units.push({
        key: 'h',
        val: formatTopBarNumerals(countdown.hours, useArabicNumerals),
        labelAr: 'س',
        labelEn: 'h',
      });
    }
    if (settings.showMinutes) {
      units.push({
        key: 'm',
        val: formatTopBarNumerals(countdown.minutes, useArabicNumerals),
        labelAr: 'د',
        labelEn: 'm',
      });
    }
    if (settings.showSeconds) {
      units.push({
        key: 's',
        val: formatTopBarNumerals(countdown.seconds, useArabicNumerals),
        labelAr: 'ث',
        labelEn: 's',
      });
    }
    if (units.length === 0) return null;

    if (settings.countdownStyle === 'minimal') {
      return (
        <span
          dir="ltr"
          className={`inline-flex items-center gap-1 rounded-full bg-black/20 font-mono font-bold tracking-tight shrink-0 ${
            compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
          }`}
          aria-label={isAr ? 'الوقت المتبقي للعرض' : 'Offer time remaining'}
        >
          <Clock className="w-3 h-3 opacity-85" aria-hidden="true" />
          <span>{units.map((u) => u.val).join(':')}</span>
        </span>
      );
    }

    return (
      <div
        dir="ltr"
        className="inline-flex items-center gap-1 shrink-0"
        aria-label={isAr ? 'الوقت المتبقي للعرض' : 'Offer time remaining'}
      >
        {units.map((u, idx) => (
          <React.Fragment key={u.key}>
            <span
              className={`inline-flex items-center justify-center rounded-md bg-white text-slate-950 font-mono font-extrabold shadow-2xs leading-none ${
                compact
                  ? 'min-w-[22px] h-[22px] px-1 text-[11px]'
                  : 'min-w-[26px] h-[24px] px-1.5 text-xs'
              }`}
            >
              {u.val}
            </span>
            {idx < units.length - 1 && (
              <span className="text-[11px] font-bold opacity-80 select-none">:</span>
            )}
          </React.Fragment>
        ))}
      </div>
    );
  };

  const renderCtaButton = (compact = false) => {
    if (!settings.showButton) return null;
    const label = isAr ? settings.buttonTextAr : settings.buttonTextEn;
    if (!label) return null;

    const sizeCls =
      compact || settings.buttonSize === 'sm'
        ? 'px-2.5 py-1 text-[11px]'
        : 'px-3.5 py-1.5 text-xs';

    const styleCls =
      settings.buttonStyle === 'outline'
        ? 'border border-white/80 text-white hover:bg-white/15'
        : 'bg-white text-slate-950 hover:bg-slate-100 shadow-2xs';

    return (
      <button
        type="button"
        onClick={() => handleNavigate(settings.buttonLink || currentMsg?.linkUrl)}
        className={`inline-flex items-center gap-1 rounded-full font-extrabold transition-all cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${sizeCls} ${styleCls}`}
      >
        <span>{label}</span>
        {isAr ? (
          <ArrowLeft className="w-3 h-3" aria-hidden="true" />
        ) : (
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        )}
      </button>
    );
  };

  const utilityDark = settings.darkTopBar || isDark;
  const utilityBg = utilityDark ? '#0b1120' : '#f8fafc';
  const utilityText = utilityDark ? '#e2e8f0' : '#334155';
  const utilityBorder = utilityDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0';

  const containerWidthCls =
    settings.contentWidth === 'full'
      ? 'w-full px-3 sm:px-6 lg:px-10'
      : 'max-w-7xl mx-auto px-3 sm:px-6 lg:px-8';

  const textAlignmentCls =
    settings.textAlign === 'start'
      ? 'justify-start text-start'
      : settings.textAlign === 'end'
        ? 'justify-end text-end'
        : 'justify-center text-center';

  const socialItems: Array<{ key: 'instagram' | 'x' | 'snapchat' | 'tiktok'; label: string; href: string }> = [
    { key: 'instagram', label: 'Instagram', href: socialUrls?.instagram || '#instagram' },
    { key: 'x', label: 'X', href: socialUrls?.x || '#x' },
    { key: 'snapchat', label: 'Snapchat', href: socialUrls?.snapchat || '#snapchat' },
    { key: 'tiktok', label: 'TikTok', href: socialUrls?.tiktok || '#tiktok' },
  ];

  // ============================================================================
  // OPTION 2: MINIMAL DARK CONTINUOUS MARQUEE BAR (Spec P50 · image33.png)
  // ============================================================================
  if (settings.designOption === 'option-2-minimal-marquee') {
    const repeated = [...activeMessages, ...activeMessages, ...activeMessages, ...activeMessages];
    return (
      <div
        role="region"
        aria-label={isAr ? 'شريط الإعلانات العلوي' : 'Storefront Top Announcement Bar'}
        data-souq-topbar="option-2-minimal-marquee"
        className={`w-full max-w-full overflow-x-clip select-none ${deviceVisibilityClass} ${
          settings.stickyOnScroll ? 'sticky top-0 z-40' : 'relative z-30'
        } ${settings.addTopSpacing ? 'pt-2' : ''} ${settings.customCssClass || ''}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <style>{`
          @keyframes souqTopBarTickerLtr {
            0% { transform: translate3d(0, 0, 0); }
            100% { transform: translate3d(-50%, 0, 0); }
          }
          @media (prefers-reduced-motion: reduce) {
            .souq-topbar-marquee-track { animation: none !important; }
          }
        `}</style>
        <div
          style={promoBackgroundStyle()}
          className="w-full border-b border-white/10 transition-colors"
        >
          <div className={`${containerWidthCls} min-h-[38px] py-1.5 flex items-center justify-between gap-2`}>
            {/* Marquee Viewport */}
            <div className="flex-1 min-w-0 overflow-hidden relative">
              <div
                dir="ltr"
                className="souq-topbar-marquee-track flex items-center gap-8 w-max whitespace-nowrap"
                style={{
                  animation: `souqTopBarTickerLtr ${marqueeDurationSec}s linear infinite`,
                  animationPlayState: paused && settings.pauseOnHover ? 'paused' : 'running',
                  fontSize: `${settings.fontSizePx}px`,
                  fontWeight: Number(settings.fontWeight) || 600,
                  letterSpacing: settings.letterSpacing === 'wide' ? '0.03em' : 'normal',
                }}
              >
                {repeated.map((m, idx) => {
                  const msgLabel = isAr ? m.textAr : m.textEn;
                  return (
                    <span
                      key={`${m.id}-${idx}`}
                      dir={isAr ? 'rtl' : 'ltr'}
                      onClick={() => handleNavigate(m.linkUrl)}
                      className="inline-flex items-center gap-2.5 cursor-pointer hover:opacity-90"
                    >
                      {renderTopBarIcon(m.icon, 'w-3.5 h-3.5 shrink-0', settings.iconColor)}
                      <span>{formatTopBarNumerals(msgLabel, useArabicNumerals)}</span>
                      <span className="opacity-35 text-[10px]" aria-hidden="true">
                        ◆
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Compact End Controls (Language + Mode + Dismiss) */}
            <div className="flex items-center gap-1.5 shrink-0 ps-2 border-s border-white/15">
              {settings.showDarkModeToggle && enableModeSwitch && onToggleDark && (
                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label={isAr ? 'تبديل الوضع الداكن والفاتح' : 'Toggle dark and light mode'}
                  className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                >
                  {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              )}

              {settings.showLanguageSwitcher && onToggleLocale && (
                <button
                  type="button"
                  onClick={onToggleLocale}
                  className="h-7 px-2.5 rounded-lg bg-white/12 hover:bg-white/20 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Globe className="w-3 h-3" aria-hidden="true" />
                  <span>{isAr ? 'تغيير اللغة' : 'Switch Language'}</span>
                </button>
              )}

              {settings.showCloseButton && (
                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label={isAr ? 'إغلاق الشريط العلوي' : 'Close top bar'}
                  className="w-7 h-7 rounded-lg inline-flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // OPTION 1 (SELECTED STRONGEST DEFAULT):
  // INTERACTIVE CONVERSION + COUNTDOWN + UTILITY TOP BAR
  // (Spec P9 Header Top Bar + P16 image8 + P51–P54 image34)
  // ============================================================================
  const desktopDisplayText =
    settings.animationType === 'typing'
      ? currentDesktopText.slice(0, typedChars)
      : currentDesktopText;
  const mobileDisplayText =
    effectiveMobileAnimation === 'typing'
      ? currentMobileText.slice(0, typedChars)
      : currentMobileText;

  const badgeText = currentMsg ? (isAr ? currentMsg.badgeAr : currentMsg.badgeEn) : '';

  return (
    <div
      role="region"
      aria-label={isAr ? 'الشريط العلوي للمتجر والعروض' : 'Storefront Utility and Promotional Top Bar'}
      data-souq-topbar="option-1-conversion-utility"
      className={`w-full max-w-full overflow-x-clip ${deviceVisibilityClass} ${
        settings.stickyOnScroll ? 'sticky top-0 z-40 shadow-xs' : 'relative z-30'
      } ${settings.addTopSpacing ? 'pt-2' : ''} ${settings.customCssClass || ''}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <style>{`
        @keyframes souqTopBarFadeSlide {
          0% { opacity: 0; transform: translateY(4px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes souqTopBarSlideX {
          0% { opacity: 0; transform: translateX(12px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes souqTopBarTickerOpt1 {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .souq-topbar-anim { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* 1. STORE UTILITY TOP STRIP (P9 Header Options + image8.jpeg) */}
      {settings.showUtilityBar && (
        <div
          style={{
            backgroundColor: utilityBg,
            color: utilityText,
            borderBottom: `1px solid ${utilityBorder}`,
          }}
          className="w-full text-xs transition-colors"
        >
          {/* Desktop & Tablet Utility Strip (>=768px) */}
          <div className={`hidden md:flex ${containerWidthCls} min-h-[34px] py-1 items-center justify-between gap-4`}>
            {/* Start: Customer Service Contact + Social Links */}
            <div className="flex items-center gap-4 min-w-0">
              {settings.showContactInfo && effectivePhone && (
                <a
                  href={`tel:${effectivePhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 opacity-85 hover:opacity-100 transition-opacity whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
                  <span dir="ltr" className="font-medium">
                    {formatTopBarNumerals(effectivePhone, useArabicNumerals)}
                  </span>
                </a>
              )}

              {settings.showContactInfo && effectiveEmail && (
                <a
                  href={`mailto:${effectiveEmail}`}
                  className="hidden lg:inline-flex items-center gap-1.5 opacity-85 hover:opacity-100 transition-opacity truncate max-w-[230px]"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
                  <span dir="ltr" className="truncate">
                    {effectiveEmail}
                  </span>
                </a>
              )}

              {!settings.hideSocialLinks && (
                <div className="flex items-center gap-2 ps-2 border-s border-current/15">
                  {socialItems.map((soc) => (
                    <a
                      key={soc.key}
                      href={soc.href}
                      onClick={(e) => {
                        if (soc.href.startsWith('#')) {
                          e.preventDefault();
                          handleNavigate(soc.href);
                        }
                      }}
                      aria-label={soc.label}
                      className="w-6 h-6 rounded-full inline-flex items-center justify-center opacity-75 hover:opacity-100 hover:bg-current/10 transition-all"
                    >
                      <SocialGlyph network={soc.key} className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* End: Quick Important Links + Currency + Dark Mode + Language Switch */}
            <div className="flex items-center gap-3 shrink-0">
              {!settings.hideImportantLinks && activeQuickLinks.length > 0 && (
                <nav
                  aria-label={isAr ? 'روابط سريعة' : 'Quick store links'}
                  className="flex items-center gap-3 pe-3 border-e border-current/15"
                >
                  {activeQuickLinks.map((lnk) => (
                    <a
                      key={lnk.id}
                      href={lnk.url}
                      onClick={(e) => {
                        if (lnk.url.startsWith('#')) {
                          e.preventDefault();
                          handleNavigate(lnk.url);
                        }
                      }}
                      className="opacity-80 hover:opacity-100 hover:underline underline-offset-4 transition-opacity whitespace-nowrap font-medium"
                    >
                      {isAr ? lnk.labelAr : lnk.labelEn}
                    </a>
                  ))}
                </nav>
              )}

              {settings.showCurrencyBadge && (
                <span className="px-2 py-0.5 rounded-md border border-current/15 text-[11px] font-bold opacity-90 whitespace-nowrap">
                  {isAr ? 'ر.س' : 'SAR'}
                </span>
              )}

              {settings.showDarkModeToggle && enableModeSwitch && onToggleDark && (
                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label={isAr ? 'تبديل المظهر الداكن والفاتح' : 'Toggle dark and light mode'}
                  className="w-7 h-7 rounded-lg border border-current/15 inline-flex items-center justify-center hover:bg-current/10 transition-colors cursor-pointer"
                >
                  {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              )}

              {settings.showLanguageSwitcher && onToggleLocale && (
                <button
                  type="button"
                  onClick={onToggleLocale}
                  className="h-7 px-2.5 rounded-lg border border-current/20 hover:bg-current/10 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isAr ? 'تغيير اللغة' : 'Switch Language'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Dedicated Mobile Utility Strip (<768px) — Touch-friendly, zero overflow */}
          <div className="md:hidden px-3 py-1.5 space-y-1.5">
            <div className="min-h-[30px] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {settings.showContactInfo && effectivePhone && (
                  <a
                    href={`tel:${effectivePhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-90 truncate"
                  >
                    <Phone className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span dir="ltr" className="truncate">
                      {formatTopBarNumerals(effectivePhone, useArabicNumerals)}
                    </span>
                  </a>
                )}

                {(!settings.hideImportantLinks || !settings.hideSocialLinks) && (
                  <button
                    type="button"
                    onClick={() => setMobileLinksOpen((o) => !o)}
                    aria-expanded={mobileLinksOpen}
                    className="h-7 px-2 rounded-lg border border-current/15 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <span>{isAr ? 'روابط' : 'Links'}</span>
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${mobileLinksOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {settings.showCurrencyBadge && (
                  <span className="px-1.5 py-0.5 rounded border border-current/15 text-[10px] font-bold">
                    {isAr ? 'ر.س' : 'SAR'}
                  </span>
                )}

                {settings.showDarkModeToggle && enableModeSwitch && onToggleDark && (
                  <button
                    type="button"
                    onClick={onToggleDark}
                    aria-label={isAr ? 'تبديل المظهر' : 'Toggle mode'}
                    className="w-8 h-8 rounded-lg border border-current/15 inline-flex items-center justify-center cursor-pointer"
                  >
                    {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  </button>
                )}

                {settings.showLanguageSwitcher && onToggleLocale && (
                  <button
                    type="button"
                    onClick={onToggleLocale}
                    className="h-8 px-2.5 rounded-lg border border-current/20 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Globe className="w-3 h-3" aria-hidden="true" />
                    <span>{isAr ? 'اللغة' : 'Lang'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Mobile Quick Links & Social Tray */}
            {mobileLinksOpen && (
              <div
                className="pt-1.5 pb-1 border-t border-current/15 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                {!settings.hideImportantLinks && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {activeQuickLinks.map((lnk) => (
                      <a
                        key={lnk.id}
                        href={lnk.url}
                        onClick={(e) => {
                          if (lnk.url.startsWith('#')) {
                            e.preventDefault();
                            handleNavigate(lnk.url);
                          }
                          setMobileLinksOpen(false);
                        }}
                        className="font-medium underline-offset-2 hover:underline"
                      >
                        {isAr ? lnk.labelAr : lnk.labelEn}
                      </a>
                    ))}
                  </div>
                )}

                {!settings.hideSocialLinks && (
                  <div className="flex items-center gap-1.5">
                    {socialItems.map((soc) => (
                      <a
                        key={soc.key}
                        href={soc.href}
                        onClick={(e) => {
                          if (soc.href.startsWith('#')) {
                            e.preventDefault();
                            handleNavigate(soc.href);
                          }
                        }}
                        aria-label={soc.label}
                        className="w-7 h-7 rounded-full border border-current/15 inline-flex items-center justify-center"
                      >
                        <SocialGlyph network={soc.key} className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. PROMOTIONAL CONVERSION & COUNTDOWN BAR (Spec P50–P54 · image34.png) */}
      <div style={promoBackgroundStyle()} className="w-full transition-colors">
        {/* DESKTOP & TABLET PROMO BAR (>=768px) */}
        <div
          className={`hidden md:flex ${containerWidthCls} min-h-[44px] py-1.5 items-center justify-between gap-4`}
          style={{
            fontSize: `${settings.fontSizePx}px`,
            fontWeight: Number(settings.fontWeight) || 600,
            letterSpacing: settings.letterSpacing === 'wide' ? '0.025em' : 'normal',
          }}
        >
          {/* Optional Prev/Next Message Controls when multiple messages exist */}
          {activeMessages.length > 1 && settings.animationType !== 'marquee' ? (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((p) => (p - 1 + activeMessages.length) % activeMessages.length)
                }
                aria-label={isAr ? 'الإعلان السابق' : 'Previous announcement'}
                className="w-6 h-6 rounded-full hover:bg-white/15 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {isAr ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((p) => (p + 1) % activeMessages.length)}
                aria-label={isAr ? 'الإعلان التالي' : 'Next announcement'}
                className="w-6 h-6 rounded-full hover:bg-white/15 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {isAr ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          ) : (
            <div className="hidden lg:block w-8 shrink-0" aria-hidden="true" />
          )}

          {/* Center / Primary Message Area */}
          {settings.animationType === 'marquee' ? (
            <div className="flex-1 min-w-0 overflow-hidden">
              <div
                dir="ltr"
                className="souq-topbar-anim flex items-center gap-10 w-max whitespace-nowrap"
                style={{
                  animation: `souqTopBarTickerOpt1 ${marqueeDurationSec}s linear infinite`,
                  animationPlayState: paused && settings.pauseOnHover ? 'paused' : 'running',
                }}
              >
                {[...activeMessages, ...activeMessages, ...activeMessages].map((m, idx) => (
                  <span
                    key={`${m.id}-${idx}`}
                    dir={isAr ? 'rtl' : 'ltr'}
                    onClick={() => handleNavigate(m.linkUrl)}
                    className="inline-flex items-center gap-2 cursor-pointer"
                  >
                    {renderTopBarIcon(m.icon, 'w-4 h-4 shrink-0', settings.iconColor)}
                    <span>{formatTopBarNumerals(isAr ? m.textAr : m.textEn, useArabicNumerals)}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div
              key={`${currentMsg?.id}-${activeIndex}`}
              className={`souq-topbar-anim flex-1 min-w-0 flex items-center gap-2.5 ${textAlignmentCls}`}
              style={{
                animation:
                  settings.animationType === 'slide-left' || settings.animationType === 'slide-right'
                    ? 'souqTopBarSlideX 280ms ease-out'
                    : 'souqTopBarFadeSlide 260ms ease-out',
              }}
            >
              {currentMsg &&
                renderTopBarIcon(currentMsg.icon, 'w-4 h-4 shrink-0', settings.iconColor)}

              {settings.showBadge && badgeText && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-extrabold tracking-wide shrink-0">
                  {badgeText}
                </span>
              )}

              <button
                type="button"
                onClick={() => handleNavigate(currentMsg?.linkUrl)}
                className="truncate cursor-pointer hover:underline underline-offset-4"
              >
                {formatTopBarNumerals(desktopDisplayText, useArabicNumerals)}
              </button>
            </div>
          )}

          {/* End: Countdown + CTA Pill + Close Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            {renderCountdownUnits(false)}
            {renderCtaButton(false)}

            {settings.showCloseButton && (
              <button
                type="button"
                onClick={handleDismiss}
                aria-label={isAr ? 'إغلاق شريط العروض' : 'Dismiss promotional bar'}
                className="w-7 h-7 rounded-full hover:bg-white/15 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* DEDICATED MOBILE PROMO BAR (<768px) — Separate size, message & zero-overflow layout */}
        <div
          className="md:hidden px-3 py-2 space-y-1.5"
          style={{
            fontSize: `${settings.mobileFontSizePx}px`,
            fontWeight: Number(settings.fontWeight) || 600,
          }}
        >
          <div className="flex items-center justify-between gap-2 min-w-0">
            {effectiveMobileAnimation === 'marquee' ? (
              <div className="flex-1 min-w-0 overflow-hidden">
                <div
                  dir="ltr"
                  className="souq-topbar-anim flex items-center gap-6 w-max whitespace-nowrap"
                  style={{
                    animation: `souqTopBarTickerOpt1 ${mobileMarqueeDurationSec}s linear infinite`,
                  }}
                >
                  {[0, 1, 2].map((rep) => (
                    <span
                      key={rep}
                      dir={isAr ? 'rtl' : 'ltr'}
                      className="inline-flex items-center gap-1.5"
                    >
                      {currentMsg &&
                        renderTopBarIcon(currentMsg.icon, 'w-3.5 h-3.5 shrink-0', settings.iconColor)}
                      <span>{formatTopBarNumerals(mobileDisplayText, useArabicNumerals)}</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate(currentMsg?.linkUrl)}
                className="flex-1 min-w-0 flex items-center gap-2 text-start cursor-pointer"
              >
                {currentMsg &&
                  renderTopBarIcon(currentMsg.icon, 'w-4 h-4 shrink-0', settings.iconColor)}
                <span className="line-clamp-2 leading-snug">
                  {formatTopBarNumerals(mobileDisplayText, useArabicNumerals)}
                </span>
              </button>
            )}

            {settings.showCloseButton && (
              <button
                type="button"
                onClick={handleDismiss}
                aria-label={isAr ? 'إغلاق الشريط العلوي' : 'Close top bar'}
                className="w-8 h-8 rounded-lg hover:bg-white/15 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {(showLiveCountdown || settings.showButton) && (
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                {settings.showBadge && badgeText && (
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold truncate max-w-[130px]">
                    {badgeText}
                  </span>
                )}
                {renderCountdownUnits(true)}
              </div>
              {renderCtaButton(true)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
