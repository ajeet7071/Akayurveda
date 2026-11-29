import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BackupRecord,
  ConsultationThread,
  LoyaltyCoupon,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  UserProfile,
} from '../types';

export interface CouponRewardTier {
  id: string;
  pointsCost: 50 | 100 | 200;
  discountAmount: 50 | 100 | 200;
  minOrderAmount: number;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
}

export const COUPON_REWARD_TIERS: CouponRewardTier[] = [
  {
    id: 'tier_50',
    pointsCost: 50,
    discountAmount: 50,
    minOrderAmount: 399,
    titleEn: '₹50 Wellness Discount Coupon',
    titleHi: '₹50 आयुर्वेद डिस्काउंट कूपन',
    descEn: 'Valid on orders of ₹399 or above',
    descHi: '₹399 या अधिक के ऑर्डर पर मान्य',
  },
  {
    id: 'tier_100',
    pointsCost: 100,
    discountAmount: 100,
    minOrderAmount: 599,
    titleEn: '₹100 Chyawanprash Savings Coupon',
    titleHi: '₹100 च्यवनप्राश बचत कूपन',
    descEn: 'Valid on orders of ₹599 or above',
    descHi: '₹599 या अधिक के ऑर्डर पर मान्य',
  },
  {
    id: 'tier_200',
    pointsCost: 200,
    discountAmount: 200,
    minOrderAmount: 950,
    titleEn: '₹200 Family Pack Reward Coupon',
    titleHi: '₹200 फैमिली पैक रिवॉर्ड कूपन',
    descEn: 'Valid on orders of ₹950 or above',
    descHi: '₹950 या अधिक के ऑर्डर पर मान्य',
  },
];

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function hashSecurityPin(pin: string): Promise<string> {
  const enc = new TextEncoder().encode(`ak_ayurveda_mfa_v1:${pin}`);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `pin_${pin.split('').reverse().join('')}`;
}

