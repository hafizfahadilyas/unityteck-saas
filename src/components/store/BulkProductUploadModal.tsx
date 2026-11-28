import React, { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Package,
  Layers,
  ArrowRight,
  RefreshCw,
  Check,
  Tag,
  DollarSign,
  Boxes
} from 'lucide-react';
import { usePrefs } from '../../i18n/PrefsContext';
import { useToast } from '../common/ToastProvider';
import { GlobalModal } from '../common/GlobalModal';
import { ModernSegmentedTabs } from '../common/ModernSegmentedTabs';
import type { Product } from '../../types';
import { isCoffeeStore } from '../../themes/settings/coffeeThemeDefaults';
import { isFlowerStore } from '../../themes/settings/themeSettingsStore';
import { downloadCsv } from '../../utils/exportSpreadsheet';

interface BulkProductUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportProducts: (products: Omit<Product, 'id' | 'storeId' | 'publishedAt' | 'isStale'>[]) => void;
  currentProducts: Product[];
  storeName: string;
  storeId: string;
}

type DemoVertical = 'coffee' | 'flowers' | 'cars' | 'general';

function resolveDemoVertical(store: { id?: string; name?: string }): DemoVertical {
  if (isCoffeeStore(store)) return 'coffee';
  if (isFlowerStore(store)) return 'flowers';
  const id = String(store.id || '').toLowerCase();
  const name = String(store.name || '').toLowerCase();
  if (
    id === 'store-bleco' ||
    id.includes('bleco') ||
    id.includes('alsaeedi') ||
    id.includes('car') ||
    name.includes('سعيدي') ||
    name.includes('saeedi') ||
    name.includes('bleco')
  ) {
    return 'cars';
  }
  return 'general';
}

interface ParsedProductRow {
  name: string;
  nameAr?: string;
  category: string;
  sku: string;
  price: number;
  discountedPrice?: number;
  stock: number;
  offersAllowed: boolean;
  productType: string;
  description: string;
  image: string;
}

