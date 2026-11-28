import { joinStorefrontPath, storefrontMountPath } from '../../utils/storefrontLinks';
import type { BlecoStorefrontPage } from './pages/types';

export type BlecoProductRouteMode = 'product' | 'product-buy';

export function blecoMountFromStore(storeId?: string | null, storeSlug?: string | null): string {
  const hint = String(storeSlug || storeId || 'store-bleco').trim();
  return storefrontMountPath(hint) || '/bleco';
}

/** `/bleco/product/{id}` or `/bleco/buy/{id}` */
export function blecoProductIdFromLocation(): { id: string | null; mode: BlecoProductRouteMode } {
  if (typeof window === 'undefined') return { id: null, mode: 'product-buy' };
  const path = String(window.location.pathname || '').replace(/\/$/, '') || '/';
  const buy = path.match(/(?:^|\/)buy\/([^/]+)$/i);
  if (buy?.[1]) {
    try {
      return { id: decodeURIComponent(buy[1]).trim() || null, mode: 'product-buy' };
    } catch {
      return { id: String(buy[1]).trim() || null, mode: 'product-buy' };
    }
  }
  const detail = path.match(/(?:^|\/)product\/([^/]+)$/i);
  if (detail?.[1]) {
    try {
      return { id: decodeURIComponent(detail[1]).trim() || null, mode: 'product' };
    } catch {
      return { id: String(detail[1]).trim() || null, mode: 'product' };
    }
  }
  const q = new URLSearchParams(window.location.search);
  const qid = (q.get('product') || q.get('productId') || q.get('pid') || '').trim();
  if (qid) {
    const page = (q.get('page') || '').toLowerCase();
    const mode: BlecoProductRouteMode =
      page === 'product-buy' || page === 'buy' ? 'product-buy' : 'product';
    return { id: qid, mode };
  }
  return { id: null, mode: 'product-buy' };
}

export function pushBlecoProductUrl(
  productId: string,
  mode: BlecoProductRouteMode,
  storeId?: string | null,
  storeSlug?: string | null,
): void {
  if (typeof window === 'undefined' || !productId.trim()) return;
  const mount = blecoMountFromStore(storeId, storeSlug);
  const segment = mode === 'product-buy' ? 'buy' : 'product';
  const next = joinStorefrontPath(mount, segment, productId.trim());
  try {
    window.history.pushState({ blecoProductId: productId, blecoMode: mode }, '', next);
  } catch {
    window.location.assign(next);
  }
}

export function pushBlecoHomeUrl(storeId?: string | null, storeSlug?: string | null): void {
  if (typeof window === 'undefined') return;
  const mount = blecoMountFromStore(storeId, storeSlug);
  const home = mount === '/' ? '/' : mount;
  try {
    window.history.pushState({ blecoHome: true }, '', home);
  } catch {
    window.location.assign(home);
  }
}

const PAGE_SEGMENTS: Partial<Record<BlecoStorefrontPage, string>> = {
  cart: 'cart',
  checkout: 'checkout',
  thankyou: 'thankyou',
  'track-order': 'track-order',
  profile: 'profile',
  catalog: 'products',
  booking: 'booking',
};

export function blecoPageFromLocation(): BlecoStorefrontPage | null {
  if (typeof window === 'undefined') return null;
  const path = String(window.location.pathname || '').replace(/\/$/, '') || '/';
  const lower = path.toLowerCase();
  if (/\/cart$/i.test(lower)) return 'cart';
  if (/\/checkout$/i.test(lower)) return 'checkout';
  if (/\/thankyou$/i.test(lower) || /\/thank-you$/i.test(lower)) return 'thankyou';
  if (/\/track-order$/i.test(lower) || /\/track$/i.test(lower)) return 'track-order';
  if (/\/(profile|account|crm|login|orders)$/i.test(lower)) return 'profile';
  if (/\/(products|catalog|shop|fleet)$/i.test(lower)) return 'catalog';
  if (/\/booking$/i.test(lower) || /\/services$/i.test(lower)) return 'booking';
  const q = new URLSearchParams(window.location.search);
  const page = (q.get('page') || q.get('preview_page') || '').toLowerCase().trim();
  if (
    page === 'cart' ||
    page === 'checkout' ||
    page === 'thankyou' ||
    page === 'track-order' ||
    page === 'profile' ||
    page === 'catalog' ||
    page === 'booking'
  ) {
    return page as BlecoStorefrontPage;
  }
  if (page === 'crm' || page === 'account' || page === 'login' || page === 'orders') return 'profile';
  if (page === 'shop' || page === 'products' || page === 'fleet') return 'catalog';
  return null;
}

export function pushBlecoPageUrl(
  page: BlecoStorefrontPage,
  storeId?: string | null,
  storeSlug?: string | null,
): void {
  if (typeof window === 'undefined') return;
  const mount = blecoMountFromStore(storeId, storeSlug);
  if (page === 'home' || page === 'product') {
    pushBlecoHomeUrl(storeId, storeSlug);
    return;
  }
  const segment = PAGE_SEGMENTS[page];
  if (!segment) {
    pushBlecoHomeUrl(storeId, storeSlug);
    return;
  }
  const next = joinStorefrontPath(mount, segment);
  try {
    window.history.pushState({ blecoPage: page }, '', next);
  } catch {
    window.location.assign(next);
  }
}