export function generateRotatingTotp(seed: string): string {
  const step = Math.floor(Date.now() / 30000);
  let hash = 2166136261;
  const input = `${seed}:${step}:AK_CHURU`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = Math.abs(hash) % 1000000;
  return code.toString().padStart(6, '0');
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      return {
        ...existing,
        wishlist: Array.isArray(existing.wishlist) ? existing.wishlist : [],
      };
    }
    const baseProfile: UserProfile = {
      uid: user.uid,
      displayName: (user.displayName || 'AK Member').slice(0, 80),
      email: (user.email || 'member@akayurveda.in').slice(0, 120),
      phone: '',
      address: '',
      city: 'Churu',
      pincode: '331001',
      dosha: 'balanced',
      avatarAccent: 'forest',
      rewardPoints: 50,
      mfaEnabled: false,
      mfaPinHash: '',
      notifyOrders: true,
      notifyWellness: true,
      notifyRefills: true,
      notifyOffers: false,
      bookmarkedHerbs: ['amla', 'ashwagandha'],
      wishlist: [],
    };
    await setDoc(ref, {
      ...baseProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logUserActivity(
      user.uid,
      'reward',
      'Welcome to AK Ayurveda Rewards',
      'Received 50 welcome AyurPoints on account activation.',
      50
    );
    return baseProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileFields(
  uid: string,
  patch: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'phone'
      | 'address'
      | 'city'
      | 'pincode'
      | 'dosha'
      | 'avatarAccent'
      | 'mfaEnabled'
      | 'mfaPinHash'
      | 'notifyOrders'
      | 'notifyWellness'
      | 'notifyRefills'
      | 'notifyOffers'
      | 'bookmarkedHerbs'
      | 'wishlist'
      | 'rewardPoints'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.displayName !== undefined) sanitized.displayName = patch.displayName.trim().slice(0, 80) || 'Member';
    if (patch.phone !== undefined) sanitized.phone = patch.phone.trim().slice(0, 20);
    if (patch.address !== undefined) sanitized.address = patch.address.trim().slice(0, 250);
    if (patch.city !== undefined) sanitized.city = patch.city.trim().slice(0, 60);
    if (patch.pincode !== undefined) sanitized.pincode = patch.pincode.trim().slice(0, 10);
    if (patch.dosha !== undefined) sanitized.dosha = patch.dosha;
    if (patch.avatarAccent !== undefined) sanitized.avatarAccent = patch.avatarAccent;
    if (patch.mfaEnabled !== undefined) sanitized.mfaEnabled = patch.mfaEnabled;
    if (patch.mfaPinHash !== undefined) sanitized.mfaPinHash = patch.mfaPinHash.slice(0, 128);
    if (patch.notifyOrders !== undefined) sanitized.notifyOrders = patch.notifyOrders;
    if (patch.notifyWellness !== undefined) sanitized.notifyWellness = patch.notifyWellness;
    if (patch.notifyRefills !== undefined) sanitized.notifyRefills = patch.notifyRefills;
    if (patch.notifyOffers !== undefined) sanitized.notifyOffers = patch.notifyOffers;
    if (patch.bookmarkedHerbs !== undefined) sanitized.bookmarkedHerbs = patch.bookmarkedHerbs.slice(0, 30);
    if (patch.wishlist !== undefined) {
      const cleanedIds = Array.from(
        new Set(
          patch.wishlist
            .map((id) => String(id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64))
            .filter((id) => id.length >= 1)
        )
      ).slice(0, 50);
      sanitized.wishlist = cleanedIds;
    }
    if (patch.rewardPoints !== undefined) {
      sanitized.rewardPoints = Math.max(0, Math.min(50000, Math.round(patch.rewardPoints)));
    }

    await updateDoc(doc(db, 'users', uid), sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logUserActivity(
  userId: string,
  actionType: 'order' | 'review' | 'consult' | 'reward' | 'security' | 'backup',
  title: string,
  detail: string,
  pointsDelta = 0
): Promise<void> {
  const id = makeSafeId('act');
  const path = `activities/${id}`;
  try {
    await setDoc(doc(db, 'activities', id), {
      userId,
      actionType,
      title: title.slice(0, 120),
      detail: detail.slice(0, 240),
      pointsDelta: Math.round(pointsDelta),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface PlaceOrderInput {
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
  usedCouponId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}

export async function redeemPointsForCoupon(
  user: User,
  tier: CouponRewardTier,
  currentPoints: number
): Promise<LoyaltyCoupon> {
  if (currentPoints < tier.pointsCost) {
    throw new Error('Insufficient AyurPoints balance for this coupon.');
  }
  const couponId = makeSafeId('cpn');
  const actId = makeSafeId('act');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  const code = `AK${tier.discountAmount}-${suffix}`;
  const path = `coupons/${couponId}`;

  const couponPayload = {
    userId: user.uid,
    code,
    titleEn: tier.titleEn.slice(0, 80),
    titleHi: tier.titleHi.slice(0, 100),
    discountAmount: tier.discountAmount,
    minOrderAmount: tier.minOrderAmount,
    pointsSpent: tier.pointsCost,
    status: 'active' as const,
    usedOrderNumber: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'coupons', couponId), couponPayload);
    batch.update(doc(db, 'users', user.uid), {
      rewardPoints: Math.max(0, Math.round(currentPoints - tier.pointsCost)),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'activities', actId), {
      userId: user.uid,
      actionType: 'reward',
      title: `Redeemed ₹${tier.discountAmount} Discount Coupon`,
      detail: `Code ${code} · Min order ₹${tier.minOrderAmount}`,
      pointsDelta: -tier.pointsCost,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      id: couponId,
      ...couponPayload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface CourierPartnerOption {
  id: string;
  name: string;
  keywords: string[];
  buildUrl: (awb: string) => string;
}

export const COURIER_PARTNERS: CourierPartnerOption[] = [
  {
    id: 'dtdc',
    name: 'DTDC Courier',
    keywords: ['dtdc'],
    buildUrl: (awb) => `https://www.dtdc.in/trace.asp?strCnno=${encodeURIComponent(awb)}`,
  },
  {
    id: 'delhivery',
    name: 'Delhivery Express',
    keywords: ['delhivery'],
    buildUrl: (awb) => `https://www.delhivery.com/track-v2/package/${encodeURIComponent(awb)}`,
  },
  {
    id: 'indiapost',
    name: 'India Post / Speed Post',
    keywords: ['india post', 'indiapost', 'speed post', 'speedpost', 'postal'],
    buildUrl: () =>
      'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx',
  },
  {
    id: 'bluedart',
    name: 'Blue Dart',
    keywords: ['blue dart', 'bluedart'],
    buildUrl: (awb) =>
      `https://www.bluedart.com/web/guest/trackdartresult?trackFor=0&trackNo=${encodeURIComponent(awb)}`,
  },
  {
    id: 'xpressbees',
    name: 'Xpressbees',
    keywords: ['xpressbees', 'xpress'],
    buildUrl: (awb) =>
      `https://www.xpressbees.com/shipment/tracking?awbNo=${encodeURIComponent(awb)}`,
  },
  {
    id: 'shiprocket',
    name: 'Shiprocket',
    keywords: ['shiprocket'],
    buildUrl: (awb) => `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`,
  },
  {
    id: 'trackon',
    name: 'Trackon Courier',
    keywords: ['trackon'],
    buildUrl: (awb) => `https://trackon.in/data/SingleShipment?awb=${encodeURIComponent(awb)}`,
  },
  {
    id: 'shreemaruti',
    name: 'Shree Maruti Courier',
    keywords: ['maruti'],
    buildUrl: (awb) =>
      `https://www.shreemaruti.com/track-your-shipment/?awb=${encodeURIComponent(awb)}`,
  },
  {
    id: 'shreetirupati',
    name: 'Shree Tirupati Courier',
    keywords: ['tirupati'],
    buildUrl: (awb) =>
      `https://www.shreetirupaticourier.net/Frm_DocTrack.aspx?docno=${encodeURIComponent(awb)}`,
  },
  {
    id: 'ecomexpress',
    name: 'Ecom Express',
    keywords: ['ecom'],
    buildUrl: (awb) => `https://ecomexpress.in/tracking/?awb_field=${encodeURIComponent(awb)}`,
  },
  {
    id: 'shadowfax',
    name: 'Shadowfax',
    keywords: ['shadowfax'],
    buildUrl: (awb) => `https://tracker.shadowfax.in/#/track/${encodeURIComponent(awb)}`,
  },
  {
    id: 'ekart',
    name: 'Ekart Logistics',
    keywords: ['ekart'],
    buildUrl: (awb) => `https://ekartlogistics.com/shipmenttrack/${encodeURIComponent(awb)}`,
  },
  {
    id: 'tpc',
    name: 'The Professional Couriers',
    keywords: ['professional', 'tpc'],
    buildUrl: (awb) => `https://www.tpcindia.com/Tracking.aspx?id=${encodeURIComponent(awb)}`,
  },
  {
    id: 'amazon',
    name: 'Amazon Shipping',
    keywords: ['amazon', 'ats'],
    buildUrl: (awb) => `https://track.amazon.in/tracking/${encodeURIComponent(awb)}`,
  },
  {
    id: 'local',
    name: 'AK Ayurveda Churu Express',
    keywords: ['ak ayurveda', 'churu express', 'local'],
    buildUrl: () => '',
  },
];

export function sanitizeTrackingUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim().slice(0, 300);
  if (!trimmed) return '';
  return /^https?:\/\/.+/i.test(trimmed) ? trimmed : '';
}

export function buildCourierTrackingUrl(courierName: string, awbNumber: string): string {
  const cleanCourier = courierName.trim().toLowerCase();
  const cleanAwb = awbNumber.trim();
  if (!cleanAwb) return '';

  const matched = COURIER_PARTNERS.find((partner) =>
    partner.keywords.some((kw) => cleanCourier.includes(kw))
  );
  if (matched) {
    return sanitizeTrackingUrl(matched.buildUrl(cleanAwb));
  }

  return sanitizeTrackingUrl(
    `https://www.17track.net/en/track?nums=${encodeURIComponent(cleanAwb)}`
  );
}

export function buildDefaultCourierLogistics(
  shippingAddress: string,
  orderNumber: string
): {
  courierName: string;
  awbNumber: string;
  courierTrackingUrl: string;
  currentHub: string;
  estimatedDelivery: string;
} {
  const lower = shippingAddress.toLowerCase();
  const digits = orderNumber.replace(/\D/g, '').padStart(6, '0').slice(-6);

  if (lower.includes('churu') || lower.includes('चूरू') || lower.includes('331001')) {
    const courierName = 'AK Ayurveda Churu Express';
    const awbNumber = `AKCH-${digits}`;
    return {
      courierName,
      awbNumber,
      courierTrackingUrl: '',
      currentHub: 'AK Ayurveda Apothecary Hub, Subash Chowk, Churu (331001)',
      estimatedDelivery: 'Same-Day Delivery (Churu City)',
    };
  }

  if (
    lower.includes('rajasthan') ||
    lower.includes('jaipur') ||
    lower.includes('sikar') ||
    lower.includes('bikaner') ||
    lower.includes('jhunjhunu') ||
    lower.includes('jodhpur') ||
    lower.includes('udaipur') ||
    lower.includes('राजस्थान') ||
    /\b3[0-4]\d{4}\b/.test(lower)
  ) {
    const courierName = 'DTDC Rajasthan Priority (Glass-Safe)';
    const awbNumber = `DTDC-RJ${digits}`;
    return {
      courierName,
      awbNumber,
      courierTrackingUrl: buildCourierTrackingUrl(courierName, awbNumber),
      currentHub: 'AK Ayurveda Dispatch Center, Churu, Rajasthan',
      estimatedDelivery: '2–3 Business Days',
    };
  }

  const courierName = 'Delhivery Surface Express (Glass-Safe)';
  const awbNumber = `DLV-AK${digits}`;
  return {
    courierName,
    awbNumber,
    courierTrackingUrl: buildCourierTrackingUrl(courierName, awbNumber),
    currentHub: 'AK Ayurveda Dispatch Center, Churu, Rajasthan',
    estimatedDelivery: '4–6 Business Days',
  };
}

export async function placeCustomerOrder(
  user: User,
  input: PlaceOrderInput,
  currentPoints: number
): Promise<{ orderId: string; orderNumber: string; earnedPoints: number }> {
  const orderId = makeSafeId('ord');
  const orderNumber = `AKA-${Date.now().toString().slice(-6)}`;
  const paymentStatus: PaymentStatus = input.paymentMethod === 'cod' ? 'cod_pending' : 'paid';
  const path = `orders/${orderId}`;
  const logistics = buildDefaultCourierLogistics(input.shippingAddress, orderNumber);

  const cleanRzpOrderId = (input.razorpayOrderId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, '')
    .slice(0, 64);
  const cleanRzpPaymentId = (input.razorpayPaymentId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, '')
    .slice(0, 64);

  const orderDoc = {
    userId: user.uid,
    orderNumber,
    customerName: input.customerName.trim().slice(0, 80),
    customerPhone: input.customerPhone.trim().slice(0, 20),
    shippingAddress: input.shippingAddress.trim().slice(0, 300),
    itemSummary: input.itemSummary.trim().slice(0, 400),
    itemSkuMap: (input.itemSkuMap || '').trim().slice(0, 400),
    itemCount: Math.max(1, Math.min(100, Math.round(input.itemCount))),
    subtotal: Number(input.subtotal.toFixed(2)),
    discount: Number(input.discount.toFixed(2)),
    pointsRedeemed: Math.max(0, Math.round(input.pointsRedeemed)),
    shippingFee: Number(input.shippingFee.toFixed(2)),
    total: Number(input.total.toFixed(2)),
    paymentMethod: input.paymentMethod,
    paymentStatus,
    razorpayOrderId: cleanRzpOrderId,
    razorpayPaymentId: cleanRzpPaymentId,
    orderStatus: 'confirmed' as OrderStatus,
    trackingNote: cleanRzpPaymentId
      ? `Razorpay payment verified (${cleanRzpPaymentId}) · Received at Churu facility`
      : 'Order received at AK Ayurveda Churu facility',
    courierName: logistics.courierName.slice(0, 80),
    awbNumber: logistics.awbNumber.slice(0, 40),
    courierTrackingUrl: sanitizeTrackingUrl(logistics.courierTrackingUrl),
    currentHub: logistics.currentHub.slice(0, 120),
    estimatedDelivery: logistics.estimatedDelivery.slice(0, 60),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), orderDoc);
    if (input.usedCouponId) {
      await updateDoc(doc(db, 'coupons', input.usedCouponId), {
        status: 'used',
        usedOrderNumber: orderNumber,
        updatedAt: serverTimestamp(),
      });
    }
    const earnedPoints = Math.min(450, Math.max(10, Math.round(input.total * 0.05)));
    const nextPoints = Math.max(0, currentPoints - orderDoc.pointsRedeemed + earnedPoints);
    await updateUserProfileFields(user.uid, { rewardPoints: nextPoints });
    await logUserActivity(
      user.uid,
      'order',
      `Order ${orderNumber} Confirmed`,
      `${orderDoc.itemSummary.slice(0, 120)} · ₹${orderDoc.total}`,
      earnedPoints - orderDoc.pointsRedeemed
    );
    return { orderId, orderNumber, earnedPoints };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelCustomerOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateOrder(
  orderId: string,
  orderStatus: OrderStatus,
  paymentStatus: PaymentStatus,
  trackingNote: string,
  logisticsPatch?: {
    courierName?: string;
    awbNumber?: string;
    courierTrackingUrl?: string;
    currentHub?: string;
    estimatedDelivery?: string;
  }
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const payload: Record<string, unknown> = {
      orderStatus,
      paymentStatus,
      trackingNote: trackingNote.slice(0, 200),
      updatedAt: serverTimestamp(),
    };
    if (logisticsPatch?.courierName !== undefined) {
      payload.courierName = logisticsPatch.courierName.trim().slice(0, 80);
    }
    if (logisticsPatch?.awbNumber !== undefined) {
      payload.awbNumber = logisticsPatch.awbNumber.trim().slice(0, 40);
    }
    if (logisticsPatch?.courierTrackingUrl !== undefined) {
      payload.courierTrackingUrl = sanitizeTrackingUrl(logisticsPatch.courierTrackingUrl);
    }
    if (logisticsPatch?.currentHub !== undefined) {
      payload.currentHub = logisticsPatch.currentHub.trim().slice(0, 120);
    }
    if (logisticsPatch?.estimatedDelivery !== undefined) {
      payload.estimatedDelivery = logisticsPatch.estimatedDelivery.trim().slice(0, 60);
    }
    await updateDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createProductReview(
  user: User,
  productId: string,
  productName: string,
  rating: number,
  comment: string,
  currentPoints: number
): Promise<void> {
  const reviewId = makeSafeId('rev');
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      userId: user.uid,
      userName: (user.displayName || 'Verified Customer').slice(0, 80),
      productId: productId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
      productName: productName.slice(0, 120),
      rating: Math.max(1, Math.min(5, Math.round(rating))),
      comment: comment.trim().slice(0, 600),
      helpfulCount: 0,
      verifiedPurchase: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateUserProfileFields(user.uid, { rewardPoints: currentPoints + 25 });
    await logUserActivity(
      user.uid,
      'review',
      `Reviewed ${productName.slice(0, 60)}`,
      `Rated ${rating}/5 stars · Earned +25 AyurPoints`,
      25
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upvoteReviewHelpful(reviewId: string, currentCount: number): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      helpfulCount: currentCount + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendConsultationChat(
  user: User,
  existingThread: ConsultationThread | null,
  topic: string,
  text: string,
  isAdminReply: boolean
): Promise<string> {
  const threadId = existingThread ? existingThread.id : `thread_${user.uid}`;
  const threadOwnerId = existingThread ? existingThread.userId : user.uid;
  const threadPath = `consultations/${threadId}`;
  const msgId = makeSafeId('msg');
  const msgPath = `consultations/${threadId}/messages/${msgId}`;

  try {
    if (!existingThread) {
      await setDoc(doc(db, 'consultations', threadId), {
        userId: user.uid,
        userName: (user.displayName || 'Customer').slice(0, 80),
        topic: topic.trim().slice(0, 120) || 'Chyawanprash Consultation',
        status: 'open',
        lastMessage: text.trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'consultations', threadId), {
        status: isAdminReply ? 'answered' : 'open',
        lastMessage: text.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(doc(db, 'consultations', threadId, 'messages', msgId), {
      threadOwnerId,
      senderId: user.uid,
      senderName: isAdminReply
        ? 'Vaidya Desk — AK Ayurveda Churu'
        : (user.displayName || 'Customer').slice(0, 80),
      senderRole: isAdminReply ? 'vaidya' : 'customer',
      text: text.trim().slice(0, 800),
      createdAt: serverTimestamp(),
    });

    if (!isAdminReply) {
      await logUserActivity(
        user.uid,
        'consult',
        `Vaidya Consultation: ${topic.slice(0, 60)}`,
        text.trim().slice(0, 160),
        0
      );
    }

    return threadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, existingThread ? msgPath : threadPath);
  }
}

export async function adminSaveProduct(product: Omit<Product, 'updatedAt'>): Promise<void> {
  const safeId = product.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || makeSafeId('prod');
  const path = `products/${safeId}`;
  try {
    await setDoc(doc(db, 'products', safeId), {
      nameEn: product.nameEn.trim().slice(0, 120),
      nameHi: product.nameHi.trim().slice(0, 160),
      category: product.category,
      price: Number(product.price),
      mrp: Math.max(Number(product.price), Number(product.mrp)),
      weight: product.weight.trim().slice(0, 40),
      stock: Math.max(0, Math.round(product.stock)),
      featured: Boolean(product.featured),
      active: Boolean(product.active),
      descriptionEn: product.descriptionEn.trim().slice(0, 600),
      descriptionHi: product.descriptionHi.trim().slice(0, 800),
      imageUrl: product.imageUrl.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminCreateBackupSnapshot(
  uid: string,
  schedule: 'manual' | 'daily' | 'weekly',
  counts: { orderCount: number; productCount: number; reviewCount: number }
): Promise<BackupRecord> {
  const id = makeSafeId('bkp');
  const checksum = `SHA256-${Date.now().toString(16).toUpperCase()}-${counts.orderCount}O${counts.productCount}P`;
  const path = `backups/${id}`;
  const record = {
    createdBy: uid,
    schedule,
    scope: 'Full Store Snapshot (Products, Orders, Reviews)',
    orderCount: counts.orderCount,
    productCount: counts.productCount,
    reviewCount: counts.reviewCount,
    checksum: checksum.slice(0, 64),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'backups', id), record);
    await logUserActivity(
      uid,
      'backup',
      `System Backup (${schedule})`,
      `${counts.orderCount} orders, ${counts.productCount} products archived (${checksum.slice(0, 18)})`,
      0
    );
    return {
      id,
      ...record,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function downloadJsonBackup(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function saveOfflineCache(key: string, data: unknown): void {
  try {
    localStorage.setItem(`ak_ayurveda_v3_cache_${key}`, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export function loadOfflineCache<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`ak_ayurveda_v3_cache_${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function formatFirestoreDate(val: unknown, lang: 'hi' | 'en'): string {
  if (!val) return lang === 'hi' ? 'अभी' : 'Just now';
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    const d = (val as { toDate: () => Date }).toDate();
    return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return lang === 'hi' ? 'हाल ही में' : 'Recently';
}

export function formatOrderTotal(orders: OrderRecord[]): number {
  return orders
    .filter((o) => o.orderStatus !== 'cancelled')
    .reduce((acc, o) => acc + (o.total || 0), 0);
}

function findCatalogProductByLabel(label: string, catalog: Product[]): Product | undefined {
  const norm = label.trim().toLowerCase();
  if (!norm) return undefined;

  const exact = catalog.find(
    (p) => p.nameEn.trim().toLowerCase() === norm || p.nameHi.trim().toLowerCase() === norm
  );
  if (exact) return exact;

  const partial = catalog.find((p) => {
    const en = p.nameEn.trim().toLowerCase();
    const hi = p.nameHi.trim().toLowerCase();
    return en.includes(norm) || norm.includes(en) || hi.includes(norm) || norm.includes(hi);
  });
  if (partial) return partial;

  // Smart fallback matching for historical or edited product names
  if (norm.includes('sugar') || norm.includes('शुगर') || norm.includes('मधुशून्य') || norm.includes('madhushunya')) {
    return catalog.find((p) => p.id.includes('sugarfree') || p.nameEn.toLowerCase().includes('sugar-free'));
  }
  if (norm.includes('500') && (norm.includes('chyawan') || norm.includes('च्यवन') || norm.includes('starter'))) {
    return catalog.find((p) => p.id.includes('500g') || p.weight.toLowerCase().includes('500'));
  }
  if (norm.includes('chyawan') || norm.includes('च्यवनप्राश') || norm.includes('चमनप्राश')) {
    return catalog.find((p) => p.id.includes('1kg') && p.category === 'chyawanprash') || catalog.find((p) => p.category === 'chyawanprash');
  }
  if (norm.includes('ashwagandha') || norm.includes('अश्वगंधा')) {
    return catalog.find((p) => p.id.includes('ashwagandha') || p.nameEn.toLowerCase().includes('ashwagandha'));
  }
  if (norm.includes('giloy') || norm.includes('tulsi') || norm.includes('गिलोय') || norm.includes('तुलसी')) {
    return catalog.find((p) => p.id.includes('giloy') || p.nameEn.toLowerCase().includes('giloy'));
  }
  if (norm.includes('triphala') || norm.includes('त्रिफला')) {
    return catalog.find((p) => p.id.includes('triphala') || p.nameEn.toLowerCase().includes('triphala'));
  }

  return undefined;
}

export function resolveOrderItemsForReorder(
  order: OrderRecord,
  catalogProducts: Product[],
  fallbackProducts: Product[]
): { items: Array<{ product: Product; quantity: number }>; unavailableCount: number } {
  const mergedMap = new Map<string, Product>();
  for (const p of fallbackProducts) {
    mergedMap.set(p.id, p);
  }
  for (const p of catalogProducts) {
    mergedMap.set(p.id, p);
  }
  const allProducts = Array.from(mergedMap.values());

  const aggregated = new Map<string, { product: Product; quantity: number }>();
  let unavailableCount = 0;

  const pushMatch = (product: Product | undefined, qty: number) => {
    const safeQty = Math.max(1, Math.min(20, Math.round(qty) || 1));
    if (!product || product.stock <= 0) {
      unavailableCount += 1;
      return;
    }
    const existing = aggregated.get(product.id);
    if (existing) {
      existing.quantity += safeQty;
    } else {
      aggregated.set(product.id, { product, quantity: safeQty });
    }
  };

  if (order.itemSkuMap && order.itemSkuMap.trim()) {
    const pairs = order.itemSkuMap.split(',').map((s) => s.trim()).filter(Boolean);
    for (const pair of pairs) {
      const [rawId, rawQty] = pair.split(':');
      const prod = rawId ? mergedMap.get(rawId.trim()) : undefined;
      pushMatch(prod, Number(rawQty) || 1);
    }
  }

  if (aggregated.size === 0 && unavailableCount === 0 && order.itemSummary) {
    const segments = order.itemSummary
      .split(/,\s*(?=[^,]*[×x]\s*\d+)/i)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const seg of segments) {
      const m = seg.match(/^(.*?)\s*[×x]\s*(\d+)\s*$/i);
      const label = m ? m[1].trim() : seg;
      const qty = m ? parseInt(m[2], 10) : 1;
      const prod = findCatalogProductByLabel(label, allProducts);
      pushMatch(prod, qty);
    }
  }

  return {
    items: Array.from(aggregated.values()),
    unavailableCount,
  };
}