const SAMPLE_50_FLOWER_ITEMS: ParsedProductRow[] = [
  {
    name: 'Royal Velvet Dutch Roses Bouquet (50 Stems)',
    nameAr: 'باقة ورود هولندية ملكية حمراء (50 وردة)',
    category: 'Luxury Hand Bouquets',
    sku: 'FLW-001',
    price: 349,
    discountedPrice: 289,
    stock: 25,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Fresh premium velvety red Ecuadorian & Dutch roses arranged in silk wrapping with satin ribbons.',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Imperial White Lilies & Pastel Hydrangeas',
    nameAr: 'زهور الليلي البيضاء مع هيدرانجيا باستيل',
    category: 'Luxury Hand Bouquets',
    sku: 'FLW-002',
    price: 280,
    discountedPrice: 240,
    stock: 18,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Crisp fragrant oriental lilies blended with Dutch pastel hydrangea and fresh eucalyptus leaves.',
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Midnight Black Cylindrical Rose Box (24 Roses)',
    nameAr: 'صندوق ورود منتصف الليل الأسود الفاخر',
    category: 'Rose Boxes',
    sku: 'FLW-003',
    price: 310,
    discountedPrice: 260,
    stock: 30,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Matte black suede luxury cylindrical gift box with fresh scarlet red preserved water-well roses.',
    image: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Blush Pink Round Hatbox Arrangement',
    nameAr: 'صندوق قبعة الزهور باللون الوردي الهادئ',
    category: 'Rose Boxes',
    sku: 'FLW-004',
    price: 275,
    discountedPrice: 225,
    stock: 20,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Soft baby pink avalanche roses, spray carnations, and white gypsophila nestled in a luxury hatbox.',
    image: 'https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Enchanted Forever Rose in Glass Cloche Dome (Gold Stem)',
    nameAr: 'وردة بيوتي الدائمة المحفوظة داخل قبة زجاجية',
    category: 'Preserved Forever Roses',
    sku: 'FLW-005',
    price: 395,
    discountedPrice: 350,
    stock: 15,
    offersAllowed: false,
    productType: 'Physical',
    description: '100% natural preserved rose from Ecuador lasting up to 3 years with warm LED ambient lighting base.',
    image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Sapphire Blue Preserved Rose in Crystal Case',
    nameAr: 'وردة زرقاء ياقوتية دائمة في صندوق كريستالي',
    category: 'Preserved Forever Roses',
    sku: 'FLW-006',
    price: 320,
    discountedPrice: 280,
    stock: 12,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Exotic deep sapphire blue preserved rose with delicate petals and personalized gift plaque.',
    image: 'https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Crystal Glass Vase with Golden Calla Lilies',
    nameAr: 'فازة كريستال فاخرة مع زنابق الكالا الذهبية',
    category: 'Luxury Vases',
    sku: 'FLW-007',
    price: 450,
    discountedPrice: 390,
    stock: 8,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Heavy faceted Bohemian crystal vase adorned with elegant yellow and cream calla lilies.',
    image: 'https://images.unsplash.com/photo-1589244159943-460088ed5c92?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Marble Ceramic Pot with Pastel Peonies & Ranunculus',
    nameAr: 'إناء سيراميك رخامي مع بيوني ورانونكولوس',
    category: 'Luxury Vases',
    sku: 'FLW-008',
    price: 380,
    discountedPrice: 320,
    stock: 14,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Italian marble finish ceramic pot filled with fluffy Dutch peonies and fragrant sweet peas.',
    image: 'https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Patchi Chocolates & Red Roses Harmony Box',
    nameAr: 'بوكس شوكولاتة باتشي مع ورود حمراء مخملية',
    category: 'Chocolates & Combos',
    sku: 'FLW-009',
    price: 420,
    discountedPrice: 360,
    stock: 22,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Dual layer drawer box featuring 20 fresh roses on top and 500g of artisan luxury pralines below.',
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Swiss Godiva Truffles & Sunflower Summer Wrap',
    nameAr: 'باقة عباد الشمس مع شوكولاتة جوديفا السويسرية',
    category: 'Chocolates & Combos',
    sku: 'FLW-010',
    price: 299,
    discountedPrice: 249,
    stock: 16,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Sunny French sunflowers wrapped in kraft paper paired with Godiva gold ballotin chocolate box.',
    image: 'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Champagne Gardenia & Spray Roses Mini Posy',
    nameAr: 'باقة صغيرة من ورد الشامبانيا والورود الرذاذية',
    category: 'Luxury Hand Bouquets',
    sku: 'FLW-011',
    price: 180,
    discountedPrice: 150,
    stock: 40,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Delicate champagne tones with creamy spray roses and silver dollar eucalyptus.',
    image: 'https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Pure White Wedding Orchid Bridal Cascade',
    nameAr: 'باقة عروس فاخرة من بساتين الأوركيد البيضاء',
    category: 'Luxury Hand Bouquets',
    sku: 'FLW-012',
    price: 650,
    discountedPrice: 590,
    stock: 10,
    offersAllowed: false,
    productType: 'Physical',
    description: 'Cascading phalaenopsis orchids with white anemones and french satin handle.',
    image: 'https://images.unsplash.com/photo-1534885320675-b08ab1314263?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Emerald Green Acrylic Box with White Avalanche Roses',
    nameAr: 'صندوق أكريليك زمردي فاخر مع ورود أفالانش',
    category: 'Rose Boxes',
    sku: 'FLW-013',
    price: 340,
    discountedPrice: 295,
    stock: 18,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Translucent emerald acrylic keepsake box with 16 pristine white roses and water reservoir.',
    image: 'https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Heart-Shaped Suede Box with 36 Ombre Pink Roses',
    nameAr: 'صندوق مخملي على شكل قلب مع 36 وردة متدرجة',
    category: 'Rose Boxes',
    sku: 'FLW-014',
    price: 380,
    discountedPrice: 330,
    stock: 25,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Handcrafted velvet heart box with smooth ombre transition from deep magenta to pastel blush.',
    image: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Eternal Rainbow Rose in Miniature Bell Jar',
    nameAr: 'وردة قوس قزح الدائمة في قبة زجاجية مصغرة',
    category: 'Preserved Forever Roses',
    sku: 'FLW-015',
    price: 260,
    discountedPrice: 220,
    stock: 30,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Vibrant multicolour rainbow preserved rose that never withers or loses its brightness.',
    image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Vintage Victorian Urn with Deep Burgundy Dahlias',
    nameAr: 'فازة فيكتورية عتيقة مع داليا بلون العنابي الداكن',
    category: 'Luxury Vases',
    sku: 'FLW-016',
    price: 520,
    discountedPrice: 460,
    stock: 6,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Antique finish ceramic urn containing lush autumnal dahlias, berries, and dark foliage.',
    image: 'https://images.unsplash.com/photo-1589244159943-460088ed5c92?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Belgian Macaron Tower & Floral Ring Display',
    nameAr: 'برج ماكرون بلجيكي مع إكليل زهور طبيعية',
    category: 'Chocolates & Combos',
    sku: 'FLW-017',
    price: 490,
    discountedPrice: 420,
    stock: 12,
    offersAllowed: true,
    productType: 'Physical',
    description: '24 Parisian almond macarons ringed with fresh blush spray roses and baby breath.',
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Spring Awakening Dutch Tulips in Ombre Wrap',
    nameAr: 'باقة توليب هولندية بألوان الربيع المبهجة',
    category: 'Luxury Hand Bouquets',
    sku: 'FLW-018',
    price: 240,
    discountedPrice: 199,
    stock: 35,
    offersAllowed: true,
    productType: 'Physical',
    description: '30 stems of fresh Holland crisp tulips in mixed sunny yellows, vibrant oranges, and soft pinks.',
    image: 'https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Golden Radiance 100 Stems Yellow Rose Spectacular',
    nameAr: 'باقة الإشراق الذهبي 100 وردة صفراء فاخرة',
    category: 'Luxury Hand Bouquets',
    sku: 'FLW-019',
    price: 750,
    discountedPrice: 650,
    stock: 8,
    offersAllowed: false,
    productType: 'Physical',
    description: 'Showstopping hand bouquet composed of 100 long-stem sunshine yellow roses in gold tissue.',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Frosted Glass Terrarium with Succulents & Mini Roses',
    nameAr: 'تيراريوم زجاجي مثلج بنباتات عصارية وورود صغيرة',
    category: 'Luxury Vases',
    sku: 'FLW-020',
    price: 290,
    discountedPrice: 245,
    stock: 15,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Geometric brass and glass terrarium featuring low-maintenance echeveria and peach miniature roses.',
    image: 'https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=600&q=80'
  }
];

// Generate 30 more items to make full 50 items (flowers vertical only)
for (let i = 21; i <= 50; i++) {
  const cats = ['Luxury Hand Bouquets', 'Rose Boxes', 'Preserved Forever Roses', 'Luxury Vases', 'Chocolates & Combos'];
  const cat = cats[i % cats.length];
  const price = 120 + (i * 7);
  const disc = price - 30;
  SAMPLE_50_FLOWER_ITEMS.push({
    name: `Premium Florist Edition Bouquet #${i} (${cat})`,
    nameAr: `باقة الزهور الفاخرة رقم${i}(${cat})`,
    category: cat,
    sku: `FLW-${String(i).padStart(3, '0')}`,
    price: price,
    discountedPrice: disc,
    stock: 10 + (i % 25),
    offersAllowed: i % 3 !== 0,
    productType: 'Physical',
    description: `Carefully curated florist selection featuring seasonal hand-picked blooms, aromatic greenery, and signature gift card.`,
    image: SAMPLE_50_FLOWER_ITEMS[i % 10].image
  });
}

