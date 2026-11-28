import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useTenant } from '../../../context/TenantContext';
import { isSouqCommonTenant } from '../../souqCommon/isSouqCommonTenant';
import { readAllThemeSettings, type StoreStatisticItem } from '../../settings/themeSettingsStore';
import { Users, Sparkles, Award, Headphones, PackageCheck, Star, ShieldCheck, Package, ShoppingCart, Store, type LucideIcon } from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Users,
  Sparkles,
  Award,
  Headphones,
  PackageCheck,
  Star,
  ShieldCheck,
  Package,
  ShoppingCart,
  Store,
};

function parseStatNumber(raw: string): number | null {
  const cleaned = String(raw || '').replace(/[^\d.]/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export interface MetricsSectionProps {
  /** Page-builder / published block settings — wins over theme statistics when items present */
  settings?: Record<string, any> | null;
}

export const MetricsSection: React.FC<MetricsSectionProps> = ({ settings }) => {
  const { language } = useApp();
  const { activeStore } = useTenant();
  const isAr = language === 'ar';
  const isSouq =
    isSouqCommonTenant(activeStore) ||
    (activeStore?.id && activeStore.id !== 'store-1' && activeStore.id !== 'store-coffee');

  const [tick, setTick] = useState(0);
  useEffect(() => {
    const sync = () => setTick((t) => t + 1);
    window.addEventListener('unityteck-theme-settings', sync);
    return () => window.removeEventListener('unityteck-theme-settings', sync);
  }, []);

  const items: StoreStatisticItem[] = useMemo(() => {
    const fromBlock = Array.isArray(settings?.items) ? (settings!.items as StoreStatisticItem[]) : [];
    if (fromBlock.length > 0) {
      return fromBlock.filter((it) => String(it?.number || '').trim() || String(it?.label || '').trim());
    }
    if (!activeStore?.id) return [];
    try {
      const cfg = readAllThemeSettings(activeStore.id, activeStore);
      if (cfg.statistics?.enabled === false) return [];
      const list = Array.isArray(cfg.statistics?.items) ? cfg.statistics.items : [];
      return list.filter((it) => String(it?.number || '').trim() || String(it?.label || '').trim());
    } catch {
      return [];
    }
  }, [activeStore, settings, tick]);

  const [hasAnimated, setHasAnimated] = useState(false);
  const [displayNums, setDisplayNums] = useState<number[]>([]);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHasAnimated(false);
    setDisplayNums(items.map(() => 0));
  }, [items]);

  useEffect(() => {
    if (!items.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || hasAnimated) return;
        setHasAnimated(true);
        const targets = items.map((it) => parseStatNumber(it.number));
        const duration = 1600;
        const frameDuration = 1000 / 60;
        const totalFrames = Math.max(1, Math.round(duration / frameDuration));
        let frame = 0;
        const timer = window.setInterval(() => {
          frame++;
          const progress = Math.min(1, frame / totalFrames);
          const easeOut = 1 - Math.pow(1 - progress, 3);
          setDisplayNums(
            targets.map((t) => (t == null ? 0 : Math.floor(easeOut * t))),
          );
          if (frame >= totalFrames) clearInterval(timer);
        }, frameDuration);
      },
      { threshold: 0.2 },
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [items, hasAnimated]);

  if (!items.length) return null;

  const containerBg = isSouq
    ? 'bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] text-white p-8 sm:p-12 shadow-2xl border border-slate-700/60'
    : 'bg-gradient-to-br from-[#0c2116] via-[#143522] to-[#0c2116] text-white p-8 sm:p-12 shadow-2xl border border-[#e6ca98]/30';
  const iconHaloStyle = isSouq
    ? 'bg-teal-500/20 border-teal-500/40 text-teal-300 group-hover:bg-teal-500/30'
    : 'bg-[#e6ca98]/15 border-[#e6ca98]/40 text-[#e6ca98] group-hover:bg-[#e6ca98]/25';
  const valueTextStyle = isSouq ? 'text-teal-400' : 'text-[#e6ca98]';

  return (
    <section ref={sectionRef} className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto" data-metrics-dynamic="1">
      <div className={`relative rounded-3xl overflow-hidden ${containerBg}`}>
        <div
          className={`absolute top-0 right-0 w-80 h-80 bg-radial ${isSouq ? 'from-teal-500/10' : 'from-[#e6ca98]/15'} via-transparent to-transparent rounded-full -mr-32 -mt-32 pointer-events-none`}
        />
        <div
          className={`relative z-10 grid gap-6 sm:gap-8 text-center divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse ${isSouq ? 'divide-slate-700/50' : 'divide-[#e6ca98]/20'}`}
          style={{
            gridTemplateColumns: `repeat(${Math.min(items.length, 4)}, minmax(0, 1fr))`,
          }}
        >
          {items.map((stat, idx) => {
            const Icon = ICON_MAP[String(stat.icon || 'Users')] || Users;
            const target = parseStatNumber(stat.number);
            const raw = String(stat.number || '').trim();
            const prefix = raw.startsWith('+') ? '+' : '';
            const suffix = raw.replace(/^[+\d.\s,]+/, '').trim();
            const value =
              target == null
                ? raw || '—'
                : `${prefix}${(displayNums[idx] ?? 0).toLocaleString()}${suffix ? ` ${suffix}` : ''}`;
            const label = isAr
              ? String((stat as any).labelAr || stat.label || '').trim()
              : String((stat as any).labelEn || stat.label || '').trim();
            const sub = isAr
              ? String((stat as any).descriptionAr || stat.description || '').trim()
              : String((stat as any).descriptionEn || stat.description || '').trim();
            return (
              <div key={stat.id || idx} className="pt-6 sm:pt-0 px-2 sm:px-4 flex flex-col items-center justify-center group">
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center mb-3 shadow-inner group-hover:scale-110 transition-all duration-300 ${iconHaloStyle}`}
                >
                  <Icon className="w-6 h-6 sm:w-7 sm:h-7 stroke-[1.8]" />
                </div>
                <span className={`text-3xl sm:text-4xl md:text-5xl font-extrabold font-serif tracking-tight block drop-shadow-md ${valueTextStyle}`}>
                  {value}
                </span>
                {label ? (
                  <p className="text-sm sm:text-base font-bold text-[#FAF9F5] mt-2 font-sans">{label}</p>
                ) : null}
                {sub ? (
                  <p className="text-xs text-slate-300 mt-1 font-light max-w-[200px] leading-relaxed">{sub}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
