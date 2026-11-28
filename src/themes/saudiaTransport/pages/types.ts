import type { Product } from '../../../types';
import type { SeatColorOption, FloorMatColorOption } from '../../../data/blecoStoreData';
import type { FloorMatCustomSpecs } from '../components/FloorMatLuxuryModal';
import type { PaymentMethodId } from '../../../components/storefront/checkout/PaymentGatewaySelector';

export type BlecoStorefrontPage =
  | 'home'
  | 'catalog'
  | 'booking'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'thankyou'
  | 'track-order'
  | 'profile';

export interface BlecoCartItem {
  product: Product;
  quantity: number;
  selectedColor?: SeatColorOption | FloorMatColorOption;
  selectedMaterial?: string;
  selectedCoverage?: string;
  unitPrice: number;
  specs?: FloorMatCustomSpecs;
}

export interface BlecoLastOrder {
  orderNumber: string;
  total: number;
  subtotal?: number;
  shippingFee?: number;
  discount?: number;
  customerName?: string;
  customerPhone?: string;
  city?: string;
  address?: string;
  paymentMethod?: PaymentMethodId | string;
  items?: Array<{
    id: string;
    name: string;
    quantity: number;
    unitPrice: number;
    image?: string;
  }>;
  createdAt?: string;
}

export const BLECO_LAST_ORDER_KEY = (storeId: string) => `bleco_last_order_${storeId}`;

export function readBlecoLastOrder(storeId: string): BlecoLastOrder | null {
  if (typeof window === 'undefined' || !storeId) return null;
  try {
    const raw = sessionStorage.getItem(BLECO_LAST_ORDER_KEY(storeId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BlecoLastOrder;
    return parsed?.orderNumber ? parsed : null;
  } catch {
    return null;
  }
}

export function writeBlecoLastOrder(storeId: string, order: BlecoLastOrder): void {
  if (typeof window === 'undefined' || !storeId || !order?.orderNumber) return;
  try {
    sessionStorage.setItem(BLECO_LAST_ORDER_KEY(storeId), JSON.stringify(order));
  } catch {
    /* ignore quota */
  }
}