/** Coffee vertical demo catalog — never used for flowers / other tenants. */
const SAMPLE_50_COFFEE_ITEMS: ParsedProductRow[] = [
  {
    name: 'Ethiopian Yirgacheffe Washed 250g',
    nameAr: 'إثيوبي يرغاتشيف مغسول 250 جرام',
    category: 'Specialty Coffee Beans',
    sku: 'COF-001',
    price: 89,
    discountedPrice: 75,
    stock: 40,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Bright floral single-origin beans with citrus acidity, light-medium roast for pour-over.',
    image: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Colombia Supremo Medium Roast 500g',
    nameAr: 'كولومبيا سوبريمو تحميص متوسط 500 جرام',
    category: 'Specialty Coffee Beans',
    sku: 'COF-002',
    price: 120,
    discountedPrice: 99,
    stock: 35,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Balanced caramel sweetness and cocoa notes, ideal for espresso and milk drinks.',
    image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'HiBrew Dual Boiler Espresso Machine 20 Bar',
    nameAr: 'ماكينة إسبريسو هاي برو دوال بويلر 20 بار',
    category: 'Espresso Machines',
    sku: 'COF-003',
    price: 2490,
    discountedPrice: 2290,
    stock: 8,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Home barista dual-boiler machine with PID temperature control and steam wand.',
    image: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Titanium Conical Burr Grinder Pro',
    nameAr: 'مطحنة تيتانيوم مخروطية احترافية',
    category: 'Brewing Gear',
    sku: 'COF-004',
    price: 890,
    discountedPrice: 790,
    stock: 15,
    offersAllowed: true,
    productType: 'Physical',
    description: '40 grind settings conical burr mill for espresso through French press.',
    image: 'https://images.unsplash.com/photo-1610889556528-9a770e32642f?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'V60 Ceramic Dripper Set with Filters',
    nameAr: 'طقم تقطير سيراميك في 60 مع فلاتر',
    category: 'Brewing Gear',
    sku: 'COF-005',
    price: 145,
    discountedPrice: 119,
    stock: 28,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Pour-over dripper kit with glass server and 40 paper filters.',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Double Wall Glass Latte Cup 350ml (Set of 2)',
    nameAr: 'كوب لاتيه زجاجي مزدوج الجدار 350 مل (طقم 2)',
    category: 'Drinkware',
    sku: 'COF-006',
    price: 95,
    discountedPrice: 79,
    stock: 50,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Heat-resistant borosilicate cups that keep drinks hot without burning hands.',
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Saudi Signature Espresso Blend 1kg',
    nameAr: 'خلطة إسبريسو التوقيع السعودية 1 كجم',
    category: 'Specialty Coffee Beans',
    sku: 'COF-007',
    price: 210,
    discountedPrice: 185,
    stock: 22,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Dark chocolate and date notes roasted for café-grade espresso shots.',
    image: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Manual Lever Espresso Maker Compact',
    nameAr: 'ماكينة إسبريسو يدوية مدمجة',
    category: 'Espresso Machines',
    sku: 'COF-008',
    price: 560,
    discountedPrice: 499,
    stock: 12,
    offersAllowed: false,
    productType: 'Physical',
    description: 'Portable lever espresso maker for travel and small kitchens.',
    image: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Barista Gift Box — Beans + Cup + Filters',
    nameAr: 'بوكس هدية باريستا — بن وكوب وفلاتر',
    category: 'Gift Sets',
    sku: 'COF-009',
    price: 259,
    discountedPrice: 229,
    stock: 18,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Ready gift set with 250g beans, ceramic cup, and pour-over filters.',
    image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Stainless Steel Milk Frothing Pitcher 600ml',
    nameAr: 'إبريق رغوة حليب ستانلس 600 مل',
    category: 'Brewing Gear',
    sku: 'COF-010',
    price: 75,
    discountedPrice: 65,
    stock: 45,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Latte-art pitcher with measurement marks and spout for microfoam.',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80'
  }
];

for (let i = 11; i <= 50; i++) {
  const cats = ['Specialty Coffee Beans', 'Espresso Machines', 'Brewing Gear', 'Drinkware', 'Gift Sets'];
  const cat = cats[i % cats.length];
  const price = 65 + i * 11;
  SAMPLE_50_COFFEE_ITEMS.push({
    name: `Specialty Coffee Edition #${i} (${cat})`,
    nameAr: `إصدار القهوة المختصة رقم${i}(${cat})`,
    category: cat,
    sku: `COF-${String(i).padStart(3, '0')}`,
    price,
    discountedPrice: price - 20,
    stock: 10 + (i % 30),
    offersAllowed: i % 3 !== 0,
    productType: 'Physical',
    description: 'Curated specialty coffee assortment for home barista and café training kits.',
    image: SAMPLE_50_COFFEE_ITEMS[i % 10].image
  });
}

