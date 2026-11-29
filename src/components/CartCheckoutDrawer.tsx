import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Landmark,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { BRAND_INFO } from '../data/catalogData';
import type {
  CartItem,
  Language,
  LegalPageView,
  LoyaltyCoupon,
  PaymentMethod,
  UserProfile,
} from '../types';
import { placeCustomerOrder } from '../services/storeService';
import {
  fetchRazorpayConfig,
  initiateRazorpayPayment,
  type RazorpayGatewayConfig,
} from '../services/razorpayService';
import { ImageWithFallback } from './ImageWithFallback';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onClearCart: () => void;
  lang: Language;
  user: User | null;
  profile: UserProfile | null;
  coupons: LoyaltyCoupon[];
  onSignIn: () => Promise<void>;
  onOrderSuccess: (orderNumber: string) => void;
  onOpenPolicy?: (page: LegalPageView) => void;
}

export const CartCheckoutDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onClearCart,
  lang,
  user,
  profile,
  coupons,
  onSignIn,
  onOrderSuccess,
  onOpenPolicy,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'success'>('bag');
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [appliedLoyaltyCoupon, setAppliedLoyaltyCoupon] = useState<LoyaltyCoupon | null>(null);
  const [redeemPoints, setRedeemPoints] = useState(false);

  const [customerName, setCustomerName] = useState(profile?.displayName || user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [city, setCity] = useState(profile?.city || 'Churu');
  const [pincode, setPincode] = useState(profile?.pincode || '331001');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [gatewayConfig, setGatewayConfig] = useState<RazorpayGatewayConfig | null>(null);
  const [checkingGateway, setCheckingGateway] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [receipt, setReceipt] = useState<{
    orderNumber: string;
    total: number;
    earnedPoints: number;
    paymentMethod: PaymentMethod;
    razorpayPaymentId?: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen || step !== 'checkout') return;
    let active = true;
    setCheckingGateway(true);
    fetchRazorpayConfig()
      .then((cfg) => {
        if (active) setGatewayConfig(cfg);
      })
      .finally(() => {
        if (active) setCheckingGateway(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, step]);

  if (!isOpen) return null;

  const activeLoyaltyCoupons = coupons.filter((c) => c.status === 'active');
  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const validLoyaltyCoupon =
    appliedLoyaltyCoupon && subtotal >= appliedLoyaltyCoupon.minOrderAmount
      ? appliedLoyaltyCoupon
      : null;
  const couponDiscount = validLoyaltyCoupon
    ? Math.min(subtotal, validLoyaltyCoupon.discountAmount)
    : couponApplied
      ? Math.round(subtotal * 0.1)
      : 0;
  const availablePoints = profile?.rewardPoints || 0;
  const maxRedeemable = Math.min(availablePoints, Math.floor((subtotal - couponDiscount) * 0.3));
  const pointsDiscount = redeemPoints && maxRedeemable >= 25 ? maxRedeemable : 0;
  const shippingFee = subtotal >= BRAND_INFO.freeShippingThreshold || subtotal === 0 ? 0 : 60;
  const grandTotal = Math.max(0, subtotal - couponDiscount - pointsDiscount + shippingFee);
  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleApplyCoupon = (overrideCode?: string) => {
    const normalized = (overrideCode ?? couponCode).trim().toUpperCase();
    if (!normalized) return;

    if (normalized === 'AYUR10') {
      setCouponApplied(true);
      setAppliedLoyaltyCoupon(null);
      setCouponCode('AYUR10');
      setFormError('');
      return;
    }

    const matched = activeLoyaltyCoupons.find((c) => c.code.toUpperCase() === normalized);
    if (matched) {
      if (subtotal < matched.minOrderAmount) {
        setFormError(
          lang === 'hi'
            ? `कूपन ${matched.code} के लिए न्यूनतम ऑर्डर ₹${matched.minOrderAmount} आवश्यक है।`
            : `Minimum order of ₹${matched.minOrderAmount} is required for coupon ${matched.code}.`
        );
        return;
      }
      setAppliedLoyaltyCoupon(matched);
      setCouponApplied(false);
      setCouponCode(matched.code);
      setFormError('');
      return;
    }

    setFormError(
      lang === 'hi'
        ? 'मान्य कूपन कोड (AYUR10 या आपका लॉयल्टी कूपन कोड) दर्ज करें।'
        : 'Enter AYUR10 or a valid active Loyalty Coupon code.'
    );
  };

  const handleProceedToCheckout = () => {
    setCustomerName((prev) => prev || profile?.displayName || user?.displayName || '');
    setCustomerPhone((prev) => prev || profile?.phone || '');
    setAddress((prev) => prev || profile?.address || '');
    setCity((prev) => prev || profile?.city || 'Churu');
    setPincode((prev) => prev || profile?.pincode || '331001');
    setFormError('');
    setStep('checkout');
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!user) {
      await onSignIn();
      return;
    }

    if (customerName.trim().length < 2) {
      setFormError(lang === 'hi' ? 'कृपया पूरा नाम दर्ज करें।' : 'Please enter your full name.');
      return;
    }
    if (customerPhone.trim().replace(/\D/g, '').length < 10) {
      setFormError(lang === 'hi' ? 'कृपया 10 अंकों का मोबाइल नंबर दर्ज करें।' : 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (address.trim().length < 5 || pincode.trim().length < 6) {
      setFormError(lang === 'hi' ? 'कृपया पूरा पता और 6 अंकों का पिनकोड दर्ज करें।' : 'Please enter complete address and 6-digit pincode.');
      return;
    }

    setSubmitting(true);
    try {
      const itemSummary = items
        .map((i) => `${lang === 'hi' ? i.product.nameHi : i.product.nameEn} ×${i.quantity}`)
        .join(', ');
      const itemSkuMap = items
        .map((i) => `${i.product.id}:${Math.max(1, Math.round(i.quantity))}`)
        .join(',');

      const fullAddress = `${address.trim()}, ${city.trim()} - ${pincode.trim()}`;

      let razorpayOrderId: string | undefined;
      let razorpayPaymentId: string | undefined;

      if (paymentMethod !== 'cod' && grandTotal > 0) {
        const verifiedPayment = await initiateRazorpayPayment({
          user,
          amountInRupees: grandTotal,
          receipt: `aka_${Date.now()}`,
          customerName: customerName.trim(),
          customerEmail: profile?.email || user.email || '',
          customerPhone: customerPhone.trim(),
          preferredMethod: paymentMethod,
          description: itemSummary.slice(0, 180),
          lang,
        });
        razorpayOrderId = verifiedPayment.razorpayOrderId;
        razorpayPaymentId = verifiedPayment.razorpayPaymentId;
      }

      const res = await placeCustomerOrder(
        user,
        {
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: fullAddress,
          itemSummary,
          itemSkuMap,
          itemCount: totalQty,
          subtotal,
          discount: couponDiscount + pointsDiscount,
          pointsRedeemed: pointsDiscount,
          shippingFee,
          total: grandTotal,
          paymentMethod,
          usedCouponId: validLoyaltyCoupon?.id,
          razorpayOrderId,
          razorpayPaymentId,
        },
        availablePoints
      );

      setReceipt({
        orderNumber: res.orderNumber,
        total: grandTotal,
        earnedPoints: res.earnedPoints,
        paymentMethod,
        razorpayPaymentId,
      });
      setAppliedLoyaltyCoupon(null);
      setCouponApplied(false);
      setCouponCode('');
      onClearCart();
      onOrderSuccess(res.orderNumber);
      setStep('success');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'hi'
            ? 'ऑर्डर प्रक्रिया में समस्या आई, पुनः प्रयास करें।'
            : 'Could not complete order. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('bag');
    setFormError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'hi' ? 'ऑर्डर बैग और चेकआउट' : 'Shopping Bag and Checkout'}
        className="w-full max-w-lg bg-[#FAF9F6] dark:bg-[#111613] h-full flex flex-col border-l border-stone-200 dark:border-stone-800 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1B4332] dark:text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
              {step === 'bag'
                ? lang === 'hi'
                  ? `आपका ऑर्डर बैग (${totalQty})`
                  : `Your Order Bag (${totalQty})`
                : step === 'checkout'
                  ? lang === 'hi'
                    ? 'सुरक्षित चेकआउट व पेमेंट'
                    : 'Secure Checkout & Payment'
                  : lang === 'hi'
                    ? 'ऑर्डर कन्फर्म हो गया'
                    : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close"
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'bag' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="w-10 h-10 text-stone-300 dark:text-stone-700 mx-auto mb-3" />
                  <p className="text-sm text-stone-600 dark:text-stone-400">
                    {lang === 'hi' ? 'आपका बैग खाली है। 52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश जोड़ें!' : 'Your bag is empty. Add our 52-Herb AK Ayurveda Chyawanprash to get started.'}
                  </p>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="mt-5 rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#143326] transition-colors cursor-pointer"
                  >
                    {lang === 'hi' ? 'उत्पाद देखें' : 'Browse Products'}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Free shipping indicator */}
                  <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] px-4 py-3 text-xs text-stone-700 dark:text-stone-300 flex items-center gap-2.5">
                    <Truck className="w-4 h-4 text-[#2D6A4F] dark:text-emerald-400 shrink-0" />
                    <span>
                      {subtotal >= BRAND_INFO.freeShippingThreshold
                        ? lang === 'hi'
                          ? 'बधाई! इस ऑर्डर पर पैन-इंडिया डिलीवरी बिल्कुल मुफ्त है।'
                          : 'Unlocked! Free Pan-India delivery applied to this order.'
                        : lang === 'hi'
                          ? `मुफ्त डिलीवरी के लिए ₹${BRAND_INFO.freeShippingThreshold - subtotal} और जोड़ें।`
                          : `Add ₹${BRAND_INFO.freeShippingThreshold - subtotal} more to unlock free shipping.`}
                    </span>
                  </div>

                  {items.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="flex gap-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-4"
                    >
                      <ImageWithFallback
                        src={product.imageUrl}
                        alt={lang === 'hi' ? product.nameHi : product.nameEn}
                        className="w-20 h-20 rounded-lg object-cover shrink-0 bg-stone-100 dark:bg-stone-900"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-stone-500 dark:text-stone-400">{product.weight}</p>
                        <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                          {lang === 'hi' ? product.nameHi : product.nameEn}
                        </h3>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-sm font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                            ₹{product.price * quantity}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(product.id, -1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 rounded-lg border border-stone-200 dark:border-stone-700 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(product.id, 1)}
                              aria-label="Increase quantity"
                              className="w-8 h-8 rounded-lg border border-stone-200 dark:border-stone-700 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemove(product.id)}
                              aria-label="Remove item"
                              className="p-2 text-stone-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Coupon & Reward Points */}
                  <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-4 space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder={lang === 'hi' ? 'कूपन कोड (AYUR10 या लॉयल्टी कोड)' : 'Promo or Loyalty code (e.g. AYUR10)'}
                        className="flex-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon()}
                        className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer whitespace-nowrap"
                      >
                        {validLoyaltyCoupon
                          ? lang === 'hi'
                            ? `लागू (₹${validLoyaltyCoupon.discountAmount})`
                            : `Applied (₹${validLoyaltyCoupon.discountAmount})`
                          : couponApplied
                            ? lang === 'hi'
                              ? 'लागू (10%)'
                              : 'Applied'
                            : lang === 'hi'
                              ? 'लागू करें'
                              : 'Apply'}
                      </button>
                    </div>

                    {activeLoyaltyCoupons.length > 0 && (
                      <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-1.5">
                        <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                          {lang === 'hi' ? 'आपके सक्रिय लॉयल्टी कूपन:' : 'Your active loyalty coupons:'}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {activeLoyaltyCoupons.map((cpn) => {
                            const selected = validLoyaltyCoupon?.id === cpn.id;
                            return (
                              <button
                                key={cpn.id}
                                type="button"
                                onClick={() => handleApplyCoupon(cpn.code)}
                                className={`rounded-md border px-2.5 py-1 text-[11px] font-mono transition-colors cursor-pointer ${
                                  selected
                                    ? 'border-[#1B4332] bg-[#1B4332]/10 dark:bg-emerald-950/60 text-[#1B4332] dark:text-emerald-300 font-semibold'
                                    : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-400'
                                }`}
                              >
                                {cpn.code} · ₹{cpn.discountAmount} {lang === 'hi' ? 'छूट' : 'off'}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {availablePoints >= 25 && (
                      <label className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800 cursor-pointer text-xs text-stone-700 dark:text-stone-300">
                        <span>
                          {lang === 'hi'
                            ? `आयुर्वेद रिवॉर्ड पॉइंट्स रिडीम करें (उपलब्ध: ${availablePoints} pts · बचत ₹${maxRedeemable})`
                            : `Redeem AyurPoints (${availablePoints} available · Save ₹${maxRedeemable})`}
                        </span>
                        <input
                          type="checkbox"
                          checked={redeemPoints}
                          onChange={(e) => setRedeemPoints(e.target.checked)}
                          className="w-4 h-4 accent-[#1B4332]"
                        />
                      </label>
                    )}

                    {formError && <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="ak-checkout-form" onSubmit={handleConfirmOrder} className="space-y-5">
              {!user && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
                  <span>
                    {lang === 'hi'
                      ? 'ऑर्डर ट्रैक करने और रिवॉर्ड पॉइंट्स पाने के लिए गूगल से साइन इन करें।'
                      : 'Sign in with Google to track your order and earn AyurPoints.'}
                  </span>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="rounded-lg bg-[#1B4332] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'hi' ? 'साइन इन' : 'Sign In'}
                  </button>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-3">
                  {lang === 'hi' ? '1. डिलीवरी विवरण' : '1. Shipping Address'}
                </h3>
                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={lang === 'hi' ? 'पूरा नाम' : 'Full Name'}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={lang === 'hi' ? 'मोबाइल नंबर (+91...)' : 'Mobile Number (+91...)'}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                  />
                  <textarea
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={lang === 'hi' ? 'मकान नंबर, मोहल्ला, लैंडमार्क' : 'House No, Street, Landmark'}
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={lang === 'hi' ? 'शहर (जैसे चूरू)' : 'City (e.g. Churu)'}
                      className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                    />
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder={lang === 'hi' ? 'पिनकोड (331001)' : 'Pincode (331001)'}
                      className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3.5 py-2.5 text-sm font-mono tabular-nums text-stone-900 dark:text-stone-100"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Gateway Section */}
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-3">
                  {lang === 'hi' ? '2. सुरक्षित ऑनलाइन पेमेंट विकल्प' : '2. Secure Payment Method'}
                </h3>
                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  {(
                    [
                      { id: 'upi', label: 'UPI / GPay / PhonePe', icon: Smartphone },
                      { id: 'card', label: lang === 'hi' ? 'डेबिट / क्रेडिट कार्ड' : 'Debit / Credit Card', icon: CreditCard },
                      { id: 'netbanking', label: lang === 'hi' ? 'नेट बैंकिंग' : 'Net Banking', icon: Landmark },
                      { id: 'cod', label: lang === 'hi' ? 'कैश ऑन डिलीवरी' : 'Cash on Delivery', icon: Truck },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPaymentMethod(id)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium text-left transition-colors cursor-pointer ${
                        paymentMethod === id
                          ? 'border-[#1B4332] bg-[#1B4332]/8 dark:bg-emerald-950/50 text-[#1B4332] dark:text-emerald-300'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>

                {paymentMethod !== 'cod' ? (
                  <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-4 space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="space-y-1 text-xs">
                        <p className="font-semibold text-stone-900 dark:text-stone-100">
                          {lang === 'hi'
                            ? 'Razorpay सुरक्षित पेमेंट गेटवे'
                            : 'Razorpay Verified Payment Gateway'}
                        </p>
                        <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
                          {paymentMethod === 'upi'
                            ? lang === 'hi'
                              ? 'आगे बढ़ने पर आधिकारिक Razorpay चेकआउट खुलेगा जहाँ आप GPay, PhonePe, Paytm या किसी भी UPI ऐप से सुरक्षित भुगतान कर सकते हैं।'
                              : 'Proceeding opens the official Razorpay checkout where you can pay instantly via GPay, PhonePe, Paytm, or any UPI app.'
                            : paymentMethod === 'card'
                              ? lang === 'hi'
                                ? 'आगे बढ़ने पर आधिकारिक Razorpay चेकआउट खुलेगा। आपका कार्ड विवरण 256-bit एन्क्रिप्शन के साथ सीधे Razorpay द्वारा सुरक्षित प्रोसेस होता है।'
                                : 'Proceeding opens the PCI-DSS certified Razorpay checkout. Your card details are encrypted and processed directly by Razorpay.'
                              : lang === 'hi'
                                ? 'आगे बढ़ने पर Razorpay चेकआउट में SBI, HDFC, ICICI, BOB, PNB सहित सभी प्रमुख भारतीय बैंकों से सुरक्षित नेट बैंकिंग करें।'
                                : 'Proceeding opens Razorpay checkout supporting SBI, HDFC, ICICI, BOB, PNB, and all major Indian banks.'}
                        </p>
                      </div>
                    </div>

                    {!checkingGateway && gatewayConfig && !gatewayConfig.configured && (
                      <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 flex items-start gap-2 text-[11px] text-amber-900 dark:text-amber-200">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          {lang === 'hi'
                            ? 'ऑनलाइन पेमेंट चालू करने के लिए Settings → Secrets में RAZORPAY_KEY_ID और RAZORPAY_KEY_SECRET जोड़ें। तब तक आप कैश ऑन डिलीवरी (COD) से ऑर्डर कर सकते हैं।'
                            : 'To activate online payments, configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings → Secrets. Cash on Delivery (COD) is available right now.'}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-stone-600 dark:text-stone-400 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-3.5">
                    {lang === 'hi'
                      ? 'डिलीवरी के समय नकद या UPI से भुगतान करें। चूरू शहर में सेम-डे डिलीवरी उपलब्ध।'
                      : 'Pay via cash or UPI at your doorstep upon delivery. Same-day delivery available within Churu.'}
                  </p>
                )}
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{formError}</p>
              )}
            </form>
          )}

          {step === 'success' && receipt && (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="w-14 h-14 text-[#1B4332] dark:text-emerald-400 mx-auto" />
              <h3 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
                {lang === 'hi' ? 'धन्यवाद! आपका ऑर्डर कन्फर्म है' : 'Thank You! Order Confirmed'}
              </h3>
              <p className="font-mono text-sm text-stone-600 dark:text-stone-300 tabular-nums">
                {receipt.orderNumber} · ₹{receipt.total}
              </p>
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-5 text-left text-sm space-y-2">
                {receipt.razorpayPaymentId && (
                  <p className="text-xs font-mono text-stone-700 dark:text-stone-300 pb-2 border-b border-stone-100 dark:border-stone-800">
                    {lang === 'hi' ? 'Razorpay पेमेंट ID:' : 'Razorpay Payment ID:'}{' '}
                    <span className="font-semibold text-[#1B4332] dark:text-emerald-400">
                      {receipt.razorpayPaymentId}
                    </span>
                  </p>
                )}
                <p className="text-stone-700 dark:text-stone-300">
                  {lang === 'hi'
                    ? 'आपका ताजा च्यवनप्राश बैच हमारी चूरू औषधशाला में पैकिंग के लिए भेज दिया गया है।'
                    : 'Your fresh small-batch order is now preparing for dispatch at our Churu apothecary.'}
                </p>
                <p className="text-xs font-medium text-[#1B4332] dark:text-emerald-400">
                  {lang === 'hi'
                    ? `+${receipt.earnedPoints} आयुर्वेद रिवॉर्ड पॉइंट्स आपके खाते में जुड़ गए हैं!`
                    : `+${receipt.earnedPoints} AyurPoints credited to your rewards wallet!`}
                </p>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                className="w-full rounded-lg bg-[#1B4332] py-3 text-sm font-medium text-white hover:bg-[#143326] transition-colors cursor-pointer"
              >
                {lang === 'hi' ? 'ऑर्डर ट्रैक करें' : 'Done & Track Order'}
              </button>
            </div>
          )}
        </div>

        {/* Footer totals & CTA */}
        {step !== 'success' && items.length > 0 && (
          <div className="border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-3">
            <div className="space-y-1.5 text-xs text-stone-600 dark:text-stone-400">
              <div className="flex justify-between">
                <span>{lang === 'hi' ? 'कुल उत्पाद राशि' : 'Subtotal'}</span>
                <span className="font-mono tabular-nums">₹{subtotal}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#1B4332] dark:text-emerald-400">
                  <span>
                    {validLoyaltyCoupon
                      ? lang === 'hi'
                        ? `लॉयल्टी कूपन (${validLoyaltyCoupon.code})`
                        : `Loyalty Coupon (${validLoyaltyCoupon.code})`
                      : lang === 'hi'
                        ? 'कूपन छूट (AYUR10)'
                        : 'Coupon Discount (AYUR10)'}
                  </span>
                  <span className="font-mono tabular-nums">-₹{couponDiscount}</span>
                </div>
              )}
              {pointsDiscount > 0 && (
                <div className="flex justify-between text-[#1B4332] dark:text-emerald-400">
                  <span>{lang === 'hi' ? 'रिवॉर्ड पॉइंट्स छूट' : 'AyurPoints Redeemed'}</span>
                  <span className="font-mono tabular-nums">-₹{pointsDiscount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>{lang === 'hi' ? 'डिलीवरी शुल्क' : 'Shipping'}</span>
                <span className="font-mono tabular-nums">
                  {shippingFee === 0 ? (lang === 'hi' ? 'मुफ्त' : 'Free') : `₹${shippingFee}`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 dark:border-stone-800 text-base font-semibold text-stone-900 dark:text-stone-100">
                <span>{lang === 'hi' ? 'कुल देय राशि (कर सहित)' : 'Total Payable (Incl. all taxes)'}</span>
                <span className="font-mono tabular-nums">₹{grandTotal}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={handleProceedToCheckout}
                className="w-full rounded-lg bg-[#1B4332] py-3 text-sm font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer"
              >
                {lang === 'hi' ? `सुरक्षित चेकआउट — ₹${grandTotal}` : `Proceed to Checkout — ₹${grandTotal}`}
              </button>
            ) : (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-3 text-xs font-medium text-stone-700 dark:text-stone-300 cursor-pointer"
                >
                  {lang === 'hi' ? 'वापस' : 'Back'}
                </button>
                <button
                  type="submit"
                  form="ak-checkout-form"
                  disabled={submitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] py-3 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {submitting
                      ? lang === 'hi'
                        ? paymentMethod === 'cod'
                          ? 'ऑर्डर कन्फर्म हो रहा है...'
                          : 'Razorpay से जुड़ रहा है...'
                        : paymentMethod === 'cod'
                          ? 'Confirming Order...'
                          : 'Connecting to Razorpay...'
                      : paymentMethod === 'cod'
                        ? lang === 'hi'
                          ? `₹${grandTotal} का COD ऑर्डर कन्फर्म करें`
                          : `Confirm COD Order · ₹${grandTotal}`
                        : lang === 'hi'
                          ? `Razorpay से ₹${grandTotal} भुगतान करें`
                          : `Pay ₹${grandTotal} with Razorpay`}
                  </span>
                </button>
              </div>
            )}

            {onOpenPolicy && (
              <p className="text-[11px] leading-relaxed text-stone-500 dark:text-stone-400 text-center">
                {lang === 'hi' ? 'Razorpay सुरक्षित भुगतान · ऑर्डर करके आप हमारी ' : 'Secured by Razorpay · By ordering you agree to our '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPolicy('terms');
                  }}
                  className="underline hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                >
                  {lang === 'hi' ? 'नियम व शर्तें' : 'Terms'}
                </button>
                {', '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPolicy('privacy');
                  }}
                  className="underline hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                >
                  {lang === 'hi' ? 'गोपनीयता नीति' : 'Privacy'}
                </button>
                {', '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPolicy('refund');
                  }}
                  className="underline hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                >
                  {lang === 'hi' ? 'कैंसिल व रिफंड नीति' : 'Refund Policy'}
                </button>
                {' & '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPolicy('shipping');
                  }}
                  className="underline hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                >
                  {lang === 'hi' ? 'शिपिंग नीति' : 'Shipping Policy'}
                </button>
                {lang === 'hi' ? ' से सहमत हैं।' : '.'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
