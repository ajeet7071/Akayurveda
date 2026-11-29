import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Globe,
  Heart,
  Menu,
  MessageCircle,
  Moon,
  ShoppingBag,
  Sun,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { BRAND_INFO, INITIAL_PRODUCTS, SEED_REVIEWS } from './data/catalogData';
import { UI_TEXT } from './data/i18n';
import type {
  CartItem,
  Language,
  LegalPageView,
  LoyaltyCoupon,
  OrderRecord,
  PageView,
  Product,
  ProductCategory,
  ReviewRecord,
  UserActivity,
  UserProfile,
} from './types';
import {
  ensureUserProfile,
  loadOfflineCache,
  resolveOrderItemsForReorder,
  saveOfflineCache,
  updateUserProfileFields,
} from './services/storeService';
import { ImageWithFallback } from './components/ImageWithFallback';
import { ShareButton } from './components/ShareButton';
import { OfflineIndicator, PWAInstallButton } from './components/PWAComponents';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { HerbsSection } from './components/HerbsSection';
import { BlogSection } from './components/BlogSection';
import { ConsultChatSection } from './components/ConsultChatSection';
import { ReviewsSection } from './components/ReviewsSection';
import { HelpSection } from './components/HelpSection';
import { AccountDashboard } from './components/AccountDashboard';
import { AdminPanel } from './components/AdminPanel';
import { LEGAL_PAGE_META, LegalPagesSection } from './components/LegalPagesSection';
import { OrderTrackingPage } from './components/OrderTrackingPage';

const LEGAL_VIEWS: LegalPageView[] = [
  'terms',
  'privacy',
  'refund',
  'shipping',
  'contact',
  'about',
];

function isLegalPage(v: PageView): v is LegalPageView {
  return (LEGAL_VIEWS as string[]).includes(v);
}

function getPathForView(view: PageView, trackingOrderId?: string): string {
  switch (view) {
    case 'terms':
      return '/terms-and-conditions';
    case 'privacy':
      return '/privacy-policy';
    case 'refund':
      return '/cancellation-and-refund-policy';
    case 'shipping':
      return '/shipping-and-delivery-policy';
    case 'contact':
      return '/contact-us';
    case 'about':
      return '/about-us';
    case 'track':
      return trackingOrderId
        ? `/track-order/${encodeURIComponent(trackingOrderId)}`
        : '/track-order';
    default:
      return '/';
  }
}

