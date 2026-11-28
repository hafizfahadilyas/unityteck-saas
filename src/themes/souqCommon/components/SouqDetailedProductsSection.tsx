import React, { useMemo, useState } from 'react';
import {
  ShoppingCart,
  Zap,
  MessageCircle,
  Star,
  CheckCircle2,
  Truck,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  ExternalLink,
  Heart,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../meccaGifts/context/AppContext';
import { useTenant } from '../../../context/TenantContext';
import { SOUQ_PLACEHOLDER_PRODUCT } from '../souqMediaPlaceholders';
import { cleanImageUrl } from '../../../utils/imageFallback';
import { resolveStoreContact } from '../../settings/storeContact';
import type { Product } from '../../meccaGifts/types';

export interface SouqDetailedProductsSectionProps {
  settings?: Record<string, any> | null;
  templateStyle?: string;
}

export const SouqDetailedProductsSection: React.FC<SouqDetailedProductsSectionProps> = ({
  settings,
  templateStyle,
}) => {
  const {
    language,
    products: ctxProducts,
    addToCart,
    setCurrentPage,
    navigateToProduct,
    isWishlisted,
    toggleWishlist,
  } = useApp();
  const { activeStore, currentProducts } = useTenant();
  const isAr = language === 'ar';
  const s = settings || {};
  const styleKey = String(templateStyle || s.templateStyle || 'detailed-luxury-showcase').toLowerCase();

  const catalog: Product[] = useMemo(() => {
    const pool =
      Array.isArray(currentProducts) && currentProducts.length > 0
        ? (currentProducts as unknown as Product[])
        : ctxProducts || [];
    return pool.slice(0, Math.max(1, Number(s.maxItems) || 4));
  }, [currentProducts, ctxProducts, s.maxItems]);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activeThumb, setActiveThumb] = useState(0);
  const [qty, setQty] = useState(1);
  const [infoTab, setInfoTab] = useState<'overview' | 'specs' | 'shipping'>('overview');

  const product = catalog[selectedIdx] || catalog[0];
  if (!product) return null;

  const productName = isAr ? product.nameAr || product.name : product.nameEn || product.name;
  // Zero-mock: never invent product body — empty stays empty
  const productDesc = String(
    (isAr
      ? (product as any).descriptionAr || product.description
      : (product as any).descriptionEn || product.description) || '',
  ).trim();
  const categoryName = String(
    (isAr ? product.categoryAr || product.category : product.categoryEn || product.category) || '',
  ).trim();

  const gallery = useMemo(() => {
    const imgs: string[] = [];
    const main = cleanImageUrl(product.image);
    if (main) imgs.push(main);
    if (Array.isArray((product as any).images)) {
      for (const im of (product as any).images) {
        const cleaned = cleanImageUrl(typeof im === 'string' ? im : im?.url);
        if (cleaned && !imgs.includes(cleaned)) imgs.push(cleaned);
      }
    }
    if (imgs.length === 0) imgs.push(SOUQ_PLACEHOLDER_PRODUCT);
    return imgs;
  }, [product]);

  const mainImage = gallery[activeThumb] || gallery[0] || SOUQ_PLACEHOLDER_PRODUCT;
  const price = Number(product.price || 0);
  const origPrice = Number(product.originalPrice || 0);
  const hasDiscount = origPrice > price && price > 0;
  const discountPct = hasDiscount ? Math.round(((origPrice - price) / origPrice) * 100) : 0;
  const wishlisted = isWishlisted(product.id);
  const rawRating = Number((product as any).rating);
  const ratingVal = Number.isFinite(rawRating) && rawRating > 0 ? rawRating : 0;
  const reviewCount = Number((product as any).reviewsCount || (product as any).review_count || 0);
  const stockQty = Number((product as any).stock ?? (product as any).quantity);
  const hasStockSignal = Number.isFinite(stockQty);
  const inStock = hasStockSignal ? stockQty > 0 : (product as any).inStock !== false;
  const currency = isAr ? 'ر.س' : 'SAR';

  const showTicker = s.showTicker !== false;
  const tickerText = isAr
    ? String(s.tickerTextAr || 'عرض المنتج التفصيلي • شحن سريع لجميع مدن المملكة • دفع آمن ومتعدد الخيارات • ضمان الجودة')
    : String(s.tickerTextEn || 'SPOTLIGHT PRODUCT • FAST KSA SHIPPING • SECURE CHECKOUT • QUALITY GUARANTEE');
  const tickerBg = String(s.tickerBg || '#111111');
  const tickerColor = String(s.tickerTextColor || '#ffffff');

  const sectionTitle = isAr
    ? String(s.titleAr || 'عرض تفاصيل المنتج المميز')
    : String(s.titleEn || 'Detailed Product Showcase');
  const sectionSub = isAr
    ? String(s.subtitleAr || 'اطلع على كافة التفاصيل والصور واطلب مباشرة بخطوة واحدة')
    : String(s.subtitleEn || 'Explore complete details, gallery views, and order directly in one click');

  const cleanPhone = activeStore?.id
    ? resolveStoreContact(activeStore.id, activeStore).whatsappDigits
    : '';

  const isEditorial = styleKey.includes('editorial') || styleKey.includes('fabric');
  const isTabsLayout = styleKey.includes('tabs') || styleKey.includes('size') || styleKey.includes('complete');

  const handleBuyNow = () => {
    addToCart(product, qty);
    setCurrentPage('checkout');
  };

  const handleWhatsApp = () => {
    if (!cleanPhone) return;
    const msg = isAr
      ? `السلام عليكم، أستفسر عن المنتج: ${productName} (${price} ر.س)`
      : `Hello, I am interested in: ${productName} (${price} SAR)`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      data-souq-detailed-products="1"
      className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--souq-primary,#0d9488)] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'المنتجات التفصيلية' : 'DETAILED PRODUCT'}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--souq-text,#111827)]">
            {sectionTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--souq-text-muted,#4b5563)] mt-1">
            {sectionSub}
          </p>
        </div>

        {/* Product Switcher Pills */}
        {catalog.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {catalog.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedIdx(i);
                  setActiveThumb(0);
                  setQty(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  i === selectedIdx
                    ? 'bg-[var(--souq-primary,#0d9488)] text-white border-[var(--souq-primary,#0d9488)]'
                    : 'bg-[var(--souq-card-bg,#ffffff)] text-[var(--souq-text-muted,#4b5563)] border-[var(--souq-border,#e5e7eb)] hover:border-[var(--souq-primary,#0d9488)]'
                }`}
              >
                {isAr ? p.nameAr || p.name : p.nameEn || p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Showcase Card */}
      <div
        className={`rounded-3xl overflow-hidden border shadow-sm ${
          isEditorial
            ? 'bg-slate-950 text-white border-slate-800'
            : 'bg-[var(--souq-card-bg,#ffffff)] border-[var(--souq-border,#e5e7eb)]'
        }`}
      >
        {/* PDF Moving Ticker Bar */}
        {showTicker && (
          <div
            className="overflow-hidden py-2.5 text-xs font-bold tracking-wide select-none"
            style={{ backgroundColor: tickerBg, color: tickerColor }}
          >
            <div dir="ltr" className="flex items-center gap-10 whitespace-nowrap animate-marquee">
              {[0, 1, 2, 3].map((k) => (
                <span key={k} dir={isAr ? 'rtl' : 'ltr'} className="inline-flex items-center gap-3">
                  <span>{tickerText}</span>
                  <span className="opacity-45">✦</span>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 p-5 sm:p-8 lg:p-10 items-center">
          {/* Gallery Column */}
          <div className="lg:col-span-6 space-y-3">
            <div className="relative aspect-[4/3.6] rounded-2xl overflow-hidden bg-[var(--souq-bg-secondary,#f8fafc)] border border-[var(--souq-border,#e5e7eb)]/60 group">
              <img
                src={mainImage}
                alt={productName}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = SOUQ_PLACEHOLDER_PRODUCT;
                }}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              {hasDiscount && (
                <span
                  className="absolute top-3 start-3 px-3 py-1 rounded-full text-xs font-extrabold text-white shadow-md"
                  style={{ backgroundColor: 'var(--souq-promo-bg, #ef4444)' }}
                >
                  {isAr ? `وفر ${discountPct}%` : `SAVE ${discountPct}%`}
                </span>
              )}
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isAr ? 'المفضلة' : 'Wishlist'}
                className={`absolute top-3 end-3 w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer ${
                  wishlisted
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/85 text-slate-700 hover:bg-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Thumbnails */}
            {gallery.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveThumb(i)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      activeThumb === i
                        ? 'border-[var(--souq-primary,#0d9488)] ring-2 ring-[var(--souq-primary,#0d9488)]/25'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details Column */}
          <div className="lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {categoryName ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--souq-primary,#0d9488)]/12 text-[var(--souq-primary,#0d9488)]">
                  {categoryName}
                </span>
              ) : null}
              {inStock ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isAr ? 'متوفر' : 'In stock'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                  {isAr ? 'غير متوفر' : 'Out of stock'}
                </span>
              )}
            </div>

            <div>
              <h3
                className={`text-2xl sm:text-3xl font-extrabold leading-tight ${
                  isEditorial ? 'text-white' : 'text-[var(--souq-text,#111827)]'
                }`}
              >
                {productName}
              </h3>

              {/* Rating only when product has real rating — zero mock */}
              {ratingVal > 0 ? (
                <div className="flex items-center gap-2 mt-2.5">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${i < Math.round(ratingVal) ? 'fill-amber-400 text-amber-400' : 'text-amber-400/30'}`}
                      />
                    ))}
                  </div>
                  <span className={`text-xs font-bold ${isEditorial ? 'text-slate-300' : 'text-[var(--souq-text-muted,#4b5563)]'}`}>
                    {ratingVal.toFixed(1)}
                    {reviewCount > 0 ? ` (${reviewCount})` : ''}
                  </span>
                </div>
              ) : null}
            </div>

            {/* Price Row */}
            <div className="flex items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-black text-[var(--souq-primary,#0d9488)]">
                {price.toLocaleString()} <span className="text-base font-bold">{currency}</span>
              </span>
              {hasDiscount && (
                <span className="text-base line-through opacity-55">
                  {origPrice.toLocaleString()} {currency}
                </span>
              )}
              <span className="text-[11px] opacity-65">
                {isAr ? 'شامل ضريبة القيمة المضافة' : 'VAT included'}
              </span>
            </div>

            {/* Optional Info Tabs or Description */}
            {isTabsLayout ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 border-b border-[var(--souq-border,#e5e7eb)]/70 pb-2">
                  {[
                    { id: 'overview', ar: 'الوصف', en: 'Overview' },
                    { id: 'specs', ar: 'المواصفات', en: 'Details' },
                    { id: 'shipping', ar: 'الشحن والإرجاع', en: 'Shipping' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setInfoTab(tab.id as any)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        infoTab === tab.id
                          ? 'bg-[var(--souq-primary,#0d9488)] text-white'
                          : isEditorial
                            ? 'text-slate-300 hover:bg-white/10'
                            : 'text-[var(--souq-text-muted,#4b5563)] hover:bg-slate-100'
                      }`}
                    >
                      {isAr ? tab.ar : tab.en}
                    </button>
                  ))}
                </div>
                <p className={`text-sm leading-relaxed ${isEditorial ? 'text-slate-300' : 'text-[var(--souq-text-muted,#4b5563)]'}`}>
                  {infoTab === 'overview'
                    ? productDesc || (isAr ? 'لا يوجد وصف لهذا المنتج.' : 'No description for this product.')
                    : infoTab === 'specs'
                      ? [
                          categoryName ? (isAr ? `التصنيف: ${categoryName}` : `Category: ${categoryName}`) : '',
                          (product as any).sku
                            ? isAr
                              ? `رمز المنتج: ${(product as any).sku}`
                              : `SKU: ${(product as any).sku}`
                            : '',
                          hasStockSignal
                            ? isAr
                              ? `المخزون: ${stockQty}`
                              : `Stock: ${stockQty}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' • ') || (isAr ? 'لا توجد مواصفات إضافية.' : 'No extra specifications.')
                      : isAr
                        ? 'تفاصيل الشحن والإرجاع تظهر حسب سياسة هذا المتجر عند إتمام الشراء.'
                        : 'Shipping and returns follow this store’s policy at checkout.'}
                </p>
              </div>
            ) : productDesc ? (
              <p className={`text-sm leading-relaxed ${isEditorial ? 'text-slate-300' : 'text-[var(--souq-text-muted,#4b5563)]'}`}>
                {productDesc}
              </p>
            ) : null}

            {/* Quantity & Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div
                className={`inline-flex items-center rounded-xl border ${
                  isEditorial
                    ? 'border-slate-700 bg-slate-900'
                    : 'border-[var(--souq-border,#e5e7eb)] bg-[var(--souq-bg-secondary,#f8fafc)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-11 flex items-center justify-center hover:text-[var(--souq-primary,#0d9488)] cursor-pointer"
                  aria-label={isAr ? 'تقليل الكمية' : 'Decrease quantity'}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-10 h-11 flex items-center justify-center hover:text-[var(--souq-primary,#0d9488)] cursor-pointer"
                  aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => addToCart(product, qty)}
                className="flex-1 min-w-[160px] h-11 px-5 rounded-xl bg-[var(--souq-primary,#0d9488)] hover:bg-[var(--souq-primary-deep,#0f766e)] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{isAr ? 'أضف إلى السلة' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                className={`h-11 px-5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                  isEditorial
                    ? 'border-white/25 text-white hover:bg-white hover:text-slate-950'
                    : 'border-[var(--souq-primary,#0d9488)] text-[var(--souq-primary,#0d9488)] hover:bg-[var(--souq-primary,#0d9488)]/10'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>{isAr ? 'اشترِ الآن' : 'Buy Now'}</span>
              </button>

              {cleanPhone && (
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  aria-label={isAr ? 'استفسار واتساب' : 'WhatsApp Inquiry'}
                  className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Trust Micro-Badges + Full Details Link */}
            <div className="pt-4 border-t border-[var(--souq-border,#e5e7eb)]/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs opacity-80">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[var(--souq-primary,#0d9488)]" />
                  {isAr ? 'توصيل سريع' : 'Fast Delivery'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[var(--souq-primary,#0d9488)]" />
                  {isAr ? 'ضمان الجودة' : 'Quality Assured'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4 text-[var(--souq-primary,#0d9488)]" />
                  {isAr ? 'استرجاع ميسر' : 'Easy Returns'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => navigateToProduct(product)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--souq-primary,#0d9488)] hover:underline cursor-pointer"
              >
                <span>{isAr ? 'صفحة المنتج الكاملة' : 'Full Product Page'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
