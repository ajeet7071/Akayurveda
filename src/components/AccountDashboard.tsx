import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Bell,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Heart,
  History,
  KeyRound,
  LogOut,
  Package,
  PackageCheck,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  Truck,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  Language,
  LoyaltyCoupon,
  OrderRecord,
  OrderStatus,
  Product,
  UserActivity,
  UserProfile,
} from '../types';
import {
  buildCourierTrackingUrl,
  buildDefaultCourierLogistics,
  cancelCustomerOrder,
  COUPON_REWARD_TIERS,
  downloadJsonBackup,
  formatFirestoreDate,
  generateRotatingTotp,
  hashSecurityPin,
  logUserActivity,
  redeemPointsForCoupon,
  sanitizeTrackingUrl,
  updateUserProfileFields,
} from '../services/storeService';
import { downloadOrderPdfInvoice } from '../services/invoiceService';
import { ImageWithFallback } from './ImageWithFallback';
import { ShareButton } from './ShareButton';

interface Props {
  lang: Language;
  user: User | null;
  profile: UserProfile | null;
  products: Product[];
  orders: OrderRecord[];
  activities: UserActivity[];
  coupons: LoyaltyCoupon[];
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenAdmin: () => void;
  onOpenShop?: () => void;
  onTrackOrder: (orderId: string) => void;
  onAddToCart: (product: Product, openDrawer?: boolean) => void;
  onToggleWishlist: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onBuyAgain: (order: OrderRecord) => {
    addedItems: number;
    totalUnits: number;
    unavailableCount: number;
  };
}

const TRACKING_STAGES = [
  {
    key: 'processing',
    labelEn: 'Processing',
    labelHi: 'प्रोसेसिंग',
    subEn: 'Order confirmed at Churu store',
    subHi: 'चूरू स्टोर पर ऑर्डर कन्फर्म',
    icon: ClipboardCheck,
  },
  {
    key: 'packed',
    labelEn: 'Packed',
    labelHi: 'पैक हो गया',
    subEn: 'Sealed in fresh glass jar',
    subHi: 'ताजे काँच के जार में सील',
    icon: PackageCheck,
  },
  {
    key: 'shipped',
    labelEn: 'Shipped',
    labelHi: 'शिप हो गया',
    subEn: 'In transit from Churu',
    subHi: 'चूरू से रवाना हो गया',
    icon: Truck,
  },
  {
    key: 'delivered',
    labelEn: 'Delivered',
    labelHi: 'डिलीवर हो गया',
    subEn: 'Handed over safely',
    subHi: 'सुरक्षित प्राप्त हुआ',
    icon: CheckCircle2,
  },
] as const;

function getTrackingProgress(status: OrderStatus): { stageIndex: number; percent: number } {
  switch (status) {
    case 'confirmed':
      return { stageIndex: 0, percent: 15 };
    case 'packed':
      return { stageIndex: 1, percent: 45 };
    case 'dispatched':
      return { stageIndex: 2, percent: 72 };
    case 'out_for_delivery':
      return { stageIndex: 2, percent: 86 };
    case 'delivered':
      return { stageIndex: 3, percent: 100 };
    default:
      return { stageIndex: -1, percent: 0 };
  }
}

const ACCENT_MAP: Record<UserProfile['avatarAccent'], string> = {
  forest: 'bg-[#1B4332] text-white',
  saffron: 'bg-amber-700 text-white',
  sandal: 'bg-stone-700 text-white',
  tulsi: 'bg-emerald-800 text-white',
};