/** Al-Saeedi / automotive demo catalog (seat covers + floor mats). */
const SAMPLE_50_CAR_ITEMS: ParsedProductRow[] = [
  {
    name: 'VIP German Nappa Leather Seat Cover Set',
    nameAr: 'طقم تلبيس مقاعد جلد نابا ألماني VIP',
    category: 'VIP Seat Covers',
    sku: 'SAE-SEAT-001',
    price: 890,
    discountedPrice: 790,
    stock: 40,
    offersAllowed: true,
    productType: 'Physical',
    description: 'OEM laser-fit German Nappa leather seat covers with 2-year VIP warranty.',
    image: 'https://images.unsplash.com/photo-1489824904134-891ab64532f1?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Japanese Cooling Fabric Seat Cover',
    nameAr: 'تلبيس مقاعد قماش تبريد ياباني',
    category: 'VIP Seat Covers',
    sku: 'SAE-SEAT-002',
    price: 620,
    discountedPrice: 549,
    stock: 55,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Breathable Japanese cooling fabric for Saudi climate.',
    image: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Laser Precision Floor Mat Set',
    nameAr: 'طقم أرضيات ليزر دقيقة',
    category: 'Laser Floor Mats',
    sku: 'SAE-MAT-001',
    price: 420,
    discountedPrice: 379,
    stock: 70,
    offersAllowed: true,
    productType: 'Physical',
    description: '5-layer waterproof laser-cut mats for exact OEM fitment.',
    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Diamond 5D Floor Mat Set',
    nameAr: 'طقم أرضيات دايموند 5D',
    category: 'Diamond 5D Floor Mats',
    sku: 'SAE-MAT-002',
    price: 480,
    discountedPrice: 429,
    stock: 65,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Diamond 5D patterned mats with all-weather defense.',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80',
  },
];

for (let i = 5; i <= 50; i++) {
  const cats = ['VIP Seat Covers', 'Laser Floor Mats', 'Diamond 5D Floor Mats', 'Steering Accessories'];
  const cat = cats[i % cats.length];
  const price = 280 + i * 17;
  SAMPLE_50_CAR_ITEMS.push({
    name: `Al-Saeedi Automotive SKU Edition ${String(i).padStart(2, '0')} (${cat})`,
    nameAr: `إصدار السعيدي للسيارات ${String(i).padStart(2, '0')} (${cat})`,
    category: cat,
    sku: `SAE-${String(i).padStart(3, '0')}`,
    price,
    discountedPrice: price - 40,
    stock: 12 + (i % 35),
    offersAllowed: i % 3 !== 0,
    productType: 'Physical',
    description: 'Al-Saeedi VIP automotive accessory — replace with real catalog rows.',
    image: SAMPLE_50_CAR_ITEMS[i % 4].image,
  });
}

/** Neutral demo catalog for non-coffee / non-flower stores. */
const SAMPLE_50_GENERIC_ITEMS: ParsedProductRow[] = [
  {
    name: 'Premium Store Product Sample 01',
    nameAr: 'منتج تجريبي للمتجر رقم 01',
    category: 'Store Products',
    sku: 'PRD-001',
    price: 99,
    discountedPrice: 85,
    stock: 25,
    offersAllowed: true,
    productType: 'Physical',
    description: 'Sample catalog row for CSV import testing. Replace with your real products.',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80'
  }
];

for (let i = 2; i <= 50; i++) {
  const price = 50 + i * 9;
  SAMPLE_50_GENERIC_ITEMS.push({
    name: `Premium Store Product Sample ${String(i).padStart(2, '0')}`,
    nameAr: `منتج تجريبي للمتجر رقم${String(i).padStart(2, '0')}`,
    category: 'Store Products',
    sku: `PRD-${String(i).padStart(3, '0')}`,
    price,
    discountedPrice: price - 15,
    stock: 10 + (i % 40),
    offersAllowed: i % 2 === 0,
    productType: 'Physical',
    description: 'Sample catalog row for CSV import testing. Replace with your real products.',
    image: SAMPLE_50_GENERIC_ITEMS[0].image
  });
}

function demoCatalogForVertical(vertical: DemoVertical): ParsedProductRow[] {
  if (vertical === 'coffee') return SAMPLE_50_COFFEE_ITEMS;
  if (vertical === 'flowers') return SAMPLE_50_FLOWER_ITEMS;
  if (vertical === 'cars') return SAMPLE_50_CAR_ITEMS;
  return SAMPLE_50_GENERIC_ITEMS;
}

