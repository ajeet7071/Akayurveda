export type Language = 'hi' | 'en';

export type LegalPageView =
  | 'terms'
  | 'privacy'
  | 'refund'
  | 'shipping'
  | 'contact'
  | 'about';

export type PageView =
  | 'home'
  | 'herbs'
  | 'blog'
  | 'consult'
  | 'help'
  | 'account'
  | 'admin'
  | 'track'
  | LegalPageView;

export type ProductCategory = 'chyawanprash' | 'churna' | 'elixir' | 'herbs';

export interface Product {
  id: string;
  nameEn: string;
  nameHi: string;
  category: ProductCategory;
  price: number;
  mrp: number;
  weight: string;
  stock: number;
  featured: boolean;
  active: boolean;
  descriptionEn: string;
  descriptionHi: string;
  imageUrl: string;
  highlightsEn?: string[];
  highlightsHi?: string[];
  dosageEn?: string;
  dosageHi?: string;
  updatedAt?: unknown;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Herb {
  id: string;
  nameEn: string;
  nameHi: string;
  sanskritName: string;
  botanicalName: string;
  dosha: 'tridosha' | 'vata-kapha' | 'pitta-kapha' | 'vata-pitta';
  inChyawanprash: boolean;
  summaryEn: string;
  summaryHi: string;
  benefitsEn: string[];
  benefitsHi: string[];
  usageEn: string;
  usageHi: string;
  seasonEn: string;
  seasonHi: string;
}

export interface BlogPost {
  id: string;
  titleEn: string;
  titleHi: string;
  categoryEn: string;
  categoryHi: string;
  dateEn: string;
  dateHi: string;
  readTimeEn: string;
  readTimeHi: string;
  authorEn: string;
  authorHi: string;
  excerptEn: string;
  excerptHi: string;
  bodyEn: string[];
  bodyHi: string[];
  imageUrl: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  dosha: 'balanced' | 'vata' | 'pitta' | 'kapha';
  avatarAccent: 'forest' | 'saffron' | 'sandal' | 'tulsi';
  rewardPoints: number;
  mfaEnabled: boolean;
  mfaPinHash: string;
  notifyOrders: boolean;
  notifyWellness: boolean;
  notifyRefills: boolean;
  notifyOffers: boolean;
  bookmarkedHerbs: string[];
  wishlist?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod';
export type PaymentStatus = 'paid' | 'cod_pending' | 'refunded';
export type OrderStatus =
  | 'confirmed'
  | 'packed'
  | 'dispatched'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface OrderRecord {
  id: string;
  userId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  itemSummary: string;
  itemSkuMap?: string;
  itemCount: number;
  subtotal: number;
  discount: number;
  pointsRedeemed: number;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  orderStatus: OrderStatus;
  trackingNote: string;
  courierName?: string;
  awbNumber?: string;
  courierTrackingUrl?: string;
  currentHub?: string;
  estimatedDelivery?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReviewRecord {
  id: string;
  userId: string;
  userName: string;
  productId: string;
  productName: string;
  rating: number;
  comment: string;
  helpfulCount: number;
  verifiedPurchase: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConsultationThread {
  id: string;
  userId: string;
  userName: string;
  topic: string;
  status: 'open' | 'answered' | 'closed';
  lastMessage: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConsultationMessage {
  id: string;
  threadOwnerId: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'vaidya';
  text: string;
  createdAt?: unknown;
}

export interface UserActivity {
  id: string;
  userId: string;
  actionType: 'order' | 'review' | 'consult' | 'reward' | 'security' | 'backup';
  title: string;
  detail: string;
  pointsDelta: number;
  createdAt?: unknown;
}

export interface BackupRecord {
  id: string;
  createdBy: string;
  schedule: 'manual' | 'daily' | 'weekly';
  scope: string;
  orderCount: number;
  productCount: number;
  reviewCount: number;
  checksum: string;
  createdAt?: unknown;
}

export interface LoyaltyCoupon {
  id: string;
  userId: string;
  code: string;
  titleEn: string;
  titleHi: string;
  discountAmount: number;
  minOrderAmount: number;
  pointsSpent: number;
  status: 'active' | 'used';
  usedOrderNumber: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