export const AccountDashboard: React.FC<Props> = ({
  lang,
  user,
  profile,
  products,
  orders,
  activities,
  coupons,
  isAdmin,
  onSignIn,
  onSignOut,
  onOpenAdmin,
  onOpenShop,
  onTrackOrder,
  onAddToCart,
  onToggleWishlist,
  onSelectProduct,
  onBuyAgain,
}) => {
  const [tab, setTab] = useState<
    'orders' | 'wishlist' | 'activity' | 'rewards' | 'profile' | 'notifications' | 'security'
  >('orders');

  // Profile customization state
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [city, setCity] = useState(profile?.city || 'Churu');
  const [pincode, setPincode] = useState(profile?.pincode || '331001');
  const [dosha, setDosha] = useState<UserProfile['dosha']>(profile?.dosha || 'balanced');
  const [avatarAccent, setAvatarAccent] = useState<UserProfile['avatarAccent']>(
    profile?.avatarAccent || 'forest'
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [copiedAwbOrderId, setCopiedAwbOrderId] = useState<string | null>(null);
  const [reorderedOrderId, setReorderedOrderId] = useState<string | null>(null);

  // Loyalty Points & Coupon Redemption state
  const [selectedTierId, setSelectedTierId] = useState<string>(COUPON_REWARD_TIERS[0].id);
  const [redeemingCoupon, setRedeemingCoupon] = useState(false);
  const [copiedCouponCode, setCopiedCouponCode] = useState<string | null>(null);
  const [pointsHistoryFilter, setPointsHistoryFilter] = useState<'all' | 'earned' | 'redeemed'>('all');

  // MFA state
  const [mfaPin, setMfaPin] = useState('');
  const [verifyInput, setVerifyInput] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mfaVerified, setMfaVerified] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setPhone(profile.phone);
    setAddress(profile.address);
    setCity(profile.city);
    setPincode(profile.pincode);
    setDosha(profile.dosha);
    setAvatarAccent(profile.avatarAccent);
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    const refresh = () => setTotpCode(generateRotatingTotp(user.uid));
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [user]);

  if (!user || !profile) {
    return (
      <section className="max-w-2xl mx-auto px-6 py-20 text-center space-y-5">
        <ShieldCheck className="w-12 h-12 text-[#1B4332] dark:text-emerald-400 mx-auto" />
        <h1 className="font-display text-3xl font-semibold text-stone-900 dark:text-stone-100">
          {lang === 'hi' ? 'अपना AK Ayurveda खाता खोलें' : 'Access Your AK Ayurveda Account'}
        </h1>
        <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          {lang === 'hi'
            ? 'लाइव ऑर्डर ट्रैकिंग, आयुर्वेद रिवॉर्ड पॉइंट्स, एक्टिविटी डैशबोर्ड, मल्टी-फैक्टर सुरक्षा (MFA) और पर्सनल डेटा बैकअप के लिए साइन इन करें।'
            : 'Sign in with Google for live order tracking, AyurPoints rewards, your personal activity dashboard, Multi-Factor Authentication, and personal data backups.'}
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="rounded-lg bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer"
        >
          {lang === 'hi' ? 'गूगल से साइन इन करें' : 'Sign in with Google'}
        </button>
      </section>
    );
  }

  const points = profile.rewardPoints || 0;
  const tierName =
    points >= 1000
      ? lang === 'hi'
        ? 'स्वर्ण (Suvarna) सदस्य'
        : 'Suvarna Tier'
      : points >= 300
        ? lang === 'hi'
          ? 'केसर (Saffron) सदस्य'
          : 'Saffron Tier'
        : lang === 'hi'
          ? 'तुलसी (Tulsi) सदस्य'
          : 'Tulsi Tier';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      await updateUserProfileFields(user.uid, {
        displayName,
        phone,
        address,
        city,
        pincode,
        dosha,
        avatarAccent,
      });
      setFeedback(lang === 'hi' ? 'प्रोफाइल सुरक्षित रूप से अपडेट हो गई।' : 'Profile customization saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleNotify = async (
    key: 'notifyOrders' | 'notifyWellness' | 'notifyRefills' | 'notifyOffers',
    nextVal: boolean
  ) => {
    await updateUserProfileFields(user.uid, { [key]: nextVal });
  };

  const handleEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mfaPin.length !== 6 || !/^\d{6}$/.test(mfaPin)) {
      setFeedback(lang === 'hi' ? 'कृपया 6 अंकों का सुरक्षा पिन दर्ज करें।' : 'Enter a 6-digit numeric PIN.');
      return;
    }
    const pinHash = await hashSecurityPin(mfaPin);
    await updateUserProfileFields(user.uid, { mfaEnabled: true, mfaPinHash: pinHash });
    await logUserActivity(
      user.uid,
      'security',
      'Multi-Factor Authentication Enabled',
      '6-digit Authenticator & Recovery PIN protection activated.',
      0
    );
    setMfaPin('');
    setMfaVerified(true);
    setFeedback(lang === 'hi' ? 'मल्टी-फैक्टर ऑथेंटिकेशन (MFA) सक्रिय हो गया।' : 'Multi-Factor Authentication enabled.');
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    const enteredHash = await hashSecurityPin(verifyInput);
    if (verifyInput === totpCode || enteredHash === profile.mfaPinHash) {
      setMfaVerified(true);
      setVerifyInput('');
      setFeedback(lang === 'hi' ? 'MFA सत्यापन सफल रहा।' : 'MFA verification succeeded.');
    } else {
      setFeedback(lang === 'hi' ? 'अमान्य कोड। लाइव 6-अंक का कोड या पिन दर्ज करें।' : 'Invalid code. Enter the rotating 6-digit code or your PIN.');
    }
  };

  const handleDisableMfa = async () => {
    await updateUserProfileFields(user.uid, { mfaEnabled: false, mfaPinHash: '' });
    setMfaVerified(false);
    setFeedback(lang === 'hi' ? 'MFA बंद किया गया।' : 'MFA disabled.');
  };

  const handleExportPersonalBackup = async () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: 'AK Ayurveda Churu',
      profile,
      orders,
      activities,
    };
    downloadJsonBackup(`ak-ayurveda-account-${user.uid.slice(0, 6)}.json`, payload);
    await logUserActivity(
      user.uid,
      'backup',
      'Personal Data Backup Exported',
      `Exported ${orders.length} orders and profile preferences as JSON.`,
      0
    );
    setFeedback(lang === 'hi' ? 'आपका पर्सनल डेटा बैकअप डाउनलोड हो गया।' : 'Personal data backup downloaded.');
  };

  const handleDownloadInvoice = async (order: OrderRecord) => {
    setDownloadingInvoiceId(order.id);
    setFeedback('');
    try {
      await downloadOrderPdfInvoice(order, lang);
      setFeedback(
        lang === 'hi'
          ? `ऑर्डर ${order.orderNumber} की PDF इनवॉइस डाउनलोड हो गई।`
          : `PDF invoice for ${order.orderNumber} downloaded.`
      );
    } catch {
      setFeedback(
        lang === 'hi'
          ? 'PDF इनवॉइस बनाने में समस्या आई, कृपया पुनः प्रयास करें।'
          : 'Could not generate PDF invoice. Please try again.'
      );
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const pointsHistory = activities.filter((act) => act.pointsDelta !== 0);
  const totalPointsEarned = pointsHistory
    .filter((act) => act.pointsDelta > 0)
    .reduce((sum, act) => sum + act.pointsDelta, 0);
  const totalPointsRedeemed = pointsHistory
    .filter((act) => act.pointsDelta < 0)
    .reduce((sum, act) => sum + Math.abs(act.pointsDelta), 0);
  const filteredPointsHistory = pointsHistory.filter((act) => {
    if (pointsHistoryFilter === 'earned') return act.pointsDelta > 0;
    if (pointsHistoryFilter === 'redeemed') return act.pointsDelta < 0;
    return true;
  });
  const activeCouponsCount = coupons.filter((c) => c.status === 'active').length;
  const selectedTier =
    COUPON_REWARD_TIERS.find((t) => t.id === selectedTierId) || COUPON_REWARD_TIERS[0];

  const handleRedeemCoupon = async () => {
    if (points < selectedTier.pointsCost) {
      setFeedback(
        lang === 'hi'
          ? `इस कूपन के लिए ${selectedTier.pointsCost} पॉइंट्स चाहिए (उपलब्ध: ${points} pts)।`
          : `You need ${selectedTier.pointsCost} AyurPoints for this coupon (current balance: ${points} pts).`
      );
      return;
    }
    setRedeemingCoupon(true);
    setFeedback('');
    try {
      const created = await redeemPointsForCoupon(user, selectedTier, points);
      setFeedback(
        lang === 'hi'
          ? `बधाई! आपका ₹${created.discountAmount} डिस्काउंट कूपन (${created.code}) बन गया है। चेकआउट पर उपयोग करें।`
          : `Coupon redeemed! Code ${created.code} (₹${created.discountAmount} off) is ready to apply at checkout.`
      );
    } catch {
      setFeedback(
        lang === 'hi'
          ? 'कूपन रिडीम करने में समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Could not redeem coupon right now. Please try again.'
      );
    } finally {
      setRedeemingCoupon(false);
    }
  };

  const handleCopyCouponCode = async (code: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setCopiedCouponCode(code);
      setTimeout(() => setCopiedCouponCode(null), 2500);
    } catch {
      setCopiedCouponCode(code);
      setTimeout(() => setCopiedCouponCode(null), 2500);
    }
  };

  const handleCopyAwb = async (orderId: string, awb: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(awb);
      }
    } catch {
      // Ignore clipboard errors
    }
    setCopiedAwbOrderId(orderId);
    setTimeout(() => setCopiedAwbOrderId(null), 2200);
  };

  const handleBuyAgainClick = (order: OrderRecord) => {
    const result = onBuyAgain(order);
    if (result.addedItems > 0) {
      setReorderedOrderId(order.id);
      setTimeout(() => setReorderedOrderId(null), 2600);
      setFeedback(
        lang === 'hi'
          ? `ऑर्डर ${order.orderNumber} के ${result.totalUnits} आइटम आपके शॉपिंग बैग में जोड़ दिए गए।`
          : `Added ${result.totalUnits} item${result.totalUnits > 1 ? 's' : ''} from ${order.orderNumber} to your shopping bag.`
      );
    } else {
      setFeedback(
        lang === 'hi'
          ? `ऑर्डर ${order.orderNumber} के उत्पाद वर्तमान में स्टॉक में उपलब्ध नहीं हैं।`
          : `Items from ${order.orderNumber} are currently unavailable in stock.`
      );
    }
  };

  const statusLabel = (s: OrderStatus) => {
    const map: Record<OrderStatus, [string, string]> = {
      confirmed: ['प्रोसेसिंग', 'Processing'],
      packed: ['पैक हो गया', 'Packed'],
      dispatched: ['शिप हो गया', 'Shipped'],
      out_for_delivery: ['डिलीवरी पर (शिप हो गया)', 'Shipped · Out for Delivery'],
      delivered: ['डिलीवर हो गया', 'Delivered'],
      cancelled: ['रद्द किया गया', 'Cancelled'],
    };
    return lang === 'hi' ? map[s][0] : map[s][1];
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-12 space-y-8">
      {/* Header Identity Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div className="flex items-center gap-4">
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center font-display text-xl font-semibold shrink-0 ${ACCENT_MAP[profile.avatarAccent]}`}
          >
            {(profile.displayName || 'A').charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
              {profile.displayName}
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {profile.email} · {tierName} ·{' '}
              <span className="font-mono tabular-nums font-medium text-[#1B4332] dark:text-emerald-400">
                {points} AyurPoints
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'hi' ? 'एडमिन पैनल खोलें' : 'Open Admin Panel'}
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'साइन आउट' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-stone-900 rounded-lg overflow-x-auto">
        {(
          [
            { id: 'orders', icon: Package, label: lang === 'hi' ? 'ऑर्डर हिस्ट्री' : 'Order History' },
            {
              id: 'wishlist',
              icon: Heart,
              label:
                lang === 'hi'
                  ? `विशलिस्ट (${(profile.wishlist || []).length})`
                  : `Wishlist (${(profile.wishlist || []).length})`,
            },
            { id: 'activity', icon: Activity, label: lang === 'hi' ? 'एक्टिविटी डैशबोर्ड' : 'Activity Dashboard' },
            { id: 'rewards', icon: Award, label: lang === 'hi' ? 'लॉयल्टी पॉइंट्स' : 'Loyalty Points' },
            { id: 'profile', icon: Settings, label: lang === 'hi' ? 'प्रोफाइल कस्टमाइजेशन' : 'Profile' },
            { id: 'notifications', icon: Bell, label: lang === 'hi' ? 'नोटिफिकेशन' : 'Notifications' },
            { id: 'security', icon: KeyRound, label: lang === 'hi' ? 'MFA सुरक्षा व बैकअप' : 'MFA & Backup' },
          ] as const
        ).map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setFeedback('');
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id
                ? 'bg-white dark:bg-[#161C18] text-stone-900 dark:text-stone-100 shadow-sm'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {feedback && (
        <p className="text-sm font-medium text-[#1B4332] dark:text-emerald-400">{feedback}</p>
      )}

      {/* TAB 1: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-10 text-center text-sm text-stone-500 dark:text-stone-400">
              {lang === 'hi'
                ? 'आपका अभी कोई ऑर्डर नहीं है। स्टोर से 52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश ऑर्डर करें।'
                : 'You have not placed an order yet. Order our signature 52-Herb AK Ayurveda Chyawanprash from the storefront.'}
            </div>
          ) : (
            orders.map((ord) => {
              const { stageIndex, percent } = getTrackingProgress(ord.orderStatus);
              const isActive = ord.orderStatus !== 'cancelled';
              const stepNumber = Math.min(4, Math.max(1, stageIndex + 1));
              const fallbackLogistics = buildDefaultCourierLogistics(
                ord.shippingAddress,
                ord.orderNumber
              );
              const courierName = ord.courierName || fallbackLogistics.courierName;
              const awbNumber = ord.awbNumber || fallbackLogistics.awbNumber;
              const courierTrackUrl =
                sanitizeTrackingUrl(ord.courierTrackingUrl) ||
                buildCourierTrackingUrl(courierName, awbNumber);

              return (
                <div
                  key={ord.id}
                  className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-sm font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                        {ord.orderNumber} · ₹{ord.total}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        {formatFirestoreDate(ord.createdAt, lang)} · {ord.paymentMethod.toUpperCase()} ({ord.paymentStatus})
                        {ord.razorpayPaymentId ? ` · Razorpay: ${ord.razorpayPaymentId}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`text-xs font-semibold ${
                          isActive
                            ? 'text-[#1B4332] dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {statusLabel(ord.orderStatus)}
                      </span>
                      <a
                        href={`/track-order/${ord.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onTrackOrder(ord.id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>{lang === 'hi' ? 'लाइव ट्रैक करें' : 'Track Live'}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleBuyAgainClick(ord)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B4332]/40 dark:border-emerald-700/60 bg-[#1B4332]/8 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-[#1B4332] dark:text-emerald-300 hover:bg-[#1B4332]/15 dark:hover:bg-emerald-950/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {reorderedOrderId === ord.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <RotateCcw className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {reorderedOrderId === ord.id
                            ? lang === 'hi'
                              ? 'बैग में जुड़ा'
                              : 'Added to Bag'
                            : lang === 'hi'
                              ? 'फिर से खरीदें'
                              : 'Buy Again'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={downloadingInvoiceId === ord.id}
                        onClick={() => handleDownloadInvoice(ord)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#1B4332] dark:text-emerald-400" />
                        <span>
                          {downloadingInvoiceId === ord.id
                            ? lang === 'hi'
                              ? 'तैयार हो रहा है...'
                              : 'Generating...'
                            : lang === 'hi'
                              ? 'PDF इनवॉइस'
                              : 'PDF Invoice'}
                        </span>
                      </button>
                      {ord.orderStatus === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => cancelCustomerOrder(ord.id)}
                          className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm text-stone-800 dark:text-stone-200">{ord.itemSummary}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {ord.shippingAddress}
                      {ord.trackingNote ? ` · ${ord.trackingNote}` : ''}
                    </p>
                  </div>

                  {/* Courier Partner & Consignment Tracking Details Strip */}
                  {isActive && (
                    <div className="rounded-lg bg-[#FAF9F6] dark:bg-[#111613] border border-stone-200/80 dark:border-stone-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                          <span className="text-stone-500 dark:text-stone-400">
                            {lang === 'hi' ? 'कूरियर:' : 'Courier:'}
                          </span>
                          <span className="font-semibold text-stone-900 dark:text-stone-100">
                            {courierName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-stone-500 dark:text-stone-400">
                            {lang === 'hi' ? 'कंसाइनमेंट / ट्रैकिंग नं.:' : 'Consignment / AWB:'}
                          </span>
                          <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                            {awbNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyAwb(ord.id, awbNumber)}
                            aria-label="Copy consignment number"
                            className="text-[#1B4332] dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            {copiedAwbOrderId === ord.id ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {courierTrackUrl && (
                        <a
                          href={courierTrackUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#1B4332] dark:text-emerald-400 hover:underline whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'hi'
                              ? 'कूरियर वेबसाइट पर ट्रैक करें'
                              : 'Track on Courier Website'}
                          </span>
                        </a>
                      )}
                    </div>
                  )}

                  {isActive ? (
                    <div className="pt-4 border-t border-stone-100 dark:border-stone-800 space-y-4">
                      {/* Progress Summary Header */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-stone-700 dark:text-stone-300">
                          {lang === 'hi'
                            ? `ट्रैकिंग स्थिति · चरण ${stepNumber} / 4`
                            : `Shipment Progress · Stage ${stepNumber} of 4`}
                        </span>
                        <span className="font-mono font-semibold text-[#1B4332] dark:text-emerald-400 tabular-nums">
                          {percent}%
                        </span>
                      </div>

                      {/* Continuous Progress Bar Track */}
                      <div
                        role="progressbar"
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${ord.orderNumber} ${statusLabel(ord.orderStatus)}`}
                        className="relative h-2 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden"
                      >
                        <div
                          className="h-full w-full origin-left rounded-full bg-[#1B4332] dark:bg-emerald-500 transition-transform duration-300"
                          style={{ transform: `scaleX(${percent / 100})` }}
                        />
                      </div>

                      {/* 4 Milestone Nodes */}
                      <div className="grid grid-cols-4 gap-2">
                        {TRACKING_STAGES.map((stage, idx) => {
                          const Icon = stage.icon;
                          const isCompleted = idx < stageIndex || ord.orderStatus === 'delivered';
                          const isCurrent = idx === stageIndex && ord.orderStatus !== 'delivered';

                          return (
                            <div key={stage.key} className="flex flex-col items-start gap-1.5">
                              <div className="flex items-center gap-2">
                                <div
                                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                    isCompleted
                                      ? 'bg-[#1B4332] dark:bg-emerald-600 text-white'
                                      : isCurrent
                                        ? 'bg-[#1B4332] dark:bg-emerald-500 text-white ring-4 ring-[#1B4332]/15 dark:ring-emerald-500/20'
                                        : 'bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-400 dark:text-stone-600'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Icon className="w-3.5 h-3.5" />
                                  )}
                                </div>
                                <span
                                  className={`text-xs truncate ${
                                    isCompleted || isCurrent
                                      ? 'font-semibold text-stone-900 dark:text-stone-100'
                                      : 'font-medium text-stone-400 dark:text-stone-600'
                                  }`}
                                >
                                  {lang === 'hi' ? stage.labelHi : stage.labelEn}
                                </span>
                              </div>
                              <p className="hidden sm:block text-[11px] text-stone-500 dark:text-stone-400 pl-9 leading-snug">
                                {stage.key === 'shipped' && ord.orderStatus === 'out_for_delivery'
                                  ? lang === 'hi'
                                    ? 'डिलीवरी के लिए निकला'
                                    : 'Out for delivery today'
                                  : lang === 'hi'
                                    ? stage.subHi
                                    : stage.subEn}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center gap-2 text-xs text-red-700 dark:text-red-400">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'hi'
                          ? 'यह ऑर्डर रद्द कर दिया गया है। किसी सहायता के लिए चूरू स्टोर से संपर्क करें।'
                          : 'This order was cancelled. Contact our Churu support desk if you need assistance.'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB: WISHLIST */}
      {tab === 'wishlist' && (() => {
        const wishlistIds = profile.wishlist || [];
        const savedProducts = wishlistIds
          .map((id) => products.find((p) => p.id === id))
          .filter((p): p is Product => Boolean(p));

        return (
          <div className="space-y-4">
            {savedProducts.length === 0 ? (
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-10 text-center space-y-4">
                <Heart className="w-10 h-10 text-stone-300 dark:text-stone-700 mx-auto" />
                <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
                  {lang === 'hi'
                    ? 'आपकी विशलिस्ट अभी खाली है। अपने पसंदीदा आयुर्वेदिक उत्पाद सहेजने के लिए किसी भी प्रोडक्ट कार्ड पर हार्ट आइकन दबाएँ।'
                    : 'Your wishlist is empty. Tap the heart icon on any product card to save your favorite Ayurvedic formulations here.'}
                </p>
                {onOpenShop && (
                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer"
                  >
                    {lang === 'hi' ? 'उत्पाद देखें' : 'Browse Storefront'}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedProducts.map((product) => {
                  const name = lang === 'hi' ? product.nameHi : product.nameEn;
                  const saveAmt = Math.max(0, product.mrp - product.price);
                  return (
                    <article
                      key={product.id}
                      className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] overflow-hidden flex flex-col"
                    >
                      <div className="relative aspect-[4/3] w-full bg-stone-100 dark:bg-stone-900 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="w-full h-full text-left cursor-pointer block"
                        >
                          <ImageWithFallback
                            src={product.imageUrl}
                            alt={name}
                            className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(product)}
                          aria-label={lang === 'hi' ? 'विशलिस्ट से हटाएँ' : 'Remove from Wishlist'}
                          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 dark:bg-[#161C18]/95 border border-rose-200 dark:border-rose-900/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-sm hover:scale-105 transition-transform cursor-pointer"
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                          <p className="text-xs text-stone-500 dark:text-stone-400">
                            {product.weight} ·{' '}
                            {product.stock > 0
                              ? lang === 'hi'
                                ? 'उपलब्ध'
                                : 'In Stock'
                              : lang === 'hi'
                                ? 'स्टॉक समाप्त'
                                : 'Out of Stock'}
                          </p>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className="mt-1 text-left font-display text-base font-semibold text-stone-900 dark:text-stone-100 hover:text-[#1B4332] dark:hover:text-emerald-400 transition-colors cursor-pointer"
                          >
                            {name}
                          </button>
                          <div className="mt-2 flex items-baseline gap-2">
                            <span className="font-mono text-base font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                              ₹{product.price}
                            </span>
                            {saveAmt > 0 && (
                              <span className="font-mono text-xs line-through text-stone-400 tabular-nums">
                                ₹{product.mrp}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
                          <button
                            type="button"
                            disabled={product.stock <= 0}
                            onClick={() => onAddToCart(product, true)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1B4332] px-3 py-2 text-xs font-semibold text-white hover:bg-[#143326] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>{lang === 'hi' ? 'अभी खरीदें' : 'Buy Now'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={product.stock <= 0}
                            onClick={() => onAddToCart(product, false)}
                            className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {lang === 'hi' ? 'बैग में जोड़ें' : 'Add to Bag'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB 2: ACTIVITY DASHBOARD */}
      {tab === 'activity' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: lang === 'hi' ? 'कुल ऑर्डर' : 'Total Orders',
                val: String(orders.length),
              },
              {
                label: lang === 'hi' ? 'आयुर्वेद पॉइंट्स' : 'AyurPoints Balance',
                val: String(points),
              },
              {
                label: lang === 'hi' ? 'सहेजी जड़ी-बूटियाँ' : 'Bookmarked Herbs',
                val: String(profile.bookmarkedHerbs.length),
              },
              {
                label: lang === 'hi' ? 'सुरक्षा स्थिति' : 'Account Security',
                val: profile.mfaEnabled ? 'MFA Active' : 'Standard',
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-5"
              >
                <p className="text-xs text-stone-500 dark:text-stone-400">{kpi.label}</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                  {kpi.val}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800">
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {lang === 'hi' ? 'हालिया यूजर एक्टिविटी लॉग' : 'Recent User Activity Log'}
              </h2>
            </div>
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {activities.length === 0 ? (
                <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
                  {lang === 'hi' ? 'अभी कोई एक्टिविटी दर्ज नहीं है।' : 'No recent activity recorded yet.'}
                </p>
              ) : (
                activities.map((act) => (
                  <div key={act.id} className="px-6 py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                        {act.title}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                        {act.detail} · {formatFirestoreDate(act.createdAt, lang)}
                      </p>
                    </div>
                    {act.pointsDelta !== 0 && (
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                          act.pointsDelta > 0
                            ? 'text-[#1B4332] dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {act.pointsDelta > 0 ? `+${act.pointsDelta}` : act.pointsDelta} pts
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LOYALTY POINTS */}
      {tab === 'rewards' && (
        <div className="space-y-6">
          {/* Top Grid: Balance & Tier + Redeem for Discount Coupons */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Current Points Balance & Tier Card */}
            <div className="lg:col-span-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
                    {lang === 'hi' ? `लॉयल्टी पॉइंट्स · ${tierName}` : `Loyalty Points · ${tierName}`}
                  </p>
                  <Award className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                </div>

                <div>
                  <p className="font-mono text-4xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                    {points}{' '}
                    <span className="text-base font-sans font-normal text-stone-500 dark:text-stone-400">
                      AyurPoints
                    </span>
                  </p>
                  <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300">
                    {lang === 'hi'
                      ? `1 पॉइंट = ₹1 छूट · आपके पास ₹${points} मूल्य के पॉइंट्स उपलब्ध हैं।`
                      : `1 AyurPoint = ₹1 value · You have ₹${points} available to redeem for discount coupons or checkout savings.`}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-stone-100 dark:border-stone-800">
                  <div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'कुल अर्जित' : 'Total Earned'}
                    </p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-[#1B4332] dark:text-emerald-400 tabular-nums">
                      +{Math.max(totalPointsEarned, points)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'रिडीम किए' : 'Redeemed'}
                    </p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                      {totalPointsRedeemed}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'सक्रिय कूपन' : 'Active Coupons'}
                    </p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                      {activeCouponsCount}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100 dark:border-stone-800 space-y-2">
                <div className="flex justify-between text-xs text-stone-500 dark:text-stone-400">
                  <span>Tulsi (0)</span>
                  <span>Saffron (300)</span>
                  <span>Suvarna (1000)</span>
                </div>
                <div className="h-2 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                  <div
                    className="h-full bg-[#1B4332] dark:bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, (points / 1000) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  {points >= 1000
                    ? lang === 'hi'
                      ? 'आप हमारे सर्वोच्च स्वर्ण (Suvarna) सदस्य हैं।'
                      : 'You have reached our highest Suvarna member tier.'
                    : points >= 300
                      ? lang === 'hi'
                        ? `स्वर्ण (Suvarna) स्तर के लिए ${1000 - points} पॉइंट्स शेष।`
                        : `${1000 - points} more points to reach Suvarna tier.`
                      : lang === 'hi'
                        ? `केसर (Saffron) स्तर के लिए ${300 - points} पॉइंट्स शेष।`
                        : `${300 - points} more points to reach Saffron tier.`}
                </p>
              </div>
            </div>

            {/* Right: Redeem Points for Discount Coupons */}
            <div className="lg:col-span-7 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi'
                      ? 'पॉइंट्स को डिस्काउंट कूपन में बदलें'
                      : 'Redeem Points for Discount Coupons'}
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    {lang === 'hi'
                      ? 'नीचे अपना पसंदीदा कूपन चुनें और तुरंत चेकआउट पर उपयोग होने वाला कोड प्राप्त करें।'
                      : 'Choose a voucher tier below to convert your AyurPoints into an instant checkout discount coupon.'}
                  </p>
                </div>
                <Ticket className="w-5 h-5 text-[#1B4332] dark:text-emerald-400 shrink-0 mt-0.5" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {COUPON_REWARD_TIERS.map((tier) => {
                  const isSelected = selectedTier.id === tier.id;
                  const canAfford = points >= tier.pointsCost;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedTierId(tier.id)}
                      className={`text-left rounded-xl border p-4 transition-colors cursor-pointer space-y-2 ${
                        isSelected
                          ? 'border-[#1B4332] bg-[#1B4332]/8 dark:bg-emerald-950/50'
                          : 'border-stone-200 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                          ₹{tier.discountAmount}
                        </span>
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            canAfford
                              ? 'text-[#1B4332] dark:text-emerald-400'
                              : 'text-stone-400 dark:text-stone-500'
                          }`}
                        >
                          {tier.pointsCost} pts
                        </span>
                      </div>
                      <p className="text-xs font-medium text-stone-800 dark:text-stone-200 leading-snug">
                        {lang === 'hi' ? tier.titleHi : tier.titleEn}
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                        {lang === 'hi' ? tier.descHi : tier.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-stone-100 dark:border-stone-800">
                <p className="text-xs text-stone-600 dark:text-stone-300">
                  {points >= selectedTier.pointsCost
                    ? lang === 'hi'
                      ? `चयनित: ₹${selectedTier.discountAmount} छूट · ${selectedTier.pointsCost} पॉइंट्स कटेंगे`
                      : `Selected: ₹${selectedTier.discountAmount} off · Uses ${selectedTier.pointsCost} AyurPoints`
                    : lang === 'hi'
                      ? `इस कूपन के लिए ${selectedTier.pointsCost - points} और पॉइंट्स की आवश्यकता है।`
                      : `Earn ${selectedTier.pointsCost - points} more AyurPoints to unlock this coupon.`}
                </p>
                <button
                  type="button"
                  disabled={redeemingCoupon || points < selectedTier.pointsCost}
                  onClick={handleRedeemCoupon}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Ticket className="w-4 h-4" />
                  <span>
                    {redeemingCoupon
                      ? lang === 'hi'
                        ? 'कूपन बन रहा है...'
                        : 'Redeeming...'
                      : lang === 'hi'
                        ? `डिस्काउंट कूपन रिडीम करें (${selectedTier.pointsCost} pts)`
                        : `Redeem for Discount Coupon (${selectedTier.pointsCost} pts)`}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* My Redeemed Discount Coupons */}
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? 'आपके रिडीम किए गए डिस्काउंट कूपन' : 'Your Redeemed Discount Coupons'}
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  {lang === 'hi'
                    ? 'इन कोड्स को शॉपिंग बैग / चेकआउट में लगाकर तुरंत छूट प्राप्त करें।'
                    : 'Copy any active code below or select it directly inside your Shopping Bag at checkout.'}
                </p>
              </div>
              {onOpenShop && activeCouponsCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {lang === 'hi' ? 'स्टोर पर उपयोग करें' : 'Use in Store'}
                </button>
              )}
            </div>

            {coupons.length === 0 ? (
              <div className="p-6 text-sm text-stone-500 dark:text-stone-400">
                {lang === 'hi'
                  ? 'अभी कोई डिस्काउंट कूपन रिडीम नहीं किया गया है। ऊपर से अपने पॉइंट्स रिडीम करके पहला कूपन बनाएं!'
                  : 'You have not redeemed any discount coupons yet. Use your AyurPoints above to generate your first voucher.'}
              </div>
            ) : (
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {coupons.map((cpn) => {
                  const isUsed = cpn.status === 'used';
                  const isCopied = copiedCouponCode === cpn.code;
                  return (
                    <div
                      key={cpn.id}
                      className={`rounded-xl border border-dashed p-4 space-y-3 ${
                        isUsed
                          ? 'border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/40 opacity-75'
                          : 'border-[#1B4332]/40 dark:border-emerald-500/40 bg-[#FAF9F6] dark:bg-[#111613]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-lg font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                            ₹{cpn.discountAmount} {lang === 'hi' ? 'छूट' : 'OFF'}
                          </p>
                          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                            {lang === 'hi' ? cpn.titleHi : cpn.titleEn}
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-semibold ${
                            isUsed
                              ? 'text-stone-500 dark:text-stone-400'
                              : 'text-[#1B4332] dark:text-emerald-400'
                          }`}
                        >
                          {isUsed
                            ? lang === 'hi'
                              ? 'उपयोग किया गया'
                              : 'Used'
                            : lang === 'hi'
                              ? 'सक्रिय'
                              : 'Active'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3 py-2">
                        <span className="font-mono text-xs font-semibold tracking-wider text-stone-900 dark:text-stone-100">
                          {cpn.code}
                        </span>
                        {!isUsed && (
                          <button
                            type="button"
                            onClick={() => handleCopyCouponCode(cpn.code)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4332] dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>{lang === 'hi' ? 'कॉपी हुआ' : 'Copied'}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>{lang === 'hi' ? 'कॉपी करें' : 'Copy'}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        {isUsed && cpn.usedOrderNumber
                          ? lang === 'hi'
                            ? `ऑर्डर ${cpn.usedOrderNumber} पर उपयोग किया गया`
                            : `Applied on order ${cpn.usedOrderNumber}`
                          : lang === 'hi'
                            ? `न्यूनतम ऑर्डर ₹${cpn.minOrderAmount} · ${formatFirestoreDate(cpn.createdAt, lang)}`
                            : `Min order ₹${cpn.minOrderAmount} · Redeemed ${formatFirestoreDate(cpn.createdAt, lang)}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Points Earned & Redemption History */}
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? 'पॉइंट्स अर्जन व उपयोग इतिहास' : 'Points Earned & Redemption History'}
                </h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-900 rounded-lg self-start sm:self-auto">
                {(
                  [
                    { id: 'all', label: lang === 'hi' ? 'सभी' : 'All' },
                    { id: 'earned', label: lang === 'hi' ? 'अर्जित (+)' : 'Earned (+)' },
                    { id: 'redeemed', label: lang === 'hi' ? 'रिडीम (-)' : 'Redeemed (-)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPointsHistoryFilter(item.id)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      pointsHistoryFilter === item.id
                        ? 'bg-white dark:bg-[#161C18] text-stone-900 dark:text-stone-100 shadow-sm'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {filteredPointsHistory.length === 0 ? (
                <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
                  {lang === 'hi'
                    ? 'इस श्रेणी में अभी कोई पॉइंट्स लेन-देन दर्ज नहीं है। ऑर्डर करें या उत्पाद रिव्यू लिखकर पॉइंट्स कमाएँ।'
                    : 'No points transactions recorded in this view yet. Place an order or write a product review to earn AyurPoints.'}
                </p>
              ) : (
                filteredPointsHistory.map((act) => (
                  <div
                    key={act.id}
                    className="px-6 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                        {act.title}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                        {act.detail} · {formatFirestoreDate(act.createdAt, lang)}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                        act.pointsDelta > 0
                          ? 'text-[#1B4332] dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {act.pointsDelta > 0 ? `+${act.pointsDelta}` : act.pointsDelta} pts
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 bg-stone-50 dark:bg-[#111613] border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-stone-600 dark:text-stone-300 space-y-1">
                <p className="font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? 'अधिक पॉइंट्स कैसे कमाएँ?' : 'How to Earn More AyurPoints'}
                </p>
                <p>
                  {lang === 'hi'
                    ? 'प्रत्येक ऑर्डर पर 5% पॉइंट्स वापस · सत्यापित रिव्यू पर +25 पॉइंट्स · नए खाते पर +50 स्वागत पॉइंट्स'
                    : 'Earn 5% back on every order · +25 pts per verified product review · +50 welcome points on sign-up'}
                </p>
              </div>
              <ShareButton
                title="AK Ayurveda Churu — 52-Herb AK Ayurveda Chyawanprash"
                text="Try authentic 52-herb AK Ayurveda Chyawanprash from Churu and use code AYUR10 for 10% off!"
                lang={lang}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PROFILE CUSTOMIZATION */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-5 max-w-2xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-stone-600 dark:text-stone-400 block mb-1.5">
                {lang === 'hi' ? 'नाम' : 'Display Name'}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-stone-600 dark:text-stone-400 block mb-1.5">
                {lang === 'hi' ? 'मोबाइल नंबर' : 'Phone Number'}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-stone-600 dark:text-stone-400 block mb-1.5">
              {lang === 'hi' ? 'डिलीवरी पता' : 'Default Shipping Address'}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-stone-600 dark:text-stone-400 block mb-1.5">
                {lang === 'hi' ? 'शहर' : 'City'}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-stone-600 dark:text-stone-400 block mb-1.5">
                {lang === 'hi' ? 'पिनकोड' : 'Pincode'}
              </label>
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm font-mono text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-stone-600 dark:text-stone-400 block mb-1.5">
                {lang === 'hi' ? 'आयुर्वेदिक प्रकृति (दोष)' : 'Ayurvedic Prakriti (Dosha)'}
              </label>
              <select
                value={dosha}
                onChange={(e) => setDosha(e.target.value as UserProfile['dosha'])}
                className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#111613] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              >
                <option value="balanced">{lang === 'hi' ? 'संतुलित (त्रिदोष)' : 'Balanced (Tridosha)'}</option>
                <option value="vata">{lang === 'hi' ? 'वात प्रधान' : 'Vata Dominant'}</option>
                <option value="pitta">{lang === 'hi' ? 'पित्त प्रधान' : 'Pitta Dominant'}</option>
                <option value="kapha">{lang === 'hi' ? 'कफ प्रधान' : 'Kapha Dominant'}</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-stone-600 dark:text-stone-400 block mb-1.5">
                {lang === 'hi' ? 'प्रोफाइल रंग थीम' : 'Avatar Accent'}
              </label>
              <div className="flex gap-2.5 pt-1">
                {(['forest', 'saffron', 'sandal', 'tulsi'] as const).map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarAccent(color)}
                    className={`w-9 h-9 rounded-full ${ACCENT_MAP[color]} cursor-pointer ${
                      avatarAccent === color ? 'ring-2 ring-offset-2 ring-stone-900 dark:ring-white' : ''
                    }`}
                    aria-label={color}
                  />
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#1B4332] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-50 cursor-pointer"
          >
            {saving ? (lang === 'hi' ? 'सेव हो रहा है...' : 'Saving...') : (lang === 'hi' ? 'बदलाव सेव करें' : 'Save Changes')}
          </button>
        </form>
      )}

      {/* TAB 5: CUSTOM NOTIFICATION SETTINGS */}
      {tab === 'notifications' && (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] divide-y divide-stone-100 dark:divide-stone-800 max-w-2xl">
          {(
            [
              {
                key: 'notifyOrders',
                titleHi: 'ऑर्डर व डिलीवरी अपडेट्स',
                titleEn: 'Order & Shipment Updates',
                descHi: 'चूरू से पैकिंग, डिस्पैच और डिलीवरी की तुरंत सूचना।',
                descEn: 'Instant alerts for packing, dispatch, and doorstep delivery.',
              },
              {
                key: 'notifyRefills',
                titleHi: 'च्यवनप्राश रीफिल रिमाइंडर',
                titleEn: 'Chyawanprash Refill Reminders',
                descHi: 'हर 45 दिन पर ताजे बैच के रीफिल की याद दिलाना।',
                descEn: 'Gentle 45-day reminder when your family jar runs low.',
              },
              {
                key: 'notifyWellness',
                titleHi: 'साप्ताहिक आयुर्वेद स्वास्थ्य ब्लॉग',
                titleEn: 'Weekly Wellness Journal Digest',
                descHi: 'वैद्य जी के मौसमी टिप्स और नए जड़ी-बूटी लेख।',
                descEn: 'Seasonal Dinacharya tips and herb guides from our Vaidyas.',
              },
              {
                key: 'notifyOffers',
                titleHi: 'त्योहारी ऑफ़र और रिवॉर्ड अलर्ट',
                titleEn: 'Festive Offers & Reward Alerts',
                descHi: 'विशेष छूट और नए केसरिया बैच की पूर्व-सूचना।',
                descEn: 'Early access to winter harvest batches and member coupons.',
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="p-5 flex items-center justify-between gap-4 cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? item.titleHi : item.titleEn}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  {lang === 'hi' ? item.descHi : item.descEn}
                </p>
              </div>
              <input
                type="checkbox"
                checked={profile[item.key]}
                onChange={(e) => handleToggleNotify(item.key, e.target.checked)}
                className="w-5 h-5 accent-[#1B4332]"
              />
            </label>
          ))}
        </div>
      )}

      {/* TAB 6: MFA SECURITY & PERSONAL DATA BACKUP */}
      {tab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
              {lang === 'hi' ? 'मल्टी-फैक्टर ऑथेंटिकेशन (MFA)' : 'Multi-Factor Authentication (MFA)'}
            </h2>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
              {lang === 'hi'
                ? 'गूगल लॉगिन के साथ-साथ 6-अंक का ऑथेंटिकेटर पिन जोड़कर अपने ऑर्डर और खाते की सुरक्षा दोगुनी करें।'
                : 'Add a second 6-digit Authenticator & Recovery PIN factor on top of Google Sign-In to safeguard sensitive actions.'}
            </p>

            {!profile.mfaEnabled ? (
              <form onSubmit={handleEnableMfa} className="space-y-3">
                <input
                  type="password"
                  maxLength={6}
                  inputMode="numeric"
                  value={mfaPin}
                  onChange={(e) => setMfaPin(e.target.value.replace(/\D/g, ''))}
                  placeholder={lang === 'hi' ? '6 अंकों का सुरक्षा पिन सेट करें' : 'Set 6-digit Security PIN'}
                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm font-mono tracking-widest text-stone-900 dark:text-stone-100"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#1B4332] py-2.5 text-sm font-semibold text-white hover:bg-[#143326] cursor-pointer"
                >
                  {lang === 'hi' ? 'MFA सुरक्षा सक्रिय करें' : 'Enable MFA Protection'}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg bg-stone-100 dark:bg-stone-900 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'लाइव 30-सेकंड ऑथेंटिकेटर कोड' : 'Live 30-Sec Authenticator Code'}
                    </p>
                    <p className="font-mono text-2xl font-semibold tracking-widest text-[#1B4332] dark:text-emerald-400 tabular-nums mt-1">
                      {totpCode}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#1B4332] dark:text-emerald-400">
                    {mfaVerified
                      ? lang === 'hi'
                        ? 'सत्यापित'
                        : 'Verified'
                      : lang === 'hi'
                        ? 'सक्रिय'
                        : 'Active'}
                  </span>
                </div>

                <form onSubmit={handleVerifyMfa} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value.replace(/\D/g, ''))}
                    placeholder={lang === 'hi' ? 'कोड या पिन सत्यापित करें' : 'Verify code or PIN'}
                    className="flex-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm font-mono text-stone-900 dark:text-stone-100"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 cursor-pointer"
                  >
                    {lang === 'hi' ? 'जाँचें' : 'Verify'}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={handleDisableMfa}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  {lang === 'hi' ? 'MFA बंद करें' : 'Disable MFA'}
                </button>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
              {lang === 'hi' ? 'पर्सनल डेटा बैकअप' : 'Personal Data Backup'}
            </h2>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
              {lang === 'hi'
                ? 'अपने सभी ऑर्डर, रिवॉर्ड पॉइंट्स, बुकमार्क जड़ी-बूटियों और प्रोफाइल डेटा की सुरक्षित JSON कॉपी कभी भी डाउनलोड करें।'
                : 'Download a portable JSON archive of your profile, complete order history, rewards, and bookmarked herbs at any time.'}
            </p>
            <button
              type="button"
              onClick={handleExportPersonalBackup}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#143326] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{lang === 'hi' ? 'डेटा बैकअप डाउनलोड करें (.JSON)' : 'Download Data Backup (.JSON)'}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