function demoCopy(vertical: DemoVertical, locale: string) {
  const isAr = locale === 'ar';
  if (vertical === 'coffee') {
    return {
      step2Title: isAr ? 'تحميل 50 منتج قهوة جاهزة' : 'Download 50 Coffee Ready CSV',
      step2Desc: isAr
        ? 'ملف يحتوي على 50 منتج قهوة مختصة بأسعار وصور ورمز المنتج وتصنيفات'
        : 'Download pre-filled 50 specialty coffee catalog CSV to inspect or customize.',
      loadTitle: isAr ? 'معاينة واستيراد 50 منتج قهوة فوراً' : '1-Click Load 50 Coffee Catalog',
      loadDesc: isAr
        ? 'تجاوز اختيار الملف وقم بتعبئة 50 منتج قهوة ومعدات باريستا مباشرة بنقرة واحدة'
        : 'Instantly populate 50 specialty coffee and barista items into the preview table.',
      downloadToast: isAr
        ? 'تم تحميل كتالوج 50 منتج قهوة جاهز للاستيراد'
        : 'Downloaded complete 50-product coffee catalog ready for import!',
      loadToast: isAr
        ? 'تم تجهيز 50 منتج قهوة للمعاينة والاستيراد بنجاح'
        : 'Loaded 50 coffee products into preview! Click Confirm to import.',
      filePrefix: '50_coffee_products',
      templateFile: 'coffee_products_demo_template.csv',
      defaultCategory: 'Specialty Coffee Beans',
      defaultDescription: 'Specialty coffee product.',
    };
  }
  if (vertical === 'flowers') {
    return {
      step2Title: isAr ? 'تحميل 50 منتج ورود جاهزة' : 'Download 50 Flowers Ready CSV',
      step2Desc: isAr
        ? 'ملف يحتوي على 50 منتج ورود وهدايا بأسعار وصور ورمز المنتج وتصنيفات'
        : 'Download pre-filled 50 flowers catalog CSV to inspect or customize.',
      loadTitle: isAr ? 'معاينة واستيراد 50 منتج ورود فوراً' : '1-Click Load 50 Flowers Catalog',
      loadDesc: isAr
        ? 'تجاوز اختيار الملف وقم بتعبئة 50 منتج ورود وهدايا فخمة مباشرة بنقرة واحدة'
        : 'Instantly populate 50 luxury flowers and gift items into the preview table.',
      downloadToast: isAr
        ? 'تم تحميل كتالوج 50 منتج ورود جاهز للاستيراد'
        : 'Downloaded complete 50-product flowers catalog ready for import!',
      loadToast: isAr
        ? 'تم تجهيز 50 منتج ورود للمعاينة والاستيراد بنجاح'
        : 'Loaded 50 floral products into preview! Click Confirm to import.',
      filePrefix: '50_flowers_products',
      templateFile: 'flowers_products_demo_template.csv',
      defaultCategory: 'Luxury Hand Bouquets',
      defaultDescription: 'Premium fresh flower arrangement.',
    };
  }
  if (vertical === 'cars') {
    return {
      step2Title: isAr ? 'تحميل 50 منتج سيارات جاهزة' : 'Download 50 Automotive Ready CSV',
      step2Desc: isAr
        ? 'ملف يحتوي على تلابيس مقاعد وأرضيات ليزر ودايموند بأسعار وصور ورمز المنتج'
        : 'Pre-filled Al-Saeedi seat covers and floor mats CSV for import testing.',
      loadTitle: isAr ? 'معاينة واستيراد 50 منتج سيارات فوراً' : '1-Click Load 50 Automotive Catalog',
      loadDesc: isAr
        ? 'تعبئة 50 منتج تلبيس وأرضيات مباشرة في جدول المعاينة'
        : 'Instantly populate 50 automotive catalog rows into the preview table.',
      downloadToast: isAr
        ? 'تم تحميل كتالوج 50 منتج سيارات جاهز للاستيراد'
        : 'Downloaded complete 50-product automotive catalog ready for import!',
      loadToast: isAr
        ? 'تم تجهيز 50 منتج سيارات للمعاينة والاستيراد بنجاح'
        : 'Loaded 50 automotive products into preview! Click Confirm to import.',
      filePrefix: '50_alsaeedi_products',
      templateFile: 'alsaeedi_products_demo_template.csv',
      defaultCategory: 'VIP Seat Covers',
      defaultDescription: 'Al-Saeedi VIP automotive product.',
    };
  }
  return {
    step2Title: isAr ? 'تحميل 50 منتج جاهزة' : 'Download 50 Products Ready CSV',
    step2Desc: isAr
      ? 'ملف يحتوي على 50 منتج تجريبي بأسعار وصور ورمز المنتج وتصنيفات'
      : 'Download pre-filled 50-product catalog CSV to inspect or customize.',
    loadTitle: isAr ? 'معاينة واستيراد 50 منتج فوراً' : '1-Click Load 50 Products Catalog',
    loadDesc: isAr
      ? 'تجاوز اختيار الملف وقم بتعبئة 50 منتج تجريبي مباشرة بنقرة واحدة'
      : 'Instantly populate 50 sample products into the preview table.',
    downloadToast: isAr
      ? 'تم تحميل كتالوج 50 منتج جاهز للاستيراد'
      : 'Downloaded complete 50-product catalog ready for import!',
    loadToast: isAr
      ? 'تم تجهيز 50 منتج للمعاينة والاستيراد بنجاح'
      : 'Loaded 50 products into preview! Click Confirm to import.',
    filePrefix: '50_store_products',
    templateFile: 'store_products_demo_template.csv',
    defaultCategory: 'Store Products',
    defaultDescription: 'Premium store product.',
  };
}

