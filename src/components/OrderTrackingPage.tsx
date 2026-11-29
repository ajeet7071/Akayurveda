import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  Phone,
  Search,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { BRAND_INFO } from '../data/catalogData';
import type { Language, OrderRecord, OrderStatus } from '../types';
import {
  buildCourierTrackingUrl,
  buildDefaultCourierLogistics,
  formatFirestoreDate,
  sanitizeTrackingUrl,
} from '../services/storeService';
import { downloadOrderPdfInvoice } from '../services/invoiceService';

interface Props {
  lang: Language;
  user: User | null;
  orderId: string;
  userOrders: OrderRecord[];
  onSelectOrderId: (nextOrderId: string) => void;
  onBackToDashboard: () => void;
  onSignIn: () => Promise<void>;
  onOpenConsult: () => void;
}

const PROGRESS_STAGES = [
  {
    key: 'processing',
    labelEn: 'Processing',
    labelHi: 'प्रोसेसिंग',
    icon: ClipboardCheck,
  },
  {
    key: 'packed',
    labelEn: 'Packed',
    labelHi: 'पैक हो गया',
    icon: PackageCheck,
  },
  {
    key: 'shipped',
    labelEn: 'Shipped',
    labelHi: 'शिप हो गया',
    icon: Truck,
  },
  {
    key: 'delivered',
    labelEn: 'Delivered',
    labelHi: 'डिलीवर हो गया',
    icon: CheckCircle2,
  },
] as const;

function getProgressMetrics(status: OrderStatus): { stageIndex: number; percent: number } {
  switch (status) {
    case 'confirmed':
      return { stageIndex: 0, percent: 18 };
    case 'packed':
      return { stageIndex: 1, percent: 48 };
    case 'dispatched':
      return { stageIndex: 2, percent: 74 };
    case 'out_for_delivery':
      return { stageIndex: 2, percent: 88 };
    case 'delivered':
      return { stageIndex: 3, percent: 100 };
    default:
      return { stageIndex: -1, percent: 0 };
  }
}

function getStatusStepRank(status: OrderStatus): number {
  switch (status) {
    case 'confirmed':
      return 1;
    case 'packed':
      return 2;
    case 'dispatched':
      return 3;
    case 'out_for_delivery':
      return 4;
    case 'delivered':
      return 5;
    default:
      return 0;
  }
}