function parseLocationRoute(): { view: PageView; trackingOrderId: string } {
  if (typeof window === 'undefined') return { view: 'home', trackingOrderId: '' };
  const combined = `${window.location.pathname}${window.location.hash}`;
  const trackMatch = combined.match(/\/track-order\/([a-zA-Z0-9_\-]+)/i);
  if (trackMatch) {
    return { view: 'track', trackingOrderId: decodeURIComponent(trackMatch[1]) };
  }
  const raw = combined.toLowerCase();
  if (raw.includes('track-order')) return { view: 'track', trackingOrderId: '' };
  if (raw.includes('terms')) return { view: 'terms', trackingOrderId: '' };
  if (raw.includes('privacy')) return { view: 'privacy', trackingOrderId: '' };
  if (raw.includes('refund') || raw.includes('cancel')) return { view: 'refund', trackingOrderId: '' };
  if (raw.includes('shipping') || raw.includes('delivery')) return { view: 'shipping', trackingOrderId: '' };
  if (raw.includes('contact')) return { view: 'contact', trackingOrderId: '' };
  if (raw.includes('about')) return { view: 'about', trackingOrderId: '' };
  return { view: 'home', trackingOrderId: '' };
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('ak_lang');
    return saved === 'en' ? 'en' : 'hi';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('ak_theme') === 'dark';
  });

  const initialRoute = useMemo(() => parseLocationRoute(), []);
  const [view, setView] = useState<PageView>(initialRoute.view);
  const [trackingOrderId, setTrackingOrderId] = useState<string>(initialRoute.trackingOrderId);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth & User State
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Storefront Data (Firestore + Offline Cache)
  const [products, setProducts] = useState<Product[]>(() =>
    loadOfflineCache<Product[]>('products', INITIAL_PRODUCTS)
  );
  const [reviews, setReviews] = useState<ReviewRecord[]>(() =>
    loadOfflineCache<ReviewRecord[]>('reviews', SEED_REVIEWS)
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    loadOfflineCache<OrderRecord[]>('orders', [])
  );
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [coupons, setCoupons] = useState<LoyaltyCoupon[]>([]);

  // Cart & Interactive Modals
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadOfflineCache<CartItem[]>('cart', [])
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [heroPackId, setHeroPackId] = useState<string>('ak-royal-chyawanprash-1kg');
  const [toast, setToast] = useState<string>('');

  const t = UI_TEXT[lang];

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('ak_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('ak_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('ak_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    saveOfflineCache('cart', cart);
  }, [cart]);

  // Toast helper
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setIsAdmin(false);
        setOrders([]);
        setActivities([]);
        setCoupons([]);
        return;
      }

      try {
        const prof = await ensureUserProfile(nextUser);
        setProfile(prof);
      } catch {
        // Handled by ErrorBoundary / logged
      }

      // Check bootstrapped admin or /admins/{uid}
      const isBootstrap =
        nextUser.emailVerified && nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL;
      if (isBootstrap) {
        setIsAdmin(true);
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
          setIsAdmin(adminSnap.exists());
        } catch {
          setIsAdmin(false);
        }
      }
    });
    return () => unsub();
  }, []);

  // Public Firestore listeners: Products & Reviews
  useEffect(() => {
    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        if (snap.empty) {
          setProducts(INITIAL_PRODUCTS);
          return;
        }
        const live = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
          .filter((p) => p.active);
        const merged = live.length > 0 ? live : INITIAL_PRODUCTS;
        setProducts(merged);
        saveOfflineCache('products', merged);
      },
      (err) => {
        console.warn('Products listener fallback to cached catalog:', err);
      }
    );

    const unsubReviews = onSnapshot(
      query(collection(db, 'reviews'), orderBy('createdAt', 'desc')),
      (snap) => {
        const live = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ReviewRecord, 'id'>),
        }));
        const combined = [...live, ...SEED_REVIEWS];
        setReviews(combined);
        saveOfflineCache('reviews', combined);
      },
      (err) => {
        console.warn('Reviews listener fallback to cached reviews:', err);
      }
    );

    return () => {
      unsubProducts();
      unsubReviews();
    };
  }, []);

  // Private Firestore listeners when authenticated
  useEffect(() => {
    if (!user) return;

    const unsubProfile = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile({
            ...data,
            wishlist: Array.isArray(data.wishlist) ? data.wishlist : [],
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`)
    );

    const unsubOrders = onSnapshot(
      query(
        collection(db, 'orders'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderRecord, 'id'>),
        }));
        setOrders(list);
        saveOfflineCache('orders', list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubActivities = onSnapshot(
      query(
        collection(db, 'activities'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => {
        setActivities(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<UserActivity, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'activities')
    );

    const unsubCoupons = onSnapshot(
      query(collection(db, 'coupons'), where('userId', '==', user.uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<LoyaltyCoupon, 'id'>),
          }))
          .sort((a, b) => {
            const ta =
              a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt
                ? (a.createdAt as { toMillis: () => number }).toMillis()
                : 0;
            const tb =
              b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt
                ? (b.createdAt as { toMillis: () => number }).toMillis()
                : 0;
            return tb - ta;
          });
        setCoupons(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'coupons')
    );

    return () => {
      unsubProfile();
      unsubOrders();
      unsubActivities();
      unsubCoupons();
    };
  }, [user]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast(lang === 'hi' ? 'AK Ayurveda में आपका स्वागत है!' : 'Welcome to AK Ayurveda!');
    } catch (err) {
      console.error('Sign in cancelled or failed:', err);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setView('home');
    showToast(lang === 'hi' ? 'आप सुरक्षित रूप से साइन आउट हो गए।' : 'Signed out safely.');
  };

  const handleAddToCart = (product: Product, openDrawer = false) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    if (openDrawer) {
      setCartOpen(true);
    } else {
      showToast(
        lang === 'hi'
          ? `${product.nameHi} बैग में जोड़ा गया`
          : `${product.nameEn} added to bag`
      );
    }
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleBuyAgainOrder = (order: OrderRecord) => {
    const { items, unavailableCount } = resolveOrderItemsForReorder(
      order,
      products,
      INITIAL_PRODUCTS
    );

    if (items.length === 0) {
      showToast(
        lang === 'hi'
          ? 'इस ऑर्डर के उत्पाद अभी स्टॉक में उपलब्ध नहीं हैं।'
          : 'Items from this order are currently unavailable.'
      );
      return { addedItems: 0, totalUnits: 0, unavailableCount };
    }

    setCart((prev) => {
      const next = [...prev];
      for (const { product, quantity } of items) {
        const idx = next.findIndex((c) => c.product.id === product.id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], product, quantity: next[idx].quantity + quantity };
        } else {
          next.push({ product, quantity });
        }
      }
      return next;
    });

    const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);
    setCartOpen(true);
    showToast(
      unavailableCount > 0
        ? lang === 'hi'
          ? `${order.orderNumber} के ${totalUnits} उपलब्ध आइटम बैग में जोड़े गए (${unavailableCount} अनुपलब्ध)।`
          : `Added ${totalUnits} available item${totalUnits > 1 ? 's' : ''} from ${order.orderNumber} to bag (${unavailableCount} unavailable).`
        : lang === 'hi'
          ? `${order.orderNumber} के सभी ${totalUnits} आइटम बैग में जोड़े गए!`
          : `Added all ${totalUnits} item${totalUnits > 1 ? 's' : ''} from ${order.orderNumber} to your bag!`
    );

    return { addedItems: items.length, totalUnits, unavailableCount };
  };

  const handleToggleHerbBookmark = async (herbId: string) => {
    if (!user || !profile) {
      await handleSignIn();
      return;
    }
    const exists = profile.bookmarkedHerbs.includes(herbId);
    const next = exists
      ? profile.bookmarkedHerbs.filter((id) => id !== herbId)
      : [...profile.bookmarkedHerbs, herbId];
    await updateUserProfileFields(user.uid, { bookmarkedHerbs: next });
  };

  const handleToggleWishlist = async (product: Product) => {
    let activeUser = user;
    let currentWishlist = profile?.wishlist || [];

    if (!activeUser) {
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        activeUser = cred.user;
        const loadedProfile = await ensureUserProfile(activeUser);
        currentWishlist = loadedProfile.wishlist || [];
      } catch (err) {
        console.error('Sign in cancelled or failed:', err);
        return;
      }
    }

    const exists = currentWishlist.includes(product.id);
    const nextWishlist = exists
      ? currentWishlist.filter((id) => id !== product.id)
      : [product.id, ...currentWishlist];

    // Optimistic UI update while Firestore persists
    setProfile((prev) => (prev ? { ...prev, wishlist: nextWishlist } : prev));
    await updateUserProfileFields(activeUser.uid, { wishlist: nextWishlist });

    const label = lang === 'hi' ? product.nameHi : product.nameEn;
    showToast(
      exists
        ? lang === 'hi'
          ? `${label} विशलिस्ट से हटाया गया`
          : `Removed ${label} from Wishlist`
        : lang === 'hi'
          ? `${label} आपकी विशलिस्ट में सहेजा गया`
          : `Saved ${label} to your Wishlist`
    );
  };

  useEffect(() => {
    const onPopState = () => {
      const next = parseLocationRoute();
      setView(next.view);
      setTrackingOrderId(next.trackingOrderId);
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  useEffect(() => {
    if (isLegalPage(view)) {
      document.title = `${LEGAL_PAGE_META[view].titleEn} — AK Ayurveda, Churu`;
    } else if (view === 'track') {
      document.title = trackingOrderId
        ? `Track Order ${trackingOrderId} — AK Ayurveda, Churu`
        : 'Track Order — AK Ayurveda, Churu';
    } else {
      document.title = 'AK Ayurveda, Churu — 52-Herb AK Ayurveda Chyawanprash & Herbs';
    }
  }, [view, trackingOrderId]);

  const navigate = (nextView: PageView, nextOrderId?: string) => {
    const resolvedOrderId = nextView === 'track' ? (nextOrderId ?? trackingOrderId) : '';
    setView(nextView);
    if (nextView === 'track') {
      setTrackingOrderId(resolvedOrderId);
    }
    setMobileMenuOpen(false);
    try {
      const targetPath = getPathForView(nextView, resolvedOrderId);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: nextView, orderId: resolvedOrderId }, '', targetPath);
      }
    } catch {
      // Ignore history API restrictions inside sandboxed frames
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openOrderTracking = (orderId: string) => {
    navigate('track', orderId);
  };

  const heroChyawanprashPacks = useMemo(() => {
    const chy = products.filter((p) => p.category === 'chyawanprash');
    return chy.length > 0 ? chy : INITIAL_PRODUCTS.slice(0, 3);
  }, [products]);

  const activeHeroPack =
    heroChyawanprashPacks.find((p) => p.id === heroPackId) || heroChyawanprashPacks[0];

  const filteredProducts = useMemo(() => {
    if (categoryFilter === 'all') return products;
    return products.filter((p) => p.category === categoryFilter);
  }, [products, categoryFilter]);

  const bagCount = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#0E1210] text-stone-900 dark:text-stone-100 transition-colors">
      {/* Slim Non-Sticky Announcement & Utility Bar (≤ 36px) */}
      <div className="bg-[#1B4332] text-emerald-50 text-xs">
        <div className="max-w-6xl mx-auto px-6 py-2 flex items-center justify-between gap-4">
          <p className="truncate font-medium">{t.announcement}</p>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'hi' ? 'en' : 'hi'))}
              className="inline-flex items-center gap-1 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle language"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'English' : 'हिन्दी'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="inline-flex items-center gap-1 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{darkMode ? t.lightMode : t.darkMode}</span>
            </button>
            <span className="hidden md:inline-flex">
              <PWAInstallButton lang={lang} variant="compact" />
            </span>
          </div>
        </div>
      </div>

      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 dark:bg-[#0E1210]/95 backdrop-blur-md border-b border-stone-200 dark:border-stone-800">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src={BRAND_INFO.logoUrl}
              alt="AK Ayurveda"
              className="w-9 h-9 rounded-full object-cover border border-stone-200 dark:border-stone-700"
            />
            <span className="font-display text-lg font-bold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0">
              AK Ayurveda
            </span>
          </button>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600 dark:text-stone-300"
          >
            {(
              [
                { id: 'home', label: t.navShop },
                { id: 'herbs', label: t.navHerbs },
                { id: 'blog', label: t.navBlog },
                { id: 'consult', label: t.navConsult },
                { id: 'account', label: user ? t.navAccount : t.navHelp },
              ] as const
            ).map((item) => {
              const targetView = item.id === 'account' && !user ? 'help' : item.id;
              const active = view === targetView;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(targetView)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#1B4332] dark:border-emerald-400 text-stone-900 dark:text-white'
                      : 'border-transparent hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {!user && (
              <button
                type="button"
                onClick={() => navigate('account')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'account'
                    ? 'border-[#1B4332] dark:border-emerald-400 text-stone-900 dark:text-white'
                    : 'border-transparent hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {t.navAccount}
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'admin'
                    ? 'border-[#1B4332] dark:border-emerald-400 text-stone-900 dark:text-white'
                    : 'border-transparent hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {t.navAdmin}
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action (Order Bag CTA + mobile menu toggle on small screens) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t.bag}</span>
              <span className="font-mono tabular-nums">({bagCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="md:hidden p-2 rounded-lg text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] px-6 py-4 space-y-2">
            {(
              [
                { id: 'home', label: t.navShop },
                { id: 'herbs', label: t.navHerbs },
                { id: 'blog', label: t.navBlog },
                { id: 'consult', label: t.navConsult },
                { id: 'help', label: t.navHelp },
                { id: 'account', label: t.navAccount },
                ...(isAdmin ? [{ id: 'admin' as const, label: t.navAdmin }] : []),
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  view === item.id
                    ? 'bg-[#1B4332] text-white'
                    : 'text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'home' && (
          <>
            {/* SECTION 1: FLAGSHIP CHYAWANPRASH HERO */}
            <section className="max-w-6xl mx-auto px-6 pt-10 pb-14 space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                  <p className="text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
                    {t.heroKicker}
                  </p>

                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] leading-[1.15] font-semibold text-stone-900 dark:text-stone-100">
                    {t.heroTitle}
                  </h1>

                  <p className="text-base leading-relaxed text-stone-600 dark:text-stone-300 max-w-xl">
                    {t.heroSubtitle}
                  </p>

                  {/* Interactive Chyawanprash Pack Selector */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                      {lang === 'hi' ? 'अपना च्यवनप्राश पैक चुनें:' : 'Select Chyawanprash Pack:'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {heroChyawanprashPacks.map((pack) => {
                        const selected = activeHeroPack?.id === pack.id;
                        return (
                          <button
                            key={pack.id}
                            type="button"
                            onClick={() => setHeroPackId(pack.id)}
                            className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              selected
                                ? 'border-[#1B4332] bg-[#1B4332]/10 dark:bg-emerald-950/60 text-[#1B4332] dark:text-emerald-300'
                                : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] text-stone-700 dark:text-stone-300 hover:border-stone-400'
                            }`}
                          >
                            <span>{pack.weight}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono font-semibold tabular-nums">₹{pack.price}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {lang === 'hi'
                        ? 'सभी कर एवं पैन-इंडिया मुफ्त डिलीवरी सहित'
                        : 'Inclusive of all taxes & free Pan-India delivery'}
                    </p>
                  </div>

                  {/* Single Dominant Primary CTA + Quiet Secondary */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => activeHeroPack && handleAddToCart(activeHeroPack, true)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>
                        {lang === 'hi'
                          ? `अभी ऑर्डर करें — ₹${activeHeroPack?.price || 950}`
                          : `Order Now — ₹${activeHeroPack?.price || 950}`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate('herbs')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-5 py-3.5 text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{t.exploreHerbsCta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <ShareButton
                      title={lang === 'hi' ? '52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश — चूरू' : '52-Herb AK Ayurveda Chyawanprash — Churu'}
                      text={t.heroSubtitle}
                      lang={lang}
                      compact
                    />
                  </div>
                </div>

                {/* Right Column: Hero Showcase Photograph */}
                <div className="lg:col-span-6">
                  <div className="h-72 sm:h-96 lg:h-full rounded-2xl overflow-hidden bg-stone-200 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                    <ImageWithFallback
                      src={BRAND_INFO.heroImageUrl}
                      alt="52-Herb AK Ayurveda Chyawanprash glass jar with fresh green Amla and saffron"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Full-Width 4-Column Trust & Proof Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t border-stone-200 dark:border-stone-800">
                {[
                  { metric: '52+', label: t.trustPure },
                  { metric: '100%', label: t.trustGlass },
                  { metric: 'Churu', label: t.trustChuru },
                  { metric: 'COD / UPI', label: t.trustCod },
                ].map((item) => (
                  <div key={item.metric} className="space-y-1">
                    <p className="font-mono text-lg font-semibold text-[#1B4332] dark:text-emerald-400 tabular-nums">
                      {item.metric}
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-snug">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 2: FEATURED STOREFRONT COLLECTION */}
            <section className="max-w-6xl mx-auto px-6 py-14 border-t border-stone-200 dark:border-stone-800 space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100">
                    {t.featuredTitle}
                  </h2>
                  <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 max-w-xl">
                    {t.featuredSubtitle}
                  </p>
                </div>

                {/* Segmented Category Filter */}
                <div className="flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-stone-900 rounded-lg overflow-x-auto">
                  {(
                    [
                      { id: 'all', label: t.allCategories },
                      { id: 'chyawanprash', label: t.catChyawanprash },
                      { id: 'churna', label: t.catChurna },
                      { id: 'elixir', label: t.catElixir },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        categoryFilter === cat.id
                          ? 'bg-white dark:bg-[#161C18] text-stone-900 dark:text-stone-100 shadow-sm'
                          : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {filteredProducts.map((product) => {
                  const name = lang === 'hi' ? product.nameHi : product.nameEn;
                  const desc = lang === 'hi' ? product.descriptionHi : product.descriptionEn;
                  const saveAmt = Math.max(0, product.mrp - product.price);
                  const isWishlisted = Boolean(profile?.wishlist?.includes(product.id));

                  return (
                    <article
                      key={product.id}
                      className="group rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="relative aspect-[4/3] w-full bg-stone-100 dark:bg-stone-900 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="w-full h-full text-left cursor-pointer block"
                        >
                          <ImageWithFallback
                            src={product.imageUrl}
                            alt={name}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleToggleWishlist(product);
                          }}
                          aria-pressed={isWishlisted}
                          aria-label={
                            isWishlisted
                              ? lang === 'hi'
                                ? `${name} विशलिस्ट से हटाएँ`
                                : `Remove ${name} from Wishlist`
                              : lang === 'hi'
                                ? `${name} विशलिस्ट में सहेजें`
                                : `Save ${name} to Wishlist`
                          }
                          title={
                            isWishlisted
                              ? lang === 'hi'
                                ? 'विशलिस्ट में सहेजा गया'
                                : 'Saved in Wishlist'
                              : lang === 'hi'
                                ? 'विशलिस्ट में सहेजें'
                                : 'Save to Wishlist'
                          }
                          className={`absolute top-3 right-3 z-10 w-9 h-9 rounded-full backdrop-blur-sm border flex items-center justify-center shadow-sm transition-all duration-150 hover:scale-105 cursor-pointer ${
                            isWishlisted
                              ? 'bg-white/95 dark:bg-[#161C18]/95 border-rose-200 dark:border-rose-900/70 text-rose-600 dark:text-rose-400'
                              : 'bg-white/90 dark:bg-[#161C18]/85 border-stone-200/80 dark:border-stone-700/80 text-stone-600 dark:text-stone-300 hover:text-rose-600 dark:hover:text-rose-400'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="text-xs text-stone-500 dark:text-stone-400">
                            <span>{product.weight}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{product.stock > 0 ? t.inStock : t.outOfStock}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className="mt-1.5 text-left font-display text-lg font-semibold text-stone-900 dark:text-stone-100 hover:text-[#1B4332] dark:hover:text-emerald-400 transition-colors cursor-pointer"
                          >
                            {name}
                          </button>
                          <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-400 line-clamp-2">
                            {desc}
                          </p>
                        </div>

                        <div className="space-y-3 pt-3 border-t border-stone-100 dark:border-stone-800">
                          <div className="flex items-baseline justify-between">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono text-lg font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                                ₹{product.price}
                              </span>
                              {saveAmt > 0 && (
                                <span className="font-mono text-xs line-through text-stone-400 tabular-nums">
                                  ₹{product.mrp}
                                </span>
                              )}
                            </div>
                            {saveAmt > 0 && (
                              <span className="text-xs font-medium text-[#1B4332] dark:text-emerald-400">
                                {t.saveLabel} ₹{saveAmt}
                              </span>
                            )}
                          </div>
                          {product.price >= BRAND_INFO.freeShippingThreshold && (
                            <p className="text-[11px] text-stone-500 dark:text-stone-400">
                              {lang === 'hi'
                                ? 'कर एवं मुफ्त डिलीवरी सहित'
                                : 'Incl. of all taxes & free delivery'}
                            </p>
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={product.stock <= 0}
                              onClick={() => handleAddToCart(product, true)}
                              className="flex-1 rounded-lg bg-[#1B4332] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {t.buyNow}
                            </button>
                            <button
                              type="button"
                              disabled={product.stock <= 0}
                              onClick={() => handleAddToCart(product, false)}
                              className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {t.addToBag}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* SECTION 3: CHURU CRAFTSMANSHIP & APOTHECARY STORY */}
            <section className="max-w-6xl mx-auto px-6 py-16 border-t border-stone-200 dark:border-stone-800">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6">
                  <ImageWithFallback
                    src={BRAND_INFO.herbsEditorialUrl}
                    alt="Brass mortar and pestle with fresh Ayurvedic herbs at AK Ayurveda Churu"
                    className="w-full h-72 lg:h-full rounded-2xl object-cover"
                  />
                </div>
                <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                  <p className="text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
                    {t.craftsmanshipKicker}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100">
                    {t.craftsmanshipTitle}
                  </h2>
                  <p className="text-sm sm:text-base leading-relaxed text-stone-600 dark:text-stone-300">
                    {t.craftsmanshipBody}
                  </p>
                  <div className="grid grid-cols-3 gap-4 pt-3 border-t border-stone-200 dark:border-stone-800">
                    <div>
                      <p className="font-mono text-xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                        18 hrs
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {lang === 'hi' ? 'धीमी क्वाथ विधि' : 'Slow Kwath Simmer'}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                        60%+
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {lang === 'hi' ? 'ताजा हरा आँवला' : 'Fresh Green Amla'}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                        5%
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {lang === 'hi' ? 'रिवॉर्ड कैशबैक' : 'AyurPoints Back'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => navigate('consult')}
                      className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#143326] transition-colors cursor-pointer"
                    >
                      {lang === 'hi' ? 'वैद्य से निःशुल्क परामर्श लें' : 'Consult Our Vaidya'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('blog')}
                      className="rounded-lg border border-stone-300 dark:border-stone-700 px-5 py-2.5 text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                    >
                      {lang === 'hi' ? 'स्वास्थ्य ब्लॉग पढ़ें' : 'Read Wellness Journal'}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 4: CUSTOMER RATINGS & FEEDBACK */}
            <ReviewsSection
              lang={lang}
              reviews={reviews}
              products={products}
              user={user}
              currentPoints={profile?.rewardPoints || 0}
              onSignIn={handleSignIn}
            />
          </>
        )}

        {view === 'herbs' && (
          <HerbsSection
            lang={lang}
            bookmarkedHerbs={profile?.bookmarkedHerbs || []}
            onToggleBookmark={handleToggleHerbBookmark}
            onOrderChyawanprash={() => {
              if (activeHeroPack) handleAddToCart(activeHeroPack, true);
            }}
          />
        )}

        {view === 'blog' && (
          <BlogSection
            lang={lang}
            onOrderChyawanprash={() => {
              if (activeHeroPack) handleAddToCart(activeHeroPack, true);
            }}
          />
        )}

        {view === 'consult' && (
          <ConsultChatSection lang={lang} user={user} onSignIn={handleSignIn} />
        )}

        {view === 'help' && (
          <HelpSection lang={lang} onOpenConsult={() => navigate('consult')} />
        )}

        {view === 'account' && (
          <AccountDashboard
            lang={lang}
            user={user}
            profile={profile}
            products={products}
            orders={orders}
            activities={activities}
            coupons={coupons}
            isAdmin={isAdmin}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onOpenAdmin={() => navigate('admin')}
            onOpenShop={() => navigate('home')}
            onTrackOrder={openOrderTracking}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            onSelectProduct={setSelectedProduct}
            onBuyAgain={handleBuyAgainOrder}
          />
        )}

        {view === 'track' && (
          <OrderTrackingPage
            lang={lang}
            user={user}
            orderId={trackingOrderId || orders[0]?.id || ''}
            userOrders={orders}
            onSelectOrderId={openOrderTracking}
            onBackToDashboard={() => navigate('account')}
            onSignIn={handleSignIn}
            onOpenConsult={() => navigate('consult')}
          />
        )}

        {view === 'admin' && (
          <AdminPanel
            lang={lang}
            user={user}
            isAdmin={isAdmin}
            products={products}
            reviews={reviews}
            onSignIn={handleSignIn}
          />
        )}

        {isLegalPage(view) && (
          <LegalPagesSection
            page={view}
            lang={lang}
            onNavigate={(legalPage) => navigate(legalPage)}
            onBackToShop={() => navigate('home')}
            onOpenConsult={() => navigate('consult')}
          />
        )}
      </main>

      {/* Clean Quiet Footer with Verified Churu Store Info & Razorpay Required Policy Links */}
      <footer className="border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#111613] mt-12">
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_INFO.logoUrl}
                alt="AK Ayurveda Churu"
                className="w-10 h-10 rounded-full object-cover border border-stone-200 dark:border-stone-700"
              />
              <span className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">
                {lang === 'hi' ? 'ए के आयुर्वेदा (AK Ayurveda)' : 'AK Ayurveda, Churu'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              {lang === 'hi' ? BRAND_INFO.addressHi : BRAND_INFO.addressEn}
            </p>
            <p className="text-xs font-mono text-stone-700 dark:text-stone-300 tabular-nums">
              {BRAND_INFO.phone} · {BRAND_INFO.email}
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {lang === 'hi' ? BRAND_INFO.hoursHi : BRAND_INFO.hoursEn}
            </p>
          </div>

          <div className="lg:col-span-2 space-y-2.5 text-xs text-stone-600 dark:text-stone-400">
            <p className="font-semibold text-stone-900 dark:text-stone-100">
              {lang === 'hi' ? 'नेविगेशन' : 'Explore'}
            </p>
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => navigate('home')} className="text-left hover:text-stone-900 dark:hover:text-white cursor-pointer">
                {t.navShop}
              </button>
              <button type="button" onClick={() => navigate('herbs')} className="text-left hover:text-stone-900 dark:hover:text-white cursor-pointer">
                {t.navHerbs}
              </button>
              <button type="button" onClick={() => navigate('blog')} className="text-left hover:text-stone-900 dark:hover:text-white cursor-pointer">
                {t.navBlog}
              </button>
              <button type="button" onClick={() => navigate('consult')} className="text-left hover:text-stone-900 dark:hover:text-white cursor-pointer">
                {t.navConsult}
              </button>
              <button type="button" onClick={() => navigate('help')} className="text-left hover:text-stone-900 dark:hover:text-white cursor-pointer">
                {t.navHelp}
              </button>
              <button type="button" onClick={() => navigate('account')} className="text-left hover:text-stone-900 dark:hover:text-white cursor-pointer">
                {t.navAccount}
              </button>
              {isAdmin && (
                <button type="button" onClick={() => navigate('admin')} className="text-left hover:text-stone-900 dark:hover:text-white cursor-pointer">
                  {t.navAdmin}
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-3 space-y-2.5 text-xs text-stone-600 dark:text-stone-400">
            <p className="font-semibold text-stone-900 dark:text-stone-100">
              {lang === 'hi' ? 'नीतियाँ एवं कानूनी जानकारी' : 'Policies & Legal'}
            </p>
            <div className="flex flex-col gap-2">
              {LEGAL_VIEWS.map((legalKey) => {
                const item = LEGAL_PAGE_META[legalKey];
                return (
                  <a
                    key={legalKey}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(legalKey);
                    }}
                    className="text-left hover:text-stone-900 dark:hover:text-white transition-colors"
                  >
                    {lang === 'hi' ? item.titleHi : item.titleEn}
                  </a>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col items-start lg:items-end justify-between gap-4">
            <PWAInstallButton lang={lang} variant="button" />
            <div className="space-y-1 lg:text-right">
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {lang === 'hi'
                  ? 'Razorpay सुरक्षित भुगतान (UPI, कार्ड, नेट बैंकिंग)'
                  : 'Payments secured by Razorpay (UPI, Cards, Net Banking)'}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-500">{t.footerRights}</p>
            </div>
          </div>
        </div>
      </footer>

      {/* Compact Floating Live Vaidya Chat Button */}
      {view !== 'consult' && (
        <button
          type="button"
          onClick={() => navigate('consult')}
          aria-label={t.navConsult}
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-[#1B4332] px-4 py-3 text-xs font-semibold text-white shadow-lg hover:bg-[#143326] transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="hidden sm:inline">{lang === 'hi' ? 'वैद्य चैट' : 'Vaidya Chat'}</span>
        </button>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-4 py-2.5 text-xs font-medium shadow-xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator lang={lang} />

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        lang={lang}
        isWishlisted={Boolean(selectedProduct && profile?.wishlist?.includes(selectedProduct.id))}
        onToggleWishlist={handleToggleWishlist}
      />

      {/* Slide-Over Shopping Bag & Secure Checkout */}
      <CartCheckoutDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveFromCart}
        onClearCart={() => setCart([])}
        lang={lang}
        user={user}
        profile={profile}
        coupons={coupons}
        onSignIn={handleSignIn}
        onOpenPolicy={(legalPage) => navigate(legalPage)}
        onOrderSuccess={(orderNumber) => {
          showToast(
            lang === 'hi'
              ? `ऑर्डर ${orderNumber} कन्फर्म हो गया!`
              : `Order ${orderNumber} confirmed!`
          );
        }}
      />
    </div>
  );
}