export const BulkProductUploadModal: React.FC<BulkProductUploadModalProps> = ({
  isOpen,
  onClose,
  onImportProducts,
  currentProducts,
  storeName,
  storeId
}) => {
  const { t, locale, dir, money } = usePrefs();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'import' | 'export'>('import');
  const [parsedRows, setParsedRows] = useState<ParsedProductRow[]>([]);
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  if (!isOpen) return null;

  const vertical = resolveDemoVertical({ id: storeId, name: storeName });
  const demoCatalog = demoCatalogForVertical(vertical);
  const copy = demoCopy(vertical, locale);

  // 1. Download Demo Template CSV (Excel & Google Sheets compatible)
  const handleDownloadDemoTemplate = () => {
    const headers = [
      'Name',
      'Category',
      'SKU',
      'Price',
      'DiscountPrice',
      'Stock',
      'OffersAllowed',
      'ProductType',
      'Description',
      'ImageURL'
    ];

    const demoRows = demoCatalog.slice(0, 10).map((row) => [
      String(row.name ?? ''),
      String(row.category ?? ''),
      String(row.sku ?? ''),
      String(row.price ?? ''),
      String(row.discountedPrice || ''),
      String(row.stock ?? ''),
      row.offersAllowed ? 'Yes' : 'No',
      String(row.productType ?? ''),
      String(row.description ?? ''),
      String(row.image ?? ''),
    ]);
    downloadCsv(copy.templateFile, [headers, ...demoRows]);

    toast(
      locale === 'ar'
        ? 'تم تحميل نموذج ملف جداول جوجل أو إكسل التجريبي بنجاح'
        : 'Demo CSV template downloaded! You can open it in Google Sheets or Excel.',
      'success'
    );
  };

  // 2. Download Full 50-Item Catalog Demo File (store-vertical isolated)
  const handleDownload50CatalogCsv = () => {
    const headers = [
      'Name',
      'Category',
      'SKU',
      'Price',
      'DiscountPrice',
      'Stock',
      'OffersAllowed',
      'ProductType',
      'Description',
      'ImageURL'
    ];

    const fullRows = demoCatalog.map((row) => [
      String(row.name ?? ''),
      String(row.category ?? ''),
      String(row.sku ?? ''),
      String(row.price ?? ''),
      String(row.discountedPrice || ''),
      String(row.stock ?? ''),
      row.offersAllowed ? 'Yes' : 'No',
      String(row.productType ?? ''),
      String(row.description ?? ''),
      String(row.image ?? ''),
    ]);
    downloadCsv(`${copy.filePrefix}_ready.csv`, [headers, ...fullRows]);

    toast(copy.downloadToast, 'success');
  };

  // 3. One-Click Instant Load 50 Demo Products (same vertical only)
  const handleLoadDemo50Direct = () => {
    setParsedRows(demoCatalog);
    setUploadFileName(`${copy.filePrefix}_ready.csv`);
    toast(copy.loadToast, 'info');
  };

  // 4. File Drag & Drop / File Select Parser
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    parseCsvFile(file);
  };

  const parseCsvFile = (file: File) => {
    setUploadFileName(file.name);
    setIsProcessing(true);
    const reader = new FileReader();

    reader.onload = (evt) => {
      try {
        const text = (evt.target?.result as string) || '';
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (lines.length < 2) {
          toast(locale === 'ar' ? 'الملف لا يحتوي على بيانات كافية' : 'CSV contains no rows', 'error');
          setIsProcessing(false);
          return;
        }

        // Basic CSV parsing handling quotes
        const parseRow = (line: string): string[] => {
          const cells: string[] = [];
          let insideQuote = false;
          let entry = '';
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              insideQuote = !insideQuote;
            } else if (char === ',' && !insideQuote) {
              cells.push(entry.trim());
              entry = '';
            } else {
              entry += char;
            }
          }
          cells.push(entry.trim());
          return cells.map((c) => c.replace(/^"|"$/g, '').replace(/""/g, '"'));
        };

        const rows: ParsedProductRow[] = [];
        let skipped = 0;
        for (let i = 1; i < lines.length; i++) {
          const cols = parseRow(lines[i]);
          if (!cols[0]) continue;
          const name = cols[0];
          const category = (cols[1] || '').trim();
          const sku = (cols[2] || '').trim();
          const price = parseFloat(cols[3]);
          // Zero-mock: never invent price / stock / Unsplash demo images for missing cells.
          if (!Number.isFinite(price) || price < 0 || !sku) {
            skipped += 1;
            continue;
          }
          const discountedPrice = cols[4] ? parseFloat(cols[4]) : undefined;
          const stockRaw = cols[5] !== undefined && cols[5] !== '' ? parseInt(cols[5], 10) : 0;
          const stock = Number.isFinite(stockRaw) ? stockRaw : 0;
          const offersAllowed = (cols[6] || '').toLowerCase() !== 'no';
          const productType = cols[7] || 'Physical';
          const description = cols[8] || '';
          const image = cols[9] && cols[9].startsWith('http') ? cols[9] : '';

          rows.push({
            name,
            category: category || (locale === 'ar' ? 'غير مصنف' : 'Uncategorized'),
            sku,
            price,
            discountedPrice: Number.isFinite(discountedPrice as number) ? discountedPrice : undefined,
            stock,
            offersAllowed,
            productType,
            description,
            image
          });
        }
        if (skipped > 0) {
          toast(
            locale === 'ar'
              ? `تم تخطي ${skipped} صف (سعر أو رمز المنتج ناقص)`
              : `Skipped ${skipped} row(s) (missing price or SKU)`,
            'info',
          );
        }

        setParsedRows(rows);
        toast(
          locale === 'ar'
            ? `تم تحليل${rows.length}منتج بنجاح من الملف`
            : `Successfully parsed ${rows.length} products from ${file.name}`,
          'success'
        );
      } catch (err: any) {
        toast(err.message || 'Error parsing CSV', 'error');
      } finally {
        setIsProcessing(false);
      }
    };

    reader.readAsText(file, 'utf-8');
  };

  // 5. Commit Import to Tenant Context
  const handleCommitImport = () => {
    if (parsedRows.length === 0) {
      toast(locale === 'ar' ? 'لا توجد منتجات للاستيراد' : 'No products to import', 'error');
      return;
    }

    const newProducts: Omit<Product, 'id' | 'storeId' | 'publishedAt' | 'isStale'>[] = parsedRows.map((r) => ({
      name: r.name,
      nameAr: r.nameAr || r.name,
      sku: r.sku,
      category: r.category,
      price: r.price,
      discountedPrice: r.discountedPrice || null,
      stock: r.stock,
      status: 'published',
      isActive: true,
      image: r.image,
      tags: r.offersAllowed ? ['offers_allowed', 'bulk_imported'] : ['bulk_imported', 'no_offers'],
      productType: r.productType,
      description: r.description,
      descriptionAr: r.description,
      requiresShipping: true,
      trackInventory: true
    }));

    onImportProducts(newProducts);
    toast(
      locale === 'ar'
        ? `تم بنجاح استيراد ${newProducts.length} منتج إلى المتجر`
        : `🎉 Successfully imported ${newProducts.length} products to ${storeName}!`,
      'success'
    );
    onClose();
  };

  // 6. Export Current Products to CSV
  const handleExportExistingProducts = () => {
    if (currentProducts.length === 0) {
      toast(locale === 'ar' ? 'لا توجد منتجات للتصدير' : 'No existing products to export', 'error');
      return;
    }

    const headers = [
      'Name',
      'Category',
      'SKU',
      'Price',
      'DiscountPrice',
      'Stock',
      'Status',
      'OffersAllowed',
      'ProductType',
      'Description',
      'ImageURL'
    ];

    const rows = currentProducts.map((p) => {
      const offersAllowed = !p.tags?.includes('no_offers');
      return [
        String(p.name ?? ''),
        String(p.category || 'General'),
        String(p.sku ?? ''),
        String(p.price ?? ''),
        String(p.discountedPrice || ''),
        String(p.stock ?? ''),
        String(p.status ?? ''),
        offersAllowed ? 'Yes' : 'No',
        String(p.productType || 'Physical'),
        String(p.description || ''),
        String(p.image || ''),
      ];
    });

    downloadCsv(`${storeName.replace(/\s+/g, '_')}_products_export_${Date.now()}.csv`, [headers, ...rows]);

    toast(
      locale === 'ar'
        ? `تم تصدير ${currentProducts.length} منتج بنجاح إلى ملف جداول البيانات`
        : `Exported ${currentProducts.length} products to CSV file!`,
      'success'
    );
  };

  return (
    <GlobalModal
      onClose={onClose}
      dir={dir}
      aria-label={locale === 'ar' ? 'استيراد منتجات' : 'Import Products'}
    >
      <div
        lang={locale}
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden"
        style={{
          background: 'var(--surface, #ffffff)',
          borderColor: 'var(--border, #e2e8f0)',
          color: 'var(--text, #0f172a)'
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex items-center justify-between gap-4"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold"
              style={{ background: 'var(--icon-box-bg)', color: 'var(--accent)' }}
            >
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold flex items-center gap-2" style={{ color: 'var(--text)' }}>
                <span>{locale === 'ar' ? 'استيراد منتجات' : 'Import Products'}</span>
                <span
                  className="text-[11px] font-mono px-2 py-0.5 rounded-full font-bold border"
                  style={{
                    background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                    color: 'var(--accent)',
                    borderColor: 'var(--accent)',
                  }}
                >
                  {locale === 'ar' ? '+٥٠ منتج' : '50+ Products'}
                </span>
              </h2>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                {locale === 'ar'
                  ? 'استيراد ملف مفصول بفواصل متوافق مع جداول جوجل أو إكسل بضغطة واحدة وتحديد الأسعار والخصومات والأكواد'
                  : 'Import / Export 50+ products via Google Sheet or Excel CSV with custom categories, SKU, stock & discount codes'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher — modern segmented toggles */}
        <div className="px-6 pt-3 pb-1">
          <ModernSegmentedTabs
            accent="emerald"
            aria-label={locale === 'ar' ? 'استيراد وتصدير المنتجات' : 'Import and export products'}
            value={activeTab}
            onChange={setActiveTab}
            items={[
              {
                id: 'import',
                label: locale === 'ar' ? 'استيراد منتجات' : 'Import Products',
                icon: UploadCloud,
              },
              {
                id: 'export',
                label: locale === 'ar' ? 'تصدير الكتالوج إلى ملف مفصول بفواصل' : 'Export Catalog to CSV',
                icon: Download,
              },
            ]}
          />
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'import' ? (
            <>
              {/* Top Action Cards: Download Template / Instant 50 Items */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* 1. Download Demo Google Sheet template */}
                <div className="p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {locale === 'ar' ? 'الخطوة ١' : 'Step 1'}
                    </span>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {locale === 'ar' ? 'تحميل نموذج جداول جوجل / إكسل' : 'Download Demo Sheet Template'}
                    </h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {locale === 'ar'
                        ? 'نموذج ملف مفصول بفواصل جاهز لتعديله في جداول جوجل أو إكسل ثم تصديره'
                        : 'Clean template with header columns: Title, Category, SKU, Price, Discount, Stock, Offers.'}
                    </p>
                  </div>
                  <button
                    onClick={handleDownloadDemoTemplate}
                    className="w-full py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{locale === 'ar' ? 'تحميل الملف التجريبي المفصول بفواصل' : 'Download Sample CSV'}</span>
                  </button>
                </div>

                {/* 2. Download 50 Items Catalog */}
                <div className="p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                      {locale === 'ar' ? 'الخطوة ٢ (تجريبي)' : 'Step 2 (Demo)'}
                    </span>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {copy.step2Title}
                    </h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {copy.step2Desc}
                    </p>
                  </div>
                  <button
                    onClick={handleDownload50CatalogCsv}
                    className="w-full py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-500" />
                    <span>{locale === 'ar' ? 'تحميل ٥٠ منتجاً (ملف مفصول بفواصل)' : 'Download 50 Products CSV'}</span>
                  </button>
                </div>

                {/* 3. 1-Click Fast Preview 50 Items */}
                <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/20 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {locale === 'ar' ? 'اختبار سريع بنقرة واحدة' : 'Quick 1-Click Test'}
                    </span>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {copy.loadTitle}
                    </h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {copy.loadDesc}
                    </p>
                  </div>
                  <button
                    onClick={handleLoadDemo50Direct}
                    className="w-full py-2 px-3 rounded-xl unity-btn-primary text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{locale === 'ar' ? 'تجهيز 50 منتج الآن' : 'Load 50 Products Now'}</span>
                  </button>
                </div>
              </div>

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-8 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-3xl bg-slate-50/50 dark:bg-slate-900/40 text-center flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform shadow-sm">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                    {uploadFileName
                      ? `${locale === 'ar' ? 'الملف المحدد:' : 'Selected File:'} ${uploadFileName}`
                      : locale === 'ar'
                      ? 'اسحب وأفلت الملف المفصول بفواصل هنا، أو انقر للاختيار'
                      : 'Drag & Drop CSV file here, or click to browse'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {locale === 'ar'
                      ? 'يدعم الملفات المفصولة بفواصل المصدرة من جداول جوجل أو مايكروسوفت إكسل حتى أكثر من ٥٠ منتجاً'
                      : 'Supports .CSV format from Google Sheets or Excel (up to 50+ items at once)'}
                  </p>
                </div>
              </div>

              {/* Preview Table if rows exist */}
              {parsedRows.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {locale === 'ar'
                          ? `جاهز للاستيراد: ${parsedRows.length} منتج مصنف`
                          : `Ready for Import: ${parsedRows.length} Products Parsed`}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setParsedRows([]);
                        setUploadFileName('');
                      }}
                      className="text-xs text-rose-500 hover:underline cursor-pointer"
                    >
                      {locale === 'ar' ? 'مسح المعاينة' : 'Clear Preview'}
                    </button>
                  </div>

                  <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
                    <table className="w-full text-xs text-left rtl:text-right">
                      <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 font-bold sticky top-0 z-10">
                        <tr>
                          <th className="py-2.5 px-3">#</th>
                          <th className="py-2.5 px-3">{locale === 'ar' ? 'المنتج والصورة' : 'Product & Image'}</th>
                          <th className="py-2.5 px-3">{locale === 'ar' ? 'التصنيف' : 'Category'}</th>
                          <th className="py-2.5 px-3">{locale === 'ar' ? 'رمز المنتج' : 'SKU'}</th>
                          <th className="py-2.5 px-3">{locale === 'ar' ? 'السعر' : 'Price'}</th>
                          <th className="py-2.5 px-3">{locale === 'ar' ? 'سعر الخصم' : 'Discount'}</th>
                          <th className="py-2.5 px-3">{locale === 'ar' ? 'المخزون' : 'Stock'}</th>
                          <th className="py-2.5 px-3">{locale === 'ar' ? 'كود العرض' : 'Offers Allowed'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                        {parsedRows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-mono text-[11px] text-slate-400">{idx + 1}</td>
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-2">
                                <img
                                  src={row.image}
                                  alt={row.name}
                                  className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                                  onError={(e) => {
                                    (e.target as any).src =
                                      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=120&q=80';
                                  }}
                                />
                                <span className="font-semibold line-clamp-1 max-w-[200px]" title={row.name}>
                                  {row.name}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-medium">
                                {row.category}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-mono text-[11px] text-slate-500">{row.sku}</td>
                            <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-100">
                              {money(row.price)}
                            </td>
                            <td className="py-2 px-3 text-emerald-600 dark:text-emerald-400 font-bold">
                              {row.discountedPrice ? money(row.discountedPrice) : '—'}
                            </td>
                            <td className="py-2 px-3 font-semibold text-slate-600 dark:text-slate-300">
                              {row.stock}
                            </td>
                            <td className="py-2 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  row.offersAllowed
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                }`}
                              >
                                {row.offersAllowed ? 'Allowed' : 'No Offers'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Export Existing Tab */
            <div className="space-y-6 text-center py-6">
              <div className="w-16 h-16 rounded-3xl bg-blue-500/10 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center">
                <FileSpreadsheet className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">
                  {locale === 'ar' ? 'تصدير كتالوج المنتجات الحالي' : 'Export Current Store Catalog'}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {locale === 'ar'
                    ? `سيتم تصدير جميع منتجات متجر${storeName}البالغ عددها${currentProducts.length}منتج إلى ملف جداول البيانات يحتوي على الأسعار، الخصومات، كود العرض، روابط الصور، والمخزون.`
                    : `Export all ${currentProducts.length} products currently active in ${storeName} to a CSV file ready for Google Sheets or Excel.`}
                </p>
              </div>

              <div className="inline-flex items-center gap-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl text-xs">
                <div className="text-left rtl:text-right">
                  <span className="block font-bold text-slate-700 dark:text-slate-200">
                    {locale === 'ar' ? 'إجمالي المنتجات' : 'Total Products'}
                  </span>
                  <span className="text-xl font-extrabold text-emerald-600">{currentProducts.length}</span>
                </div>
                <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
                <div className="text-left rtl:text-right">
                  <span className="block font-bold text-slate-700 dark:text-slate-200">
                    {locale === 'ar' ? 'المتجر المستهدف' : 'Target Store'}
                  </span>
                  <span className="text-sm font-bold text-slate-600 dark:text-slate-400">{storeName}</span>
                </div>
              </div>

              <div>
                <button
                  onClick={handleExportExistingProducts}
                  className="py-3 px-6 rounded-2xl unity-btn-primary text-white font-extrabold text-xs inline-flex items-center gap-2 shadow-lg hover:shadow-xl transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {locale === 'ar'
                      ? `تحميل ملف جداول البيانات (${currentProducts.length}منتج)`
                      : `Download CSV Catalog (${currentProducts.length} Items)`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {activeTab === 'import' && parsedRows.length > 0 && (
              <span>
                {locale === 'ar'
                  ? `سيتم إضافة${parsedRows.length}منتج إلى المتجر الحالي (${storeName})`
                  : `Adding ${parsedRows.length} products to active store catalog`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="py-2 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            >
              {locale === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>

            {activeTab === 'import' && (
              <button
                onClick={handleCommitImport}
                disabled={parsedRows.length === 0}
                className="py-2.5 px-5 rounded-xl unity-btn-primary disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-extrabold flex items-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {locale === 'ar'
                    ? `تأكيد واستيراد ${parsedRows.length} منتج إلى المتجر`
                    : `Confirm & Import ${parsedRows.length} Products`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </GlobalModal>
  );
};
