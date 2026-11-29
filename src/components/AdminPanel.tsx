import React, { useEffect, useState } from 'react';
import {
  Database,
  Download,
  ExternalLink,
  Link2,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Save,
  Send,
  Shield,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { INITIAL_PRODUCTS } from '../data/catalogData';
import type {
  BackupRecord,
  ConsultationMessage,
  ConsultationThread,
  Language,
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
  ReviewRecord,
} from '../types';
import {
  adminCreateBackupSnapshot,
  adminDeleteProduct,
  adminSaveProduct,
  adminUpdateOrder,
  buildCourierTrackingUrl,
  buildDefaultCourierLogistics,
  COURIER_PARTNERS,
  downloadJsonBackup,
  formatFirestoreDate,
  formatOrderTotal,
  makeSafeId,
  sanitizeTrackingUrl,
  sendConsultationChat,
} from '../services/storeService';

interface Props {
  lang: Language;
  user: User | null;
  isAdmin: boolean;
  products: Product[];
  reviews: ReviewRecord[];
  onSignIn: () => Promise<void>;
}

export const AdminPanel: React.FC<Props> = ({
  lang,
  user,
  isAdmin,
  products,
  reviews,
  onSignIn,
}) => {
  const [adminTab, setAdminTab] = useState<'overview' | 'orders' | 'products' | 'chat' | 'backups'>('overview');
  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [threads, setThreads] = useState<ConsultationThread[]>([]);
  const [activeThread, setActiveThread] = useState<ConsultationThread | null>(null);
  const [threadMessages, setThreadMessages] = useState<ConsultationMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [autoSchedule, setAutoSchedule] = useState<'daily' | 'weekly' | 'manual'>(() => {
    return (localStorage.getItem('ak_admin_backup_schedule') as 'daily' | 'weekly' | 'manual') || 'daily';
  });
  const [notice, setNotice] = useState('');

  // Product editor state
  const [newNameEn, setNewNameEn] = useState('');
  const [newNameHi, setNewNameHi] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('chyawanprash');
  const [newPrice, setNewPrice] = useState('950');
  const [newMrp, setNewMrp] = useState('1150');
  const [newWeight, setNewWeight] = useState('1 kg Glass Jar');
  const [newStock, setNewStock] = useState('50');
  const [newDescEn, setNewDescEn] = useState('');
  const [newDescHi, setNewDescHi] = useState('');

  // Order courier & consignment tracking editor state
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [courierPreset, setCourierPreset] = useState<string>('dtdc');
  const [courierNameInput, setCourierNameInput] = useState<string>('');
  const [awbInput, setAwbInput] = useState<string>('');
  const [trackingUrlInput, setTrackingUrlInput] = useState<string>('');
  const [isCustomUrlOverride, setIsCustomUrlOverride] = useState<boolean>(false);
  const [currentHubInput, setCurrentHubInput] = useState<string>('');
  const [estimatedDeliveryInput, setEstimatedDeliveryInput] = useState<string>('');
  const [trackingNoteInput, setTrackingNoteInput] = useState<string>('');
  const [autoMarkDispatched, setAutoMarkDispatched] = useState<boolean>(true);
  const [savingTracking, setSavingTracking] = useState<boolean>(false);

  useEffect(() => {
    if (!user || !isAdmin) return;

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc')),
      (snap) => {
        setAllOrders(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubThreads = onSnapshot(
      query(collection(db, 'consultations'), orderBy('updatedAt', 'desc')),
      (snap) => {
        setThreads(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConsultationThread, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'consultations')
    );

    const unsubBackups = onSnapshot(
      query(collection(db, 'backups'), orderBy('createdAt', 'desc')),
      (snap) => {
        setBackups(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BackupRecord, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'backups')
    );

    return () => {
      unsubOrders();
      unsubThreads();
      unsubBackups();
    };
  }, [user, isAdmin]);

  useEffect(() => {
    if (!activeThread || !isAdmin) {
      setThreadMessages([]);
      return;
    }
    const unsub = onSnapshot(
      query(collection(db, 'consultations', activeThread.id, 'messages'), orderBy('createdAt', 'asc')),
      (snap) => {
        setThreadMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConsultationMessage, 'id'>) }))
        );
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `consultations/${activeThread.id}/messages`)
    );
    return () => unsub();
  }, [activeThread, isAdmin]);

  if (!user) {
    return (
      <section className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
        <Shield className="w-10 h-10 text-[#1B4332] dark:text-emerald-400 mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
          {lang === 'hi' ? 'AK Ayurveda एडमिन पैनल' : 'AK Ayurveda Admin Console'}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {lang === 'hi' ? 'एडमिन खातों से साइन इन करें।' : 'Sign in with your verified store administrator account.'}
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="rounded-lg bg-[#1B4332] px-6 py-2.5 text-sm font-medium text-white cursor-pointer"
        >
          {lang === 'hi' ? 'गूगल साइन इन' : 'Sign In with Google'}
        </button>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-xl mx-auto px-6 py-20 text-center space-y-3">
        <Shield className="w-10 h-10 text-amber-700 mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
          {lang === 'hi' ? 'एडमिन अनुमति आवश्यक' : 'Administrator Access Required'}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {lang === 'hi'
            ? 'यह पैनल केवल AK Ayurveda चूरू के अधिकृत स्टोर स्वामी के लिए सुरक्षित है।'
            : 'This console is restricted to verified AK Ayurveda Churu store administrators.'}
        </p>
      </section>
    );
  }

  const totalRevenue = formatOrderTotal(allOrders);
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleStatusChange = async (order: OrderRecord, nextStatus: OrderStatus) => {
    const defaults = buildDefaultCourierLogistics(order.shippingAddress, order.orderNumber);
    const courierName = order.courierName || defaults.courierName;
    const awbNumber = order.awbNumber || defaults.awbNumber;
    const courierTrackingUrl =
      sanitizeTrackingUrl(order.courierTrackingUrl) ||
      buildCourierTrackingUrl(courierName, awbNumber);

    const notes: Record<OrderStatus, string> = {
      confirmed: 'Order confirmed at AK Ayurveda Churu store',
      packed: 'Fresh glass jar sealed & packed in shock-proof box at Churu apothecary',
      dispatched: `Dispatched via ${courierName} (Consignment/AWB: ${awbNumber}) from Churu, Rajasthan`,
      out_for_delivery: `Out for delivery via ${courierName} executive`,
      delivered: 'Delivered safely — Thank you for choosing AK Ayurveda',
      cancelled: 'Order cancelled by store admin',
    };
    const hubs: Record<OrderStatus, string> = {
      confirmed: 'AK Ayurveda Order Desk, Churu (331001)',
      packed: 'AK Ayurveda Packing Facility, Subash Chowk, Churu (331001)',
      dispatched: `${courierName} — Churu Regional Sorting Hub`,
      out_for_delivery: 'Destination City Delivery Hub',
      delivered: order.shippingAddress.slice(0, 120),
      cancelled: 'Cancelled at Churu Facility',
    };
    const nextPay =
      nextStatus === 'delivered'
        ? 'paid'
        : nextStatus === 'cancelled' && order.paymentStatus === 'paid'
          ? 'refunded'
          : order.paymentStatus;
    await adminUpdateOrder(order.id, nextStatus, nextPay, notes[nextStatus], {
      courierName,
      awbNumber,
      courierTrackingUrl,
      currentHub: hubs[nextStatus],
      estimatedDelivery: order.estimatedDelivery || defaults.estimatedDelivery,
    });
    setNotice(`${order.orderNumber} updated to ${nextStatus} (${courierName} · ${awbNumber}).`);
  };

  const openTrackingEditor = (order: OrderRecord) => {
    if (editingOrderId === order.id) {
      setEditingOrderId(null);
      return;
    }
    const defaults = buildDefaultCourierLogistics(order.shippingAddress, order.orderNumber);
    const existingCourier = (order.courierName || defaults.courierName).trim();
    const existingAwb = (order.awbNumber || '').trim();
    const matchedPartner = COURIER_PARTNERS.find((p) =>
      p.keywords.some((kw) => existingCourier.toLowerCase().includes(kw))
    );

    const preset = matchedPartner ? matchedPartner.id : 'custom';
    const effectiveCourierName = matchedPartner ? matchedPartner.name : existingCourier;
    const autoUrl = buildCourierTrackingUrl(effectiveCourierName, existingAwb);
    const storedUrl = sanitizeTrackingUrl(order.courierTrackingUrl);

    setEditingOrderId(order.id);
    setCourierPreset(preset);
    setCourierNameInput(effectiveCourierName);
    setAwbInput(existingAwb);
    setTrackingUrlInput(storedUrl || autoUrl);
    setIsCustomUrlOverride(Boolean(storedUrl && storedUrl !== autoUrl));
    setCurrentHubInput(order.currentHub || defaults.currentHub);
    setEstimatedDeliveryInput(order.estimatedDelivery || defaults.estimatedDelivery);
    setTrackingNoteInput(order.trackingNote || '');
    setAutoMarkDispatched(order.orderStatus === 'confirmed' || order.orderStatus === 'packed');
  };

  const handleCourierPresetChange = (nextPreset: string) => {
    setCourierPreset(nextPreset);
    const matched = COURIER_PARTNERS.find((p) => p.id === nextPreset);
    const nextName = matched ? matched.name : nextPreset === 'custom' ? '' : courierNameInput;
    setCourierNameInput(nextName);
    if (!isCustomUrlOverride) {
      setTrackingUrlInput(buildCourierTrackingUrl(nextName, awbInput));
    }
  };

  const handleCourierNameInputChange = (val: string) => {
    setCourierNameInput(val);
    if (!isCustomUrlOverride) {
      setTrackingUrlInput(buildCourierTrackingUrl(val, awbInput));
    }
  };

  const handleAwbInputChange = (val: string) => {
    const cleaned = val.slice(0, 40);
    setAwbInput(cleaned);
    if (!isCustomUrlOverride) {
      setTrackingUrlInput(buildCourierTrackingUrl(courierNameInput, cleaned));
    }
  };

  const handleResetAutoUrl = () => {
    setIsCustomUrlOverride(false);
    setTrackingUrlInput(buildCourierTrackingUrl(courierNameInput, awbInput));
  };

  const handleSaveOrderTracking = async (e: React.FormEvent, order: OrderRecord) => {
    e.preventDefault();
    const cleanCourier = courierNameInput.trim();
    const cleanAwb = awbInput.trim();
    if (!cleanCourier || !cleanAwb) {
      setNotice(
        lang === 'hi'
          ? 'कृपया कूरियर का नाम और कंसाइनमेंट / ट्रैकिंग नंबर दोनों दर्ज करें।'
          : 'Please enter both the courier partner name and consignment/tracking number.'
      );
      return;
    }

    setSavingTracking(true);
    try {
      const autoUrl = buildCourierTrackingUrl(cleanCourier, cleanAwb);
      const finalUrl = sanitizeTrackingUrl(trackingUrlInput) || autoUrl;
      const shouldDispatch =
        autoMarkDispatched && (order.orderStatus === 'confirmed' || order.orderStatus === 'packed');
      const nextStatus: OrderStatus = shouldDispatch ? 'dispatched' : order.orderStatus;
      const nextNote =
        trackingNoteInput.trim() ||
        `Dispatched via ${cleanCourier} (Consignment/AWB: ${cleanAwb}) from AK Ayurveda Churu`;
      const nextHub =
        currentHubInput.trim() || `${cleanCourier} — Churu Dispatch Hub, Rajasthan`;
      const nextEta = estimatedDeliveryInput.trim() || order.estimatedDelivery || '2–5 Business Days';

      await adminUpdateOrder(order.id, nextStatus, order.paymentStatus, nextNote, {
        courierName: cleanCourier,
        awbNumber: cleanAwb,
        courierTrackingUrl: finalUrl,
        currentHub: nextHub,
        estimatedDelivery: nextEta,
      });

      setNotice(
        lang === 'hi'
          ? `ऑर्डर ${order.orderNumber} की कूरियर डिटेल (${cleanCourier} · ${cleanAwb}) व ट्रैकिंग लिंक सेव हो गई। यह तुरंत ग्राहक के ट्रैकिंग पेज पर दिखाई देगी।`
          : `Saved tracking for ${order.orderNumber} (${cleanCourier} · ${cleanAwb}) with live tracking link. Customer tracking updated instantly.`
      );
      setEditingOrderId(null);
    } finally {
      setSavingTracking(false);
    }
  };

  const handleSeedCatalog = async () => {
    for (const p of INITIAL_PRODUCTS) {
      await adminSaveProduct(p);
    }
    setNotice(lang === 'hi' ? 'सभी 6 प्रमुख उत्पाद क्लाउड डेटाबेस में सिंक हो गए।' : 'Synced all 6 flagship products to Firestore.');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNameEn.trim() || !newNameHi.trim()) return;
    await adminSaveProduct({
      id: makeSafeId('prod'),
      nameEn: newNameEn.trim(),
      nameHi: newNameHi.trim(),
      category: newCategory,
      price: Number(newPrice) || 499,
      mrp: Math.max(Number(newPrice) || 499, Number(newMrp) || 599),
      weight: newWeight.trim() || '500 g',
      stock: Number(newStock) || 25,
      featured: true,
      active: true,
      descriptionEn: newDescEn.trim() || 'Pure Ayurvedic formulation crafted by AK Ayurveda Churu.',
      descriptionHi: newDescHi.trim() || 'ए के आयुर्वेदा चूरू द्वारा निर्मित शुद्ध आयुर्वेदिक औषधि।',
      imageUrl: '/src/assets/images/product_chyawanprash_jar_1795942026371.jpg',
    });
    setNewNameEn('');
    setNewNameHi('');
    setNewDescEn('');
    setNewDescHi('');
    setNotice(lang === 'hi' ? 'नया उत्पाद सफलतापूर्वक जुड़ गया।' : 'New product saved to store catalog.');
  };

  const handleAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    await sendConsultationChat(user, activeThread, activeThread.topic, replyText.trim(), true);
    setReplyText('');
  };

  const handleRunBackup = async (schedule: 'manual' | 'daily' | 'weekly') => {
    const rec = await adminCreateBackupSnapshot(user.uid, schedule, {
      orderCount: allOrders.length,
      productCount: products.length,
      reviewCount: reviews.length,
    });
    downloadJsonBackup(`ak-ayurveda-full-backup-${rec.id}.json`, {
      meta: rec,
      products,
      orders: allOrders,
      reviews,
      consultations: threads,
    });
    setNotice(
      lang === 'hi'
        ? `डेटा बैकअप (${rec.checksum}) सुरक्षित रूप से सहेजा और डाउनलोड किया गया।`
        : `Backup snapshot ${rec.checksum} saved to Firestore & downloaded.`
    );
  };

  const handleChangeSchedule = (val: 'daily' | 'weekly' | 'manual') => {
    setAutoSchedule(val);
    localStorage.setItem('ak_admin_backup_schedule', val);
    setNotice(lang === 'hi' ? `ऑटो-बैकअप शेड्यूल "${val}" पर सेट किया गया।` : `Auto-backup schedule set to ${val}.`);
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
            {lang === 'hi' ? 'AK Ayurveda चूरू — स्टोर प्रबंधन' : 'AK Ayurveda Churu — Store Management'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-stone-900 dark:text-stone-100">
            {lang === 'hi' ? 'यूजर-फ्रेंडली एडमिन पैनल' : 'Store Admin Panel'}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => handleRunBackup('manual')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{lang === 'hi' ? 'तत्काल बैकअप लें' : 'Run Instant Backup'}</span>
        </button>
      </div>

      {/* Admin Tabs */}
      <div className="flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-stone-900 rounded-lg overflow-x-auto">
        {(
          [
            { id: 'overview', icon: Shield, label: lang === 'hi' ? 'ओवरव्यू' : 'Overview' },
            { id: 'orders', icon: Package, label: `${lang === 'hi' ? 'ऑर्डर्स' : 'Orders'} (${allOrders.length})` },
            { id: 'products', icon: ShoppingBag, label: `${lang === 'hi' ? 'उत्पाद व स्टॉक' : 'Products'} (${products.length})` },
            { id: 'chat', icon: MessageSquare, label: `${lang === 'hi' ? 'वैद्य चैट इनबॉक्स' : 'Consult Inbox'} (${threads.length})` },
            { id: 'backups', icon: Database, label: lang === 'hi' ? 'ऑटो डेटा बैकअप' : 'Auto Backups' },
          ] as const
        ).map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setAdminTab(id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              adminTab === id
                ? 'bg-white dark:bg-[#161C18] text-stone-900 dark:text-stone-100 shadow-sm'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {notice && (
        <p className="text-sm font-medium text-[#1B4332] dark:text-emerald-400">{notice}</p>
      )}

      {/* OVERVIEW */}
      {adminTab === 'overview' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: lang === 'hi' ? 'कुल बिक्री' : 'Gross Revenue', value: `₹${totalRevenue}` },
            { label: lang === 'hi' ? 'कुल ऑर्डर्स' : 'Total Orders', value: String(allOrders.length) },
            { label: lang === 'hi' ? 'ग्राहक रेटिंग' : 'Average Rating', value: `${avgRating} / 5` },
            { label: lang === 'hi' ? 'परामर्श चैट्स' : 'Active Consultations', value: String(threads.length) },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-5"
            >
              <p className="text-xs text-stone-500 dark:text-stone-400">{stat.label}</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* ORDERS */}
      {adminTab === 'orders' && (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400">
              <tr>
                <th className="px-4 py-3 font-medium">{lang === 'hi' ? 'ऑर्डर' : 'Order'}</th>
                <th className="px-4 py-3 font-medium">{lang === 'hi' ? 'ग्राहक' : 'Customer'}</th>
                <th className="px-4 py-3 font-medium">{lang === 'hi' ? 'उत्पाद व राशि' : 'Items & Total'}</th>
                <th className="px-4 py-3 font-medium">{lang === 'hi' ? 'कूरियर व कंसाइनमेंट नंबर' : 'Courier & Consignment'}</th>
                <th className="px-4 py-3 font-medium">{lang === 'hi' ? 'स्टेटस' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {allOrders.map((o) => {
                const isEditing = editingOrderId === o.id;
                const resolvedTrackUrl = sanitizeTrackingUrl(
                  o.courierTrackingUrl ||
                    (o.courierName && o.awbNumber
                      ? buildCourierTrackingUrl(o.courierName, o.awbNumber)
                      : '')
                );
                const previewValidUrl = sanitizeTrackingUrl(trackingUrlInput);

                return (
                  <React.Fragment key={o.id}>
                    <tr className={isEditing ? 'bg-stone-50/80 dark:bg-stone-900/40' : ''}>
                      <td className="px-4 py-3.5 font-mono font-medium text-stone-900 dark:text-stone-100 tabular-nums whitespace-nowrap align-top">
                        <div>{o.orderNumber}</div>
                        <div className="text-[11px] font-sans font-normal text-stone-500 mt-0.5">
                          {formatFirestoreDate(o.createdAt, lang)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-stone-700 dark:text-stone-300 align-top">
                        <div className="font-medium">{o.customerName}</div>
                        <div className="text-stone-500 font-mono">{o.customerPhone}</div>
                        <div className="text-[11px] text-stone-500 max-w-[200px] truncate mt-0.5">
                          {o.shippingAddress}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="text-stone-600 dark:text-stone-400 max-w-[210px] truncate">
                          {o.itemSummary}
                        </div>
                        <div className="font-mono font-semibold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5 whitespace-nowrap">
                          ₹{o.total} ({o.paymentMethod.toUpperCase()})
                        </div>
                        {o.razorpayPaymentId && (
                          <div className="font-mono text-[11px] text-[#1B4332] dark:text-emerald-400 mt-0.5">
                            {o.razorpayPaymentId}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="space-y-1.5">
                          {o.courierName || o.awbNumber ? (
                            <div className="space-y-0.5">
                              <p className="font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                                <Truck className="w-3.5 h-3.5 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                                <span>{o.courierName || '—'}</span>
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[11px] text-stone-600 dark:text-stone-300">
                                  {o.awbNumber || '—'}
                                </span>
                                {resolvedTrackUrl && (
                                  <a
                                    href={resolvedTrackUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B4332] dark:text-emerald-400 hover:underline whitespace-nowrap"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>{lang === 'hi' ? 'ट्रैक लिंक' : 'Track Link'}</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          ) : (
                            <p className="text-stone-400 dark:text-stone-500">
                              {lang === 'hi' ? 'कूरियर अपडेट नहीं' : 'Not assigned yet'}
                            </p>
                          )}

                          <button
                            type="button"
                            onClick={() => openTrackingEditor(o)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              isEditing
                                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                                : 'border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
                            }`}
                          >
                            {isEditing ? (
                              <>
                                <X className="w-3 h-3" />
                                <span>{lang === 'hi' ? 'बंद करें' : 'Close'}</span>
                              </>
                            ) : (
                              <>
                                <Truck className="w-3 h-3" />
                                <span>
                                  {lang === 'hi' ? 'ट्रैकिंग डिटेल डालें' : 'Add / Edit Tracking'}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <select
                          value={o.orderStatus}
                          onChange={(e) => handleStatusChange(o, e.target.value as OrderStatus)}
                          className="rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#111613] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                        >
                          <option value="confirmed">Confirmed</option>
                          <option value="packed">Packed</option>
                          <option value="dispatched">Dispatched</option>
                          <option value="out_for_delivery">Out for Delivery</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>

                    {isEditing && (
                      <tr className="bg-[#FAF9F6] dark:bg-[#111613]">
                        <td colSpan={5} className="px-5 py-5">
                          <form
                            onSubmit={(e) => handleSaveOrderTracking(e, o)}
                            className="space-y-4 max-w-4xl"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200 dark:border-stone-800">
                              <div className="flex items-center gap-2">
                                <Truck className="w-4 h-4 text-[#1B4332] dark:text-emerald-400" />
                                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                                  {lang === 'hi'
                                    ? `कूरियर एवं कंसाइनमेंट ट्रैकिंग सेट करें — ${o.orderNumber}`
                                    : `Courier & Consignment Tracking Details — ${o.orderNumber}`}
                                </h3>
                              </div>
                              <span className="text-[11px] text-stone-500 dark:text-stone-400">
                                {lang === 'hi'
                                  ? 'सेव करते ही कस्टमर के ट्रैकिंग पेज पर लाइव दिखेगा'
                                  : 'Syncs live to customer tracking page on save'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              {/* Courier Partner Select */}
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                  {lang === 'hi' ? 'कूरियर कंपनी चुनें *' : 'Select Courier Partner *'}
                                </label>
                                <select
                                  value={courierPreset}
                                  onChange={(e) => handleCourierPresetChange(e.target.value)}
                                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                                >
                                  {COURIER_PARTNERS.map((partner) => (
                                    <option key={partner.id} value={partner.id}>
                                      {partner.name}
                                    </option>
                                  ))}
                                  <option value="custom">
                                    {lang === 'hi' ? 'अन्य कूरियर (कस्टम नाम लिखें)' : 'Other / Custom Courier'}
                                  </option>
                                </select>
                              </div>

                              {/* Editable Courier Name */}
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                  {lang === 'hi' ? 'कूरियर का नाम (कस्टमर को दिखेगा) *' : 'Courier Name (Shown to Customer) *'}
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={80}
                                  value={courierNameInput}
                                  onChange={(e) => handleCourierNameInputChange(e.target.value)}
                                  placeholder={
                                    lang === 'hi'
                                      ? 'जैसे: DTDC Courier, Delhivery, India Post'
                                      : 'e.g. DTDC Courier, Delhivery, India Post'
                                  }
                                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                                />
                              </div>

                              {/* Consignment / AWB Number */}
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                  {lang === 'hi'
                                    ? 'कंसाइनमेंट / ट्रैकिंग नंबर (AWB) *'
                                    : 'Consignment / AWB Tracking No. *'}
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={40}
                                  value={awbInput}
                                  onChange={(e) => handleAwbInputChange(e.target.value)}
                                  placeholder={
                                    lang === 'hi'
                                      ? 'जैसे: D12345678 या 14829104421'
                                      : 'e.g. D12345678 or 14829104421'
                                  }
                                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3 py-2 text-xs font-mono text-stone-900 dark:text-stone-100"
                                />
                              </div>
                            </div>

                            {/* Auto-generated Tracking Link */}
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                  <Link2 className="w-3.5 h-3.5 text-[#1B4332] dark:text-emerald-400" />
                                  <span>
                                    {lang === 'hi'
                                      ? 'ऑटो-जनरेटेड कूरियर ट्रैकिंग लिंक (ऑटोमेटिक बनता है)'
                                      : 'Auto-Generated Courier Tracking Link'}
                                  </span>
                                </label>
                                <div className="flex items-center gap-3">
                                  {isCustomUrlOverride && (
                                    <button
                                      type="button"
                                      onClick={handleResetAutoUrl}
                                      className="text-[11px] font-medium text-[#1B4332] dark:text-emerald-400 hover:underline cursor-pointer"
                                    >
                                      {lang === 'hi' ? 'ऑटो लिंक रीसेट करें' : 'Reset to Auto Link'}
                                    </button>
                                  )}
                                  {previewValidUrl && (
                                    <a
                                      href={previewValidUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B4332] dark:text-emerald-400 hover:underline"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span>{lang === 'hi' ? 'लिंक खोलकर जाँचें' : 'Test Tracking Link'}</span>
                                    </a>
                                  )}
                                </div>
                              </div>
                              <input
                                type="url"
                                maxLength={300}
                                value={trackingUrlInput}
                                onChange={(e) => {
                                  setTrackingUrlInput(e.target.value);
                                  setIsCustomUrlOverride(true);
                                }}
                                placeholder="https://www.dtdc.in/trace.asp?strCnno=..."
                                className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3 py-2 text-xs font-mono text-stone-800 dark:text-stone-200"
                              />
                              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                                {lang === 'hi'
                                  ? 'कूरियर का नाम और कंसाइनमेंट नंबर लिखते ही सही ट्रैकिंग लिंक अपने-आप जुड़ जाता है। चाहें तो आप इसे बदल भी सकते हैं।'
                                  : 'Tracking link updates automatically as you enter the courier name and consignment number. You can also paste a custom https:// URL.'}
                              </p>
                            </div>

                            {/* Optional Hub, ETA, Note */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                  {lang === 'hi' ? 'वर्तमान हब / लोकेशन' : 'Current Hub / Location'}
                                </label>
                                <input
                                  type="text"
                                  maxLength={120}
                                  value={currentHubInput}
                                  onChange={(e) => setCurrentHubInput(e.target.value)}
                                  placeholder="Churu Dispatch Center, Rajasthan"
                                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                  {lang === 'hi' ? 'अनुमानित डिलीवरी' : 'Estimated Delivery'}
                                </label>
                                <input
                                  type="text"
                                  maxLength={60}
                                  value={estimatedDeliveryInput}
                                  onChange={(e) => setEstimatedDeliveryInput(e.target.value)}
                                  placeholder="2–4 Business Days"
                                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                  {lang === 'hi' ? 'ट्रैकिंग नोट (वैकल्पिक)' : 'Tracking Note (Optional)'}
                                </label>
                                <input
                                  type="text"
                                  maxLength={200}
                                  value={trackingNoteInput}
                                  onChange={(e) => setTrackingNoteInput(e.target.value)}
                                  placeholder={
                                    lang === 'hi'
                                      ? 'जैसे: आज शाम चूरू से डिस्पैच किया गया'
                                      : 'e.g. Dispatched from Churu today'
                                  }
                                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                              {(o.orderStatus === 'confirmed' || o.orderStatus === 'packed') ? (
                                <label className="inline-flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={autoMarkDispatched}
                                    onChange={(e) => setAutoMarkDispatched(e.target.checked)}
                                    className="rounded border-stone-300 text-[#1B4332] focus:ring-[#1B4332]"
                                  />
                                  <span>
                                    {lang === 'hi'
                                      ? 'सेव करने पर ऑर्डर स्टेटस "Dispatched (शिप हो गया)" कर दें'
                                      : 'Automatically mark order as "Dispatched" on save'}
                                  </span>
                                </label>
                              ) : (
                                <span />
                              )}

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingOrderId(null)}
                                  className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                                >
                                  {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                                </button>
                                <button
                                  type="submit"
                                  disabled={savingTracking}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-5 py-2 text-xs font-semibold text-white hover:bg-[#143326] disabled:opacity-50 transition-colors cursor-pointer"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>
                                    {savingTracking
                                      ? lang === 'hi'
                                        ? 'सेव हो रहा है...'
                                        : 'Saving...'
                                      : lang === 'hi'
                                        ? 'कूरियर व ट्रैकिंग सेव करें'
                                        : 'Save Tracking Details'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </form>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {allOrders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                    {lang === 'hi' ? 'अभी कोई ऑर्डर नहीं मिला।' : 'No orders received yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* PRODUCTS */}
      {adminTab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSeedCatalog}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'डिफ़ॉल्ट कैटलॉग क्लाउड पर सिंक करें' : 'Sync Default Catalog to Cloud'}</span>
            </button>
          </div>

          <form
            onSubmit={handleCreateProduct}
            className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-4"
          >
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>{lang === 'hi' ? 'नया आयुर्वेदिक उत्पाद जोड़ें' : 'Add New Ayurvedic Product'}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newNameHi}
                onChange={(e) => setNewNameHi(e.target.value)}
                placeholder="हिंदी नाम (जैसे: स्वर्ण च्यवनप्राश)"
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
              <input
                type="text"
                required
                value={newNameEn}
                onChange={(e) => setNewNameEn(e.target.value)}
                placeholder="English Name (e.g. Swarna Chyawanprash)"
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#111613] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              >
                <option value="chyawanprash">Chyawanprash</option>
                <option value="churna">Churna</option>
                <option value="elixir">Elixir</option>
                <option value="herbs">Herbs</option>
              </select>
              <input
                type="number"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="Price (₹)"
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm font-mono text-stone-900 dark:text-stone-100"
              />
              <input
                type="number"
                required
                value={newMrp}
                onChange={(e) => setNewMrp(e.target.value)}
                placeholder="MRP (₹)"
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm font-mono text-stone-900 dark:text-stone-100"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  placeholder="Weight"
                  className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                />
                <input
                  type="number"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  placeholder="Stock"
                  className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm font-mono text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={newDescHi}
                onChange={(e) => setNewDescHi(e.target.value)}
                placeholder="संक्षिप्त विवरण (हिंदी)"
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
              <input
                type="text"
                value={newDescEn}
                onChange={(e) => setNewDescEn(e.target.value)}
                placeholder="Short Description (English)"
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#1B4332] px-5 py-2 text-xs font-semibold text-white hover:bg-[#143326] cursor-pointer"
            >
              {lang === 'hi' ? 'उत्पाद जोड़ें' : 'Add Product'}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {lang === 'hi' ? p.nameHi : p.nameEn}
                  </p>
                  <p className="text-xs text-stone-500 font-mono tabular-nums mt-0.5">
                    ₹{p.price} (MRP ₹{p.mrp}) · Stock: {p.stock} · {p.weight}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => adminDeleteProduct(p.id)}
                  aria-label="Delete product"
                  className="p-2 text-stone-400 hover:text-red-600 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LIVE CONSULTATION INBOX */}
      {adminTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] divide-y divide-stone-100 dark:divide-stone-800">
            {threads.length === 0 ? (
              <p className="p-6 text-xs text-stone-500">
                {lang === 'hi' ? 'अभी कोई ग्राहक परामर्श संदेश नहीं है।' : 'No customer consultations yet.'}
              </p>
            ) : (
              threads.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveThread(t)}
                  className={`w-full text-left p-4 hover:bg-stone-50 dark:hover:bg-stone-900 transition-colors cursor-pointer ${
                    activeThread?.id === t.id ? 'bg-stone-100 dark:bg-stone-900' : ''
                  }`}
                >
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-stone-900 dark:text-stone-100">{t.userName}</span>
                    <span className="text-stone-500">{t.status}</span>
                  </div>
                  <p className="text-xs text-stone-500 truncate mt-1">{t.lastMessage}</p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-8 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] flex flex-col h-[420px]">
            {activeThread ? (
              <>
                <div className="px-5 py-3.5 border-b border-stone-200 dark:border-stone-800">
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {activeThread.userName} — {activeThread.topic}
                  </p>
                </div>
                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {threadMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.senderRole === 'vaidya' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-md rounded-xl px-4 py-2.5 text-xs ${
                          m.senderRole === 'vaidya'
                            ? 'bg-[#1B4332] text-white'
                            : 'bg-stone-100 dark:bg-stone-900 text-stone-800 dark:text-stone-200'
                        }`}
                      >
                        <p className="opacity-75 mb-1">{m.senderName}</p>
                        <p>{m.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={handleAdminReply}
                  className="p-3 border-t border-stone-200 dark:border-stone-800 flex gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={lang === 'hi' ? 'वैद्य उत्तर लिखें...' : 'Reply as Vaidya Desk...'}
                    className="flex-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'भेजें' : 'Reply'}</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-stone-500">
                {lang === 'hi' ? 'उत्तर देने के लिए बाईं ओर से कोई चैट चुनें।' : 'Select a consultation thread to reply.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* AUTOMATED DATA BACKUP SYSTEM */}
      {adminTab === 'backups' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
                {lang === 'hi' ? 'ऑटोमेटेड क्लाउड डेटा बैकअप सिस्टम' : 'Automated Cloud Backup System'}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                {lang === 'hi'
                  ? 'ऑर्डर्स, उत्पाद और रिव्यू का नियमित चेकसम-सत्यापित बैकअप सहेजें।'
                  : 'Maintain checksum-verified snapshots of orders, catalog inventory, and customer reviews.'}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <select
                value={autoSchedule}
                onChange={(e) => handleChangeSchedule(e.target.value as 'daily' | 'weekly' | 'manual')}
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#111613] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
              >
                <option value="daily">{lang === 'hi' ? 'प्रतिदिन (Daily)' : 'Daily Auto'}</option>
                <option value="weekly">{lang === 'hi' ? 'साप्ताहिक (Weekly)' : 'Weekly Auto'}</option>
                <option value="manual">{lang === 'hi' ? 'मैनुअल (Manual)' : 'Manual Only'}</option>
              </select>
              <button
                type="button"
                onClick={() => handleRunBackup(autoSchedule)}
                className="rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326] cursor-pointer whitespace-nowrap"
              >
                {lang === 'hi' ? 'अभी बैकअप चलाएँ' : 'Run Snapshot Now'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] divide-y divide-stone-100 dark:divide-stone-800">
            {backups.length === 0 ? (
              <p className="p-6 text-xs text-stone-500">
                {lang === 'hi' ? 'अभी कोई बैकअप स्नैपशॉट नहीं बनाया गया है।' : 'No backup snapshots archived yet.'}
              </p>
            ) : (
              backups.map((b) => (
                <div key={b.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                      {b.checksum}
                    </p>
                    <p className="text-stone-500 mt-0.5">
                      {b.scope} · {b.orderCount} orders · {b.productCount} products · {b.reviewCount} reviews
                    </p>
                  </div>
                  <span className="text-stone-500">
                    {b.schedule.toUpperCase()} · {formatFirestoreDate(b.createdAt, lang)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
};
