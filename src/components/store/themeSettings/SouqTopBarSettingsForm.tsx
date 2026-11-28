import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Eye,
  Layout,
  Megaphone,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePrefs } from '../../../i18n/PrefsContext';
import {
  DEFAULT_SOUQ_TOP_BAR_SETTINGS,
  restoreDismissedTopBarForStore,
  type SouqTopBarAnimationType,
  type SouqTopBarBgType,
  type SouqTopBarDesignOption,
  type SouqTopBarIconName,
  type SouqTopBarLinkType,
  type SouqTopBarMessage,
  type SouqTopBarSettings,
} from '../../../themes/souqCommon/topBarConfig';
import { SouqTopBar } from '../../../themes/souqCommon/components/SouqTopBar';

interface SouqTopBarSettingsFormProps {
  storeId: string;
  value: SouqTopBarSettings;
  onChange: (next: SouqTopBarSettings) => void;
  onSave: () => Promise<void> | void;
  saving?: boolean;
  savedOk?: boolean;
}

const ICON_OPTIONS: Array<{ value: SouqTopBarIconName; labelEn: string; labelAr: string }> = [
  { value: 'Truck', labelEn: 'Shipping Truck', labelAr: 'أيقونة الشحن' },
  { value: 'Gift', labelEn: 'Gift Offer', labelAr: 'أيقونة الهدية' },
  { value: 'Percent', labelEn: 'Discount Badge', labelAr: 'أيقونة الخصم' },
  { value: 'ShieldCheck', labelEn: 'Trust Shield', labelAr: 'أيقونة الضمان' },
  { value: 'Tag', labelEn: 'Promo Tag', labelAr: 'أيقونة العرض' },
  { value: 'Sparkles', labelEn: 'Highlight Sparkles', labelAr: 'أيقونة التمييز' },
];

const LINK_TYPE_OPTIONS: Array<{ value: SouqTopBarLinkType; labelEn: string; labelAr: string }> = [
  { value: 'Discount Page', labelEn: 'Discounts Page', labelAr: 'صفحة التخفيضات' },
  { value: 'Category', labelEn: 'Category', labelAr: 'تصنيف منتجات' },
  { value: 'Product', labelEn: 'Product', labelAr: 'منتج محدد' },
  { value: 'Brand', labelEn: 'Brand', labelAr: 'علامة تجارية' },
  { value: 'Landing Page', labelEn: 'Landing Page', labelAr: 'صفحة هبوط' },
  { value: 'Blog', labelEn: 'Blog', labelAr: 'المدونة' },
  { value: 'Article', labelEn: 'Article', labelAr: 'مقال' },
  { value: 'External Link', labelEn: 'External Link', labelAr: 'رابط خارجي' },
];

const ANIMATION_OPTIONS: Array<{
  value: SouqTopBarAnimationType;
  labelEn: string;
  labelAr: string;
}> = [
  { value: 'rotate-fade', labelEn: 'Fade In / Out', labelAr: 'تلاشي ناعم متبدل' },
  { value: 'slide-right', labelEn: 'Slide From Right', labelAr: 'انزلاق من اليمين' },
  { value: 'slide-left', labelEn: 'Slide From Left', labelAr: 'انزلاق من اليسار' },
  { value: 'marquee', labelEn: 'Continuous Marquee', labelAr: 'شريط متحرك مستمر' },
  { value: 'typing', labelEn: 'Typing Effect', labelAr: 'تأثير الكتابة الحية' },
];