export const OrderTrackingPage: React.FC<Props> = ({
  lang,
  user,
  orderId,
  userOrders,
  onSelectOrderId,
  onBackToDashboard,
  onSignIn,
  onOpenConsult,
}) => {
  const [liveOrder, setLiveOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lookupError, setLookupError] = useState<string>('');
  const [lookupInput, setLookupInput] = useState<string>(orderId);
  const [copiedField, setCopiedField] = useState<'awb' | 'link' | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    setLookupInput(orderId);
  }, [orderId]);

  // Real-time Firestore listener fetching directly by Order ID
  useEffect(() => {
    if (!user) {
      setLiveOrder(null);
      setLoading(false);
      setLookupError('');
      return;
    }

    const trimmed = orderId.trim();
    if (!trimmed) {
      setLiveOrder(null);
      setLoading(false);
      setLookupError('');
      return;
    }

    setLoading(true);
    setLookupError('');

    const orderRef = doc(db, 'orders', trimmed);
    const unsub = onSnapshot(
      orderRef,
      (snap) => {
        if (!snap.exists()) {
          setLiveOrder(null);
          setLookupError(
            lang === 'hi'
              ? `ऑर्डर ID "${trimmed}" नहीं मिला। कृपया अपने अकाउंट डैशबोर्ड से सही ऑर्डर चुनें।`
              : `No order found for ID "${trimmed}". Select an order below or verify your Order ID.`
          );
        } else {
          setLiveOrder({
            id: snap.id,
            ...(snap.data() as Omit<OrderRecord, 'id'>),
          });
          setLookupError('');
        }
        setLoading(false);
      },
      (err) => {
        console.error(
          'Firestore Order Tracking Listener Error:',
          JSON.stringify({
            error: err instanceof Error ? err.message : String(err),
            operationType: 'get',
            path: `orders/${trimmed}`,
            userId: user.uid,
          })
        );
        setLiveOrder(null);
        setLookupError(
          lang === 'hi'
            ? 'यह ऑर्डर उपलब्ध नहीं है या किसी अन्य खाते से जुड़ा है।'
            : 'This order could not be accessed—verify the Order ID or ensure you are signed into the account that placed it.'
        );
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user, orderId, lang]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim();
    if (!cleaned) return;
    const matchByNumOrId = userOrders.find(
      (o) =>
        o.id.toLowerCase() === cleaned.toLowerCase() ||
        o.orderNumber.toLowerCase() === cleaned.toLowerCase()
    );
    onSelectOrderId(matchByNumOrId ? matchByNumOrId.id : cleaned);
  };

  const handleCopy = async (text: string, field: 'awb' | 'link') => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2200);
  };

  const handleDownloadInvoice = async () => {
    if (!liveOrder) return;
    setDownloadingPdf(true);
    try {
      await downloadOrderPdfInvoice(liveOrder, lang);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const statusLabel = (s: OrderStatus) => {
    const map: Record<OrderStatus, [string, string]> = {
      confirmed: ['प्रोसेसिंग (ऑर्डर कन्फर्म)', 'Processing (Order Confirmed)'],
      packed: ['पैक हो गया', 'Packed & Tamper-Sealed'],
      dispatched: ['शिप हो गया (ट्रांसिट में)', 'Shipped (In Transit)'],
      out_for_delivery: ['डिलीवरी के लिए निकला', 'Out for Delivery'],
      delivered: ['डिलीवर हो गया', 'Delivered Safely'],
      cancelled: ['रद्द किया गया', 'Cancelled'],
    };
    return lang === 'hi' ? map[s][0] : map[s][1];
  };

  if (!user) {
    return (
      <section className="max-w-2xl mx-auto px-6 py-20 text-center space-y-5">
        <Truck className="w-12 h-12 text-[#1B4332] dark:text-emerald-400 mx-auto" />
        <h1 className="font-display text-3xl font-semibold text-stone-900 dark:text-stone-100">
          {lang === 'hi' ? 'लाइव ऑर्डर और कूरियर ट्रैकिंग' : 'Live Order & Courier Tracking'}
        </h1>
        <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          {lang === 'hi'
            ? 'अपने ऑर्डर की रीयल-टाइम लॉजिस्टिक्स स्थिति और कूरियर विवरण देखने के लिए कृपया अपने गूगल खाते से साइन इन करें।'
            : 'Sign in with your Google account to view real-time logistics scans, courier AWB details, and delivery updates for your order.'}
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

  const defaults = liveOrder
    ? buildDefaultCourierLogistics(liveOrder.shippingAddress, liveOrder.orderNumber)
    : null;
  const courierName = liveOrder?.courierName || defaults?.courierName || 'AK Ayurveda Logistics';
  const awbNumber = liveOrder?.awbNumber || defaults?.awbNumber || '—';
  const courierTrackingUrl = liveOrder
    ? sanitizeTrackingUrl(liveOrder.courierTrackingUrl) ||
      buildCourierTrackingUrl(courierName, awbNumber)
    : '';
  const estimatedDelivery = liveOrder?.estimatedDelivery || defaults?.estimatedDelivery || '2–5 Business Days';
  const currentHub =
    liveOrder?.currentHub ||
    (liveOrder?.orderStatus === 'delivered'
      ? liveOrder.shippingAddress
      : liveOrder?.orderStatus === 'out_for_delivery'
        ? lang === 'hi'
          ? 'स्थानीय डिलीवरी हब (आपके शहर में)'
          : 'Local Destination Delivery Hub'
        : defaults?.currentHub || 'AK Ayurveda Dispatch Center, Churu');

  const progress = liveOrder ? getProgressMetrics(liveOrder.orderStatus) : { stageIndex: -1, percent: 0 };
  const rank = liveOrder ? getStatusStepRank(liveOrder.orderStatus) : 0;
  const isCancelled = liveOrder?.orderStatus === 'cancelled';

  const transitEvents = liveOrder
    ? [
        {
          rank: 5,
          titleEn: 'Delivered Safely',
          titleHi: 'सुरक्षित डिलीवर हुआ',
          locationEn: liveOrder.shippingAddress,
          locationHi: liveOrder.shippingAddress,
          detailEn: 'Package handed over to recipient. Thank you for choosing AK Ayurveda.',
          detailHi: 'पैकेज सुरक्षित रूप से ग्राहक को सौंप दिया गया। ए के आयुर्वेदा चुनने के लिए धन्यवाद।',
        },
        {
          rank: 4,
          titleEn: 'Out for Delivery',
          titleHi: 'डिलीवरी के लिए रवाना',
          locationEn: 'Local Destination Delivery Station',
          locationHi: 'स्थानीय डिलीवरी केंद्र',
          detailEn: `Assigned to ${courierName} delivery executive. Keep your phone reachable.`,
          detailHi: `${courierName} डिलीवरी एग्जीक्यूटिव पैकेज लेकर निकले हैं। कृपया फ़ोन उपलब्ध रखें।`,
        },
        {
          rank: 3,
          titleEn: 'Shipped & In Transit',
          titleHi: 'शिप किया गया (रास्ते में)',
          locationEn: currentHub,
          locationHi: currentHub,
          detailEn: `Handed over to ${courierName} · Waybill / AWB: ${awbNumber}.`,
          detailHi: `${courierName} को सौंपा गया · AWB ट्रैकिंग नंबर: ${awbNumber}।`,
        },
        {
          rank: 2,
          titleEn: 'Quality Checked & Packed in Glass-Safe Box',
          titleHi: 'गुणवत्ता जांच व सुरक्षित काँच-जार पैकिंग पूर्ण',
          locationEn: 'AK Ayurveda Apothecary, Subash Chowk, Churu (331001)',
          locationHi: 'ए के आयुर्वेदा औषधशाला, सुभाष चौक, चूरू (331001)',
          detailEn: 'Fresh small-batch jar tamper-sealed and double-cushioned for transit.',
          detailHi: 'ताजे बैच के जार को टैम्पर-सील और डबल-कुशन बॉक्स में सुरक्षित पैक किया गया।',
        },
        {
          rank: 1,
          titleEn: 'Order Confirmed at Churu Facility',
          titleHi: 'चूरू औषधशाला में ऑर्डर कन्फर्म',
          locationEn: 'AK Ayurveda Churu Order Desk (331001)',
          locationHi: 'ए के आयुर्वेदा चूरू ऑर्डर डेस्क (331001)',
          detailEn: `${liveOrder.orderNumber} verified (${liveOrder.paymentMethod.toUpperCase()} · ${liveOrder.paymentStatus}).`,
          detailHi: `${liveOrder.orderNumber} सत्यापित (${liveOrder.paymentMethod.toUpperCase()} · ${liveOrder.paymentStatus})।`,
        },
      ]
    : [];

  return (
    <section className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      {/* Top Breadcrumb & Quick Lookup Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-[#1B4332] dark:hover:text-emerald-400 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'अकाउंट डैशबोर्ड पर वापस जाएँ' : 'Back to Account Dashboard'}</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100">
            {lang === 'hi' ? 'लाइव ऑर्डर एवं कूरियर ट्रैकिंग' : 'Real-Time Order & Courier Tracking'}
          </h1>
        </div>

        {/* Lookup another Order ID or Order Number */}
        <form onSubmit={handleLookupSubmit} className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder={lang === 'hi' ? 'ऑर्डर ID या AKA-... दर्ज करें' : 'Enter Order ID or AKA-...'}
              className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] pl-9 pr-3 py-2 text-xs font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {lang === 'hi' ? 'ट्रैक करें' : 'Track'}
          </button>
        </form>
      </div>

      {/* Quick Switcher across User's Orders */}
      {userOrders.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs text-stone-500 dark:text-stone-400 whitespace-nowrap shrink-0">
            {lang === 'hi' ? 'आपके ऑर्डर:' : 'Your Orders:'}
          </span>
          {userOrders.map((o) => {
            const active = o.id === orderId;
            return (
              <a
                key={o.id}
                href={`/track-order/${o.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectOrderId(o.id);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-[#1B4332] bg-[#1B4332]/10 dark:bg-emerald-950/60 text-[#1B4332] dark:text-emerald-300 font-semibold'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] text-stone-600 dark:text-stone-400 hover:border-stone-400'
                }`}
              >
                {o.orderNumber}
              </a>
            );
          })}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-10 text-center space-y-3">
          <Truck className="w-8 h-8 text-[#1B4332] dark:text-emerald-400 mx-auto animate-pulse" />
          <p className="text-sm text-stone-600 dark:text-stone-300">
            {lang === 'hi'
              ? 'लाइव कूरियर व लॉजिस्टिक्स जानकारी प्राप्त की जा रही है...'
              : 'Fetching real-time logistics and courier details...'}
          </p>
        </div>
      )}

      {/* Empty or Error State */}
      {!loading && (!liveOrder || lookupError) && (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-10 text-center space-y-4">
          <Package className="w-10 h-10 text-stone-400 mx-auto" />
          <p className="text-sm text-stone-700 dark:text-stone-300 max-w-md mx-auto">
            {lookupError ||
              (lang === 'hi'
                ? 'ट्रैक करने के लिए ऊपर अपना ऑर्डर ID दर्ज करें या अकाउंट डैशबोर्ड से कोई ऑर्डर चुनें।'
                : 'Enter your Order ID above or pick an order from your Account Dashboard to view real-time logistics.')}
          </p>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer"
          >
            {lang === 'hi' ? 'मेरे ऑर्डर देखें' : 'View My Orders'}
          </button>
        </div>
      )}

      {/* LIVE TRACKING CONTENT */}
      {!loading && liveOrder && (
        <div className="space-y-6">
          {/* Primary Live Status & Progress Card */}
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 sm:p-7 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-lg font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                    {liveOrder.orderNumber}
                  </span>
                  <span className="text-xs text-stone-400">·</span>
                  <span
                    className={`text-xs font-semibold ${
                      isCancelled
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-[#1B4332] dark:text-emerald-400'
                    }`}
                  >
                    {statusLabel(liveOrder.orderStatus)}
                  </span>
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {lang === 'hi' ? 'ऑर्डर ID:' : 'Order ID:'}{' '}
                  <span className="font-mono">{liveOrder.id}</span> ·{' '}
                  {lang === 'hi' ? 'अंतिम अपडेट:' : 'Last Updated:'}{' '}
                  {formatFirestoreDate(liveOrder.updatedAt || liveOrder.createdAt, lang)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {courierTrackingUrl && (
                  <a
                    href={courierTrackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143326] transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'hi'
                        ? `${courierName} पर ट्रैक करें`
                        : `Track on ${courierName}`}
                    </span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleCopy(window.location.href, 'link')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedField === 'link' ? (
                    <Check className="w-3.5 h-3.5 text-[#1B4332] dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedField === 'link'
                      ? lang === 'hi'
                        ? 'लिंक कॉपी हुआ'
                        : 'Link Copied'
                      : lang === 'hi'
                        ? 'ट्रैकिंग लिंक कॉपी करें'
                        : 'Copy Tracking Link'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleDownloadInvoice}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-[#1B4332] dark:text-emerald-400" />
                  <span>
                    {downloadingPdf
                      ? lang === 'hi'
                        ? 'तैयार हो रहा है...'
                        : 'Generating...'
                      : lang === 'hi'
                        ? 'PDF इनवॉइस'
                        : 'PDF Invoice'}
                  </span>
                </button>
              </div>
            </div>

            {!isCancelled ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-700 dark:text-stone-300">
                    {liveOrder.trackingNote || statusLabel(liveOrder.orderStatus)}
                  </span>
                  <span className="font-mono font-semibold text-[#1B4332] dark:text-emerald-400 tabular-nums">
                    {progress.percent}%
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={progress.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="relative h-2.5 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden"
                >
                  <div
                    className="h-full w-full origin-left rounded-full bg-[#1B4332] dark:bg-emerald-500 transition-transform duration-300"
                    style={{ transform: `scaleX(${progress.percent / 100})` }}
                  />
                </div>

                <div className="grid grid-cols-4 gap-2 pt-1">
                  {PROGRESS_STAGES.map((stage, idx) => {
                    const Icon = stage.icon;
                    const completed =
                      idx < progress.stageIndex || liveOrder.orderStatus === 'delivered';
                    const current =
                      idx === progress.stageIndex && liveOrder.orderStatus !== 'delivered';

                    return (
                      <div key={stage.key} className="flex items-center gap-2">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                            completed
                              ? 'bg-[#1B4332] dark:bg-emerald-600 text-white'
                              : current
                                ? 'bg-[#1B4332] dark:bg-emerald-500 text-white ring-4 ring-[#1B4332]/15 dark:ring-emerald-500/20'
                                : 'bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-400 dark:text-stone-600'
                          }`}
                        >
                          {completed ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Icon className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <span
                          className={`text-xs truncate ${
                            completed || current
                              ? 'font-semibold text-stone-900 dark:text-stone-100'
                              : 'font-medium text-stone-400 dark:text-stone-600'
                          }`}
                        >
                          {lang === 'hi' ? stage.labelHi : stage.labelEn}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 p-4 flex items-start gap-3 text-xs text-red-800 dark:text-red-300">
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {lang === 'hi' ? 'यह ऑर्डर रद्द कर दिया गया है' : 'This Order Has Been Cancelled'}
                  </p>
                  <p>
                    {liveOrder.trackingNote ||
                      (lang === 'hi'
                        ? 'प्रीपेड ऑर्डर का रिफंड 5–7 कार्यदिवस में मूल भुगतान माध्यम में वापस कर दिया जाएगा।'
                        : 'If this was a prepaid order, your refund will be credited back to your original payment source within 5–7 business days.')}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 2-Column Main Logistics Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left (7 cols): Live Logistics Scan Timeline */}
            <div className="lg:col-span-7 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-stone-100 dark:border-stone-800">
                <div>
                  <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi' ? 'लाइव शिपमेंट एवं लॉजिस्टिक्स टाइमलाइन' : 'Live Shipment & Logistics Timeline'}
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    {lang === 'hi'
                      ? 'चूरू औषधशाला से आपके दरवाजे तक प्रत्येक चरण का रीयल-टाइम अपडेट'
                      : 'Real-time transit milestones synced from our Churu dispatch desk'}
                  </p>
                </div>
                <Clock className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0" />
              </div>

              <ol className="space-y-5">
                {transitEvents.map((evt, index) => {
                  const isReached = !isCancelled && rank >= evt.rank;
                  const isCurrent = !isCancelled && rank === evt.rank;
                  const isLast = index === transitEvents.length - 1;

                  return (
                    <li key={evt.rank} className="relative pl-8">
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[11px] top-6 bottom-[-22px] w-0.5 ${
                            isReached && rank > evt.rank
                              ? 'bg-[#1B4332] dark:bg-emerald-500'
                              : 'bg-stone-200 dark:bg-stone-800'
                          }`}
                        />
                      )}
                      <span
                        className={`absolute left-0 top-0.5 w-6 h-6 rounded-full flex items-center justify-center ${
                          isCurrent
                            ? 'bg-[#1B4332] dark:bg-emerald-500 text-white ring-4 ring-[#1B4332]/15 dark:ring-emerald-500/20'
                            : isReached
                              ? 'bg-[#1B4332] dark:bg-emerald-600 text-white'
                              : 'bg-stone-100 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-400'
                        }`}
                      >
                        {isReached ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-stone-400 dark:bg-stone-600" />
                        )}
                      </span>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p
                            className={`text-sm font-semibold ${
                              isReached
                                ? 'text-stone-900 dark:text-stone-100'
                                : 'text-stone-400 dark:text-stone-500'
                            }`}
                          >
                            {lang === 'hi' ? evt.titleHi : evt.titleEn}
                          </p>
                          <span className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
                            {isCurrent
                              ? lang === 'hi'
                                ? 'वर्तमान चरण'
                                : 'Current Status'
                              : isReached
                                ? lang === 'hi'
                                  ? 'पूर्ण'
                                  : 'Completed'
                                : lang === 'hi'
                                  ? 'आगामी'
                                  : 'Upcoming'}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{lang === 'hi' ? evt.locationHi : evt.locationEn}</span>
                        </p>
                        <p
                          className={`text-xs leading-relaxed ${
                            isReached
                              ? 'text-stone-600 dark:text-stone-300'
                              : 'text-stone-400 dark:text-stone-600'
                          }`}
                        >
                          {isCurrent && liveOrder.trackingNote
                            ? liveOrder.trackingNote
                            : lang === 'hi'
                              ? evt.detailHi
                              : evt.detailEn}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Right (5 cols): Courier Partner Details & Order Summary */}
            <div className="lg:col-span-5 space-y-6">
              {/* Courier Partner & Waybill Card */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi' ? 'कूरियर पार्टनर व शिपमेंट विवरण' : 'Courier Partner & Logistics Details'}
                  </h2>
                  <Truck className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                </div>

                <dl className="space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-stone-100 dark:border-stone-800">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'कूरियर पार्टनर' : 'Courier Partner'}
                    </dt>
                    <dd className="font-semibold text-stone-900 dark:text-stone-100 text-right">
                      {courierName}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-stone-100 dark:border-stone-800">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'कंसाइनमेंट / ट्रैकिंग नंबर (AWB)' : 'Consignment / AWB No.'}
                    </dt>
                    <dd className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                        {awbNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(awbNumber, 'awb')}
                        aria-label="Copy consignment number"
                        className="text-[#1B4332] dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        {copiedField === 'awb' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-stone-100 dark:border-stone-800">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'वर्तमान हब लोकेशन' : 'Current Hub'}
                    </dt>
                    <dd className="text-stone-800 dark:text-stone-200 text-right max-w-[65%]">
                      {currentHub}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-stone-100 dark:border-stone-800">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'अनुमानित डिलीवरी' : 'Estimated Delivery'}
                    </dt>
                    <dd className="font-semibold text-[#1B4332] dark:text-emerald-400 text-right">
                      {liveOrder.orderStatus === 'delivered'
                        ? lang === 'hi'
                          ? 'डिलीवर हो चुका'
                          : 'Delivered'
                        : estimatedDelivery}
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'डिस्पैच मूल केंद्र' : 'Dispatch Origin'}
                    </dt>
                    <dd className="text-stone-700 dark:text-stone-300 text-right max-w-[65%]">
                      Subash Chowk, Naya Bass, Churu, Rajasthan - 331001
                    </dd>
                  </div>
                </dl>

                {courierTrackingUrl && (
                  <a
                    href={courierTrackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'hi'
                        ? `${courierName} की वेबसाइट पर लाइव ट्रैक करें`
                        : `Track Live on ${courierName} Website`}
                    </span>
                  </a>
                )}

                <div className="rounded-lg bg-[#FAF9F6] dark:bg-[#111613] border border-stone-200/80 dark:border-stone-800 p-3 flex items-center gap-2.5 text-[11px] text-stone-600 dark:text-stone-300">
                  <ShieldCheck className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                  <span>
                    {lang === 'hi'
                      ? 'शॉक-प्रूफ काँच-जार पैकिंग · क्षतिग्रस्त जार पर 48 घंटे में 100% मुफ्त रिप्लेसमेंट।'
                      : 'Shock-proof glass-jar packaging · 100% free replacement within 48h if damaged in transit.'}
                  </span>
                </div>
              </div>

              {/* Delivery Address & Order Summary Card */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-4">
                <h2 className="font-display text-base font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? 'डिलीवरी पता एवं ऑर्डर विवरण' : 'Delivery Address & Order Summary'}
                </h2>
                <div className="space-y-2 text-xs text-stone-600 dark:text-stone-300">
                  <p className="font-semibold text-stone-900 dark:text-stone-100">
                    {liveOrder.customerName} ·{' '}
                    <span className="font-mono tabular-nums">{liveOrder.customerPhone}</span>
                  </p>
                  <p className="leading-relaxed">{liveOrder.shippingAddress}</p>
                </div>

                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-2 text-xs">
                  <p className="text-stone-800 dark:text-stone-200">{liveOrder.itemSummary}</p>
                  <div className="flex justify-between font-semibold text-stone-900 dark:text-stone-100 pt-1">
                    <span>
                      {lang === 'hi' ? 'कुल राशि' : 'Total Paid / Payable'} ({liveOrder.paymentMethod.toUpperCase()})
                    </span>
                    <span className="font-mono tabular-nums">₹{liveOrder.total}</span>
                  </div>
                  {liveOrder.razorpayPaymentId && (
                    <div className="flex justify-between text-[11px] text-stone-500 dark:text-stone-400">
                      <span>{lang === 'hi' ? 'Razorpay पेमेंट ID' : 'Razorpay Payment ID'}</span>
                      <span className="font-mono text-[#1B4332] dark:text-emerald-400">
                        {liveOrder.razorpayPaymentId}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap gap-2">
                  <a
                    href={`https://wa.me/${BRAND_INFO.phoneRaw}?text=${encodeURIComponent(
                      `Hello AK Ayurveda Churu, I need a delivery update for Order ${liveOrder.orderNumber} (AWB: ${awbNumber}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143326] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'व्हाट्सऐप सहायता' : 'WhatsApp Help'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={onOpenConsult}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'लाइव सपोर्ट' : 'Live Support'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