export const SouqTopBarSettingsForm: React.FC<SouqTopBarSettingsFormProps> = ({
  storeId,
  value,
  onChange,
  onSave,
  saving = false,
  savedOk = false,
}) => {
  const { locale, setLocale } = usePrefs();
  const isAr = locale === 'ar';
  const [previewDark, setPreviewDark] = useState(false);

  const update = <K extends keyof SouqTopBarSettings>(
    key: K,
    nextVal: SouqTopBarSettings[K],
  ) => {
    onChange({ ...value, [key]: nextVal });
  };

  const updateMessage = (idx: number, patch: Partial<SouqTopBarMessage>) => {
    const next = value.messages.map((m, i) => (i === idx ? { ...m, ...patch } : m));
    update('messages', next);
  };

  const addMessage = () => {
    const newMsg: SouqTopBarMessage = {
      id: `tb-msg-${Date.now()}`,
      icon: 'Percent',
      badgeAr: 'جديد',
      badgeEn: 'New',
      textAr: 'تسوق أحدث المنتجات المختارة مع توصيل سريع لكافة المدن',
      textEn: 'Explore newly arrived essentials with fast nationwide delivery',
      linkType: 'Discount Page',
      linkUrl: '#offers',
      active: true,
    };
    update('messages', [...value.messages, newMsg]);
  };

  const removeMessage = (idx: number) => {
    if (value.messages.length <= 1) return;
    update(
      'messages',
      value.messages.filter((_, i) => i !== idx),
    );
  };

  const SwitchToggle = ({
    checked,
    onToggle,
    label,
    hint,
  }: {
    checked: boolean;
    onToggle: () => void;
    label: string;
    hint?: string;
  }) => (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <span className="text-xs font-bold block">{label}</span>
        {hint && (
          <span className="text-[11px] block" style={{ color: 'var(--muted)' }}>
            {hint}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onToggle}
        className={`w-10 h-5.5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors shrink-0 ${
          checked ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
        }`}
      >
        <span className="bg-white w-4 h-4 rounded-full shadow-2xs" />
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* LIVE INTERACTIVE TOP BAR PREVIEW */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
          style={{ borderColor: 'var(--border)', background: 'var(--hover-bg)' }}
        >
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-black">
              {isAr ? 'معاينة حية للشريط العلوي (المرحلة ١)' : 'Live Top Bar Preview (Phase 1)'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              restoreDismissedTopBarForStore(storeId);
            }}
            className="px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer hover:opacity-85"
            style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
          >
            {isAr ? 'إعادة إظهار في المتصفح إذا أُغلق' : 'Reset Dismissed State'}
          </button>
        </div>

        <div className="p-0">
          <SouqTopBar
            storeId={storeId}
            settings={{ ...value, stickyOnScroll: false }}
            locale={isAr ? 'ar' : 'en'}
            onToggleLocale={() => setLocale(isAr ? 'en' : 'ar')}
            isDark={previewDark}
            onToggleDark={() => setPreviewDark((d) => !d)}
            forceVisible
          />
        </div>
      </div>

      {/* DESIGN OPTION SELECTOR (Option 1 vs Option 2) */}
      <div
        className="rounded-2xl border p-5 space-y-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
          <Layout className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-black">
            {isAr ? 'اختيار تصميم الشريط العلوي (أفضل خيارين)' : 'Top Bar Design Selection (Top 2 Options)'}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              {
                id: 'option-1-conversion-utility' as SouqTopBarDesignOption,
                badgeAr: 'الخيار الأقوى والمعتمد',
                badgeEn: 'Recommended Strongest',
                titleAr: 'الخيار ١: شريط العروض والعد التنازلي والخدمات المتكامل',
                titleEn: 'Option 1: Interactive Promo, Countdown & Utility Top Bar',
                descAr:
                  'يجمع بين الرسائل الترويجية، مؤقت العد التنازلي الحي، زر الشراء السريع، وشريط خدمات المتجر (الهاتف، الروابط السريعة، اللغة، والوضع الداكن).',
                descEn:
                  'Combines rotating promo messages, live countdown boxes, CTA pill, and store utility strip (contact, quick links, language & dark mode).',
              },
              {
                id: 'option-2-minimal-marquee' as SouqTopBarDesignOption,
                badgeAr: 'خيار بديل مختصر',
                badgeEn: 'Minimal Alternative',
                titleAr: 'الخيار ٢: الشريط الداكن المتحرك المستمر',
                titleEn: 'Option 2: Minimal Dark Continuous Marquee Bar',
                descAr:
                  'شريط علوي داكن نحيف في صف واحد يعرض الرسائل الترويجية بحركة انسيابية مستمرة تتوقف عند التمرير مع أزرار اللغة والمظهر.',
                descEn:
                  'Single-row sleek dark ticker continuously scrolling announcements with pause-on-hover and compact language/theme controls.',
              },
            ] as const
          ).map((opt) => {
            const selected = value.designOption === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => update('designOption', opt.id)}
                className="text-start rounded-2xl border-2 p-4 space-y-2 cursor-pointer transition-all"
                style={{
                  borderColor: selected ? '#0f766e' : 'var(--border)',
                  background: selected ? 'var(--hover-bg)' : 'var(--surface)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600/15 text-emerald-700">
                    {isAr ? opt.badgeAr : opt.badgeEn}
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                      selected ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                  </span>
                </div>
                <p className="text-sm font-black">{isAr ? opt.titleAr : opt.titleEn}</p>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                  {isAr ? opt.descAr : opt.descEn}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN SETTINGS GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 7 Cols: Messages + Utility Links */}
        <div className="xl:col-span-7 space-y-6">
          {/* Promotional Messages Repeater */}
          <div
            className="rounded-2xl border p-5 space-y-4"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-black">
                  {isAr ? 'رسائل الشريط الإعلاني المتعددة' : 'Promotional Messages & Links'}
                </h3>
              </div>
              <button
                type="button"
                onClick={addMessage}
                className="px-3 py-1.5 rounded-xl border text-xs font-bold text-emerald-600 inline-flex items-center gap-1 cursor-pointer hover:bg-emerald-50"
                style={{ borderColor: 'var(--border)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إضافة رسالة' : 'Add Message'}</span>
              </button>
            </div>

            <div className="space-y-4">
              {value.messages.map((msg, idx) => (
                <div
                  key={msg.id}
                  className="rounded-xl border p-3.5 space-y-3"
                  style={{ borderColor: 'var(--border)', background: 'var(--hover-bg)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black">
                      {isAr ? `الرسالة #${idx + 1}` : `Message #${idx + 1}`}
                    </span>
                    <div className="flex items-center gap-2">
                      <SwitchToggle
                        checked={msg.active}
                        onToggle={() => updateMessage(idx, { active: !msg.active })}
                        label={isAr ? 'نشطة' : 'Active'}
                      />
                      {value.messages.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMessage(idx)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                          aria-label={isAr ? 'حذف الرسالة' : 'Delete message'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold block mb-1">
                        {isAr ? 'النص بالعربية' : 'Arabic Announcement Text'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        maxLength={120}
                        value={msg.textAr}
                        onChange={(e) => updateMessage(idx, { textAr: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
                        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold block mb-1">
                        {isAr ? 'النص بالإنجليزية' : 'English Announcement Text'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={120}
                        value={msg.textEn}
                        onChange={(e) => updateMessage(idx, { textEn: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
                        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="text-[11px] font-bold block mb-1">
                        {isAr ? 'الأيقونة' : 'Icon'}
                      </label>
                      <select
                        value={msg.icon}
                        onChange={(e) =>
                          updateMessage(idx, { icon: e.target.value as SouqTopBarIconName })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer"
                        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                      >
                        {ICON_OPTIONS.map((ic) => (
                          <option key={ic.value} value={ic.value}>
                            {isAr ? ic.labelAr : ic.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold block mb-1">
                        {isAr ? 'شارة (عربي)' : 'Badge (AR)'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={msg.badgeAr}
                        onChange={(e) => updateMessage(idx, { badgeAr: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none"
                        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold block mb-1">
                        {isAr ? 'شارة (إنجليزي)' : 'Badge (EN)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={msg.badgeEn}
                        onChange={(e) => updateMessage(idx, { badgeEn: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none"
                        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold block mb-1">
                        {isAr ? 'وجهة الرابط' : 'Link Target'}
                      </label>
                      <select
                        value={msg.linkType}
                        onChange={(e) =>
                          updateMessage(idx, { linkType: e.target.value as SouqTopBarLinkType })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer"
                        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                      >
                        {LINK_TYPE_OPTIONS.map((lt) => (
                          <option key={lt.value} value={lt.value}>
                            {isAr ? lt.labelAr : lt.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Store Utility Strip & Mobile Settings */}
          <div
            className="rounded-2xl border p-5 space-y-4"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <Smartphone className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-black">
                {isAr
                  ? 'شريط الخدمات العلوي وإعدادات الجوال المستقلة'
                  : 'Utility Strip & Dedicated Mobile Settings'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
              <SwitchToggle
                checked={value.showUtilityBar}
                onToggle={() => update('showUtilityBar', !value.showUtilityBar)}
                label={isAr ? 'إظهار شريط الخدمات العلوي' : 'Show Utility Top Strip'}
                hint={isAr ? 'التواصل والروابط واللغة والعملة' : 'Contact, links, language & currency'}
              />
              <SwitchToggle
                checked={value.darkTopBar}
                onToggle={() => update('darkTopBar', !value.darkTopBar)}
                label={isAr ? 'تفعيل الشريط العلوي الداكن' : 'Enable Dark Utility Bar'}
              />
              <SwitchToggle
                checked={!value.hideImportantLinks}
                onToggle={() => update('hideImportantLinks', !value.hideImportantLinks)}
                label={isAr ? 'إظهار الروابط المهمة' : 'Show Important Quick Links'}
              />
              <SwitchToggle
                checked={!value.hideSocialLinks}
                onToggle={() => update('hideSocialLinks', !value.hideSocialLinks)}
                label={isAr ? 'إظهار أيقونات التواصل الاجتماعي' : 'Show Social Media Icons'}
              />
              <SwitchToggle
                checked={value.showLanguageSwitcher}
                onToggle={() => update('showLanguageSwitcher', !value.showLanguageSwitcher)}
                label={isAr ? 'إظهار مبدل اللغة' : 'Show Language Switcher'}
              />
              <SwitchToggle
                checked={value.showDarkModeToggle}
                onToggle={() => update('showDarkModeToggle', !value.showDarkModeToggle)}
                label={isAr ? 'إظهار زر الوضع الداكن' : 'Show Dark/Light Toggle'}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
              <div>
                <label className="text-[11px] font-bold block mb-1">
                  {isAr ? 'رقم خدمة العملاء في الشريط العلوي' : 'Top Bar Support Phone'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={value.contactPhone}
                  onChange={(e) => update('contactPhone', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
                  style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold block mb-1">
                  {isAr ? 'البريد التواصلي في الشريط العلوي' : 'Top Bar Support Email'}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={value.contactEmail}
                  onChange={(e) => update('contactEmail', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
                  style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                />
              </div>
            </div>

            {/* Mobile Specific Controls */}
            <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--border)' }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SwitchToggle
                  checked={value.desktopVersion}
                  onToggle={() => update('desktopVersion', !value.desktopVersion)}
                  label={isAr ? 'إظهار على سطح المكتب' : 'Show on Desktop'}
                />
                <SwitchToggle
                  checked={value.mobileVersion}
                  onToggle={() => update('mobileVersion', !value.mobileVersion)}
                  label={isAr ? 'إظهار على الجوال' : 'Show on Mobile'}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold block mb-1">
                    {isAr
                      ? `حجم خط الجوال (${value.mobileFontSizePx}px)`
                      : `Mobile Text Size (${value.mobileFontSizePx}px)`}
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={15}
                    value={value.mobileFontSizePx}
                    onChange={(e) => update('mobileFontSizePx', Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold block mb-1">
                    {isAr ? 'حركة الجوال المستقلة' : 'Mobile Animation Override'}
                  </label>
                  <select
                    value={value.mobileAnimationType}
                    onChange={(e) =>
                      update(
                        'mobileAnimationType',
                        e.target.value as 'inherit' | SouqTopBarAnimationType,
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none cursor-pointer"
                    style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                  >
                    <option value="inherit">
                      {isAr ? 'نفس حركة سطح المكتب' : 'Match Desktop Animation'}
                    </option>
                    {ANIMATION_OPTIONS.map((an) => (
                      <option key={an.value} value={an.value}>
                        {isAr ? an.labelAr : an.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <SwitchToggle
                checked={value.useMobileMessage}
                onToggle={() => update('useMobileMessage', !value.useMobileMessage)}
                label={isAr ? 'رسالة مخصصة مختصرة للجوال' : 'Use Dedicated Short Mobile Message'}
              />

              {value.useMobileMessage && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    dir="rtl"
                    value={value.mobileMessageAr}
                    onChange={(e) => update('mobileMessageAr', e.target.value)}
                    placeholder={isAr ? 'رسالة الجوال بالعربية' : 'Mobile Arabic text'}
                    className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
                    style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={value.mobileMessageEn}
                    onChange={(e) => update('mobileMessageEn', e.target.value)}
                    placeholder={isAr ? 'رسالة الجوال بالإنجليزية' : 'Mobile English text'}
                    className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
                    style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Appearance, Motion, Countdown, CTA & Scheduling */}
        <div className="xl:col-span-5 space-y-6">
          {/* Colors & Motion */}
          <div
            className="rounded-2xl border p-5 space-y-4"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-black">
                {isAr ? 'الألوان والحركة والتثبيت' : 'Appearance, Animation & Sticky'}
              </h3>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { id: 'solid', ar: 'ثابت', en: 'Solid' },
                  { id: 'gradient', ar: 'متدرج', en: 'Gradient' },
                  { id: 'glass', ar: 'زجاجي', en: 'Glass' },
                  { id: 'transparent', ar: 'شفاف', en: 'Minimal' },
                ] as Array<{ id: SouqTopBarBgType; ar: string; en: string }>
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => update('bgType', bg.id)}
                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    value.bgType === bg.id
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : ''
                  }`}
                  style={value.bgType !== bg.id ? { borderColor: 'var(--border)' } : undefined}
                >
                  {isAr ? bg.ar : bg.en}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center justify-between p-2.5 rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                <span className="text-xs font-bold">{isAr ? 'لون الخلفية' : 'Bar Color'}</span>
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(value.bgColor) ? value.bgColor : '#0f766e'}
                  onChange={(e) => update('bgColor', e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                <span className="text-xs font-bold">{isAr ? 'نهاية التدرج' : 'Gradient End'}</span>
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(value.bgGradientEnd) ? value.bgGradientEnd : '#115e59'}
                  onChange={(e) => update('bgGradientEnd', e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                <span className="text-xs font-bold">{isAr ? 'لون النص' : 'Text Color'}</span>
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(value.textColor) ? value.textColor : '#ffffff'}
                  onChange={(e) => update('textColor', e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                <span className="text-xs font-bold">{isAr ? 'لون الأيقونة' : 'Icon Color'}</span>
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(value.iconColor) ? value.iconColor : '#fde68a'}
                  onChange={(e) => update('iconColor', e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold block mb-1">
                  {isAr ? 'نوع الحركة' : 'Animation Style'}
                </label>
                <select
                  value={value.animationType}
                  onChange={(e) =>
                    update('animationType', e.target.value as SouqTopBarAnimationType)
                  }
                  className="w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none cursor-pointer"
                  style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                >
                  {ANIMATION_OPTIONS.map((an) => (
                    <option key={an.value} value={an.value}>
                      {isAr ? an.labelAr : an.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold block mb-1">
                  {isAr ? 'سرعة الحركة' : 'Animation Speed'}
                </label>
                <select
                  value={value.animationSpeed}
                  onChange={(e) =>
                    update('animationSpeed', e.target.value as 'slow' | 'medium' | 'fast')
                  }
                  className="w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none cursor-pointer"
                  style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                >
                  <option value="slow">{isAr ? 'بطيئة' : 'Slow'}</option>
                  <option value="medium">{isAr ? 'متوسطة' : 'Medium'}</option>
                  <option value="fast">{isAr ? 'سريعة' : 'Fast'}</option>
                </select>
              </div>
            </div>

            <SwitchToggle
              checked={value.enabled}
              onToggle={() => update('enabled', !value.enabled)}
              label={isAr ? 'تفعيل الشريط العلوي في المتجر' : 'Enable Storefront Top Bar'}
            />
            <SwitchToggle
              checked={value.stickyOnScroll}
              onToggle={() => update('stickyOnScroll', !value.stickyOnScroll)}
              label={isAr ? 'تثبيت الشريط عند التمرير' : 'Sticky on Scroll'}
            />
            <SwitchToggle
              checked={value.pauseOnHover}
              onToggle={() => update('pauseOnHover', !value.pauseOnHover)}
              label={isAr ? 'إيقاف الحركة عند مرور المؤشر' : 'Pause Animation on Hover'}
            />
            <SwitchToggle
              checked={value.addTopSpacing}
              onToggle={() => update('addTopSpacing', !value.addTopSpacing)}
              label={isAr ? 'إضافة مسافة علوية' : 'Add Top Spacing'}
            />
          </div>

          {/* Countdown, CTA & Dismiss */}
          <div
            className="rounded-2xl border p-5 space-y-4"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <Clock className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-black">
                {isAr ? 'العد التنازلي والزر والإغلاق' : 'Countdown, CTA Button & Close'}
              </h3>
            </div>

            <SwitchToggle
              checked={value.enableCountdown}
              onToggle={() => update('enableCountdown', !value.enableCountdown)}
              label={isAr ? 'تفعيل مؤقت العد التنازلي' : 'Enable Inline Countdown'}
            />

            {value.enableCountdown && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => update('countdownStyle', 'boxes')}
                    className={`py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      value.countdownStyle === 'boxes'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : ''
                    }`}
                  >
                    {isAr ? 'مربعات واضحة' : 'Timer Boxes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => update('countdownStyle', 'minimal')}
                    className={`py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      value.countdownStyle === 'minimal'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : ''
                    }`}
                  >
                    {isAr ? 'رقمي مختصر' : 'Minimal Pill'}
                  </button>
                </div>

                <div>
                  <label className="text-[11px] font-bold block mb-1">
                    {isAr ? 'تاريخ انتهاء العرض (اختياري)' : 'Countdown End Date (Optional)'}
                  </label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    value={value.countdownEndDate}
                    onChange={(e) => update('countdownEndDate', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
                    style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                  />
                </div>
              </div>
            )}

            <SwitchToggle
              checked={value.showButton}
              onToggle={() => update('showButton', !value.showButton)}
              label={isAr ? 'إظهار زر الإجراء السريع' : 'Show CTA Button'}
            />

            {value.showButton && (
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  dir="rtl"
                  value={value.buttonTextAr}
                  onChange={(e) => update('buttonTextAr', e.target.value)}
                  placeholder={isAr ? 'نص الزر بالعربية' : 'Button AR'}
                  className="px-3 py-2 rounded-xl border text-xs outline-none"
                  style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                />
                <input
                  type="text"
                  dir="ltr"
                  value={value.buttonTextEn}
                  onChange={(e) => update('buttonTextEn', e.target.value)}
                  placeholder={isAr ? 'نص الزر بالإنجليزية' : 'Button EN'}
                  className="px-3 py-2 rounded-xl border text-xs outline-none"
                  style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                />
              </div>
            )}

            <SwitchToggle
              checked={value.showCloseButton}
              onToggle={() => update('showCloseButton', !value.showCloseButton)}
              label={isAr ? 'السماح للزائر بإغلاق الشريط' : 'Show Close Button'}
            />

            {value.showCloseButton && (
              <div className="grid grid-cols-2 gap-3 items-center">
                <SwitchToggle
                  checked={value.rememberCloseChoice}
                  onToggle={() => update('rememberCloseChoice', !value.rememberCloseChoice)}
                  label={isAr ? 'تذكر قرار الإغلاق' : 'Remember Choice'}
                />
                <div>
                  <label className="text-[11px] font-bold block mb-1">
                    {isAr ? 'الإخفاء لعدد أيام' : 'Hide Duration (Days)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={value.hideDurationDays}
                    onChange={(e) => update('hideDurationDays', Number(e.target.value) || 7)}
                    className="w-full px-3 py-1.5 rounded-xl border text-xs outline-none"
                    style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Scheduling */}
          <div
            className="rounded-2xl border p-5 space-y-3"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-2 border-b pb-2.5" style={{ borderColor: 'var(--border)' }}>
              <Calendar className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-black">
                {isAr ? 'الجدولة الزمنية التلقائية' : 'Scheduled Visibility'}
              </h3>
            </div>
            <SwitchToggle
              checked={value.scheduleEnabled}
              onToggle={() => update('scheduleEnabled', !value.scheduleEnabled)}
              label={isAr ? 'جدولة بداية ونهاية الظهور' : 'Schedule Start & End Dates'}
            />
            {value.scheduleEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold block mb-1">
                    {isAr ? 'تاريخ البداية' : 'Start Date'}
                  </label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    value={value.startDate}
                    onChange={(e) => update('startDate', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none"
                    style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold block mb-1">
                    {isAr ? 'تاريخ النهاية' : 'End Date'}
                  </label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    value={value.endDate}
                    onChange={(e) => update('endDate', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none"
                    style={{ background: 'var(--hover-bg)', borderColor: 'var(--border)' }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_SOUQ_TOP_BAR_SETTINGS })}
          className="px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-85"
          style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isAr ? 'استعادة الافتراضي' : 'Restore Defaults'}</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => void onSave()}
          className="unity-btn-primary px-6 py-2.5 rounded-xl text-xs font-bold text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {savedOk ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          <span>
            {saving
              ? isAr
                ? 'جارٍ الحفظ والنشر…'
                : 'Saving & Publishing…'
              : savedOk
                ? isAr
                  ? 'تم حفظ ونشر الشريط العلوي'
                  : 'Top Bar Saved & Published'
                : isAr
                  ? 'حفظ ونشر الشريط العلوي'
                  : 'Save & Publish Top Bar'}
          </span>
        </button>
      </div>
    </div>
  );
};
