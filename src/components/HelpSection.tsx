import React, { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  Leaf,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Truck,
  Utensils,
} from 'lucide-react';
import { BRAND_INFO, FAQ_ITEMS, type FaqCategory } from '../data/catalogData';
import type { Language } from '../types';
import { PWAInstallButton } from './PWAComponents';

interface Props {
  lang: Language;
  onOpenConsult: () => void;
}

const FAQ_CATEGORIES: {
  id: 'all' | FaqCategory;
  labelEn: string;
  labelHi: string;
}[] = [
  { id: 'all', labelEn: 'All Topics', labelHi: 'सभी विषय' },
  { id: 'consumption', labelEn: 'How to Consume', labelHi: 'सेवन विधि' },
  { id: 'storage', labelEn: 'Storage', labelHi: 'स्टोरेज व देखभाल' },
  { id: 'shipping', labelEn: 'Shipping Times', labelHi: 'डिलीवरी समय' },
  { id: 'product', labelEn: 'Ingredients', labelHi: 'शुद्धता व सामग्री' },
  { id: 'orders', labelEn: 'Orders & Rewards', labelHi: 'ऑर्डर व रिवॉर्ड्स' },
];

const CATEGORY_META: Record<
  FaqCategory,
  { icon: React.ComponentType<{ className?: string }>; labelEn: string; labelHi: string }
> = {
  consumption: { icon: Utensils, labelEn: 'How to Consume', labelHi: 'सेवन विधि' },
  storage: { icon: Archive, labelEn: 'Storage Instructions', labelHi: 'स्टोरेज निर्देश' },
  shipping: { icon: Truck, labelEn: 'Shipping Times', labelHi: 'शिपिंग व डिलीवरी' },
  product: { icon: Leaf, labelEn: 'Formulation', labelHi: 'आयुर्वेदिक निर्माण' },
  orders: { icon: CreditCard, labelEn: 'Orders & Rewards', labelHi: 'ऑर्डर व रिवॉर्ड्स' },
};

export const HelpSection: React.FC<Props> = ({ lang, onOpenConsult }) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | FaqCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState<string[]>([FAQ_ITEMS[0].id]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.qEn,
        item.qHi,
        item.aEn,
        item.aHi,
        ...(item.tipsEn || []),
        ...(item.tipsHi || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [selectedCategory, searchQuery]);

  const allExpanded =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => openIds.includes(item.id));

  const toggleItem = (id: string) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleToggleAll = () => {
    if (allExpanded) {
      setOpenIds([]);
    } else {
      setOpenIds(filteredFaqs.map((item) => item.id));
    }
  };

  const handleSelectCategory = (cat: 'all' | FaqCategory) => {
    setSelectedCategory(cat);
    const firstMatch =
      cat === 'all' ? FAQ_ITEMS[0] : FAQ_ITEMS.find((item) => item.category === cat);
    if (firstMatch) {
      setOpenIds([firstMatch.id]);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-12 space-y-10">
      {/* Header */}
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
          {lang === 'hi' ? 'ग्राहक सहायता एवं चूरू औषधशाला' : 'Customer Support & Churu Apothecary'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
          {lang === 'hi'
            ? 'सहायता केंद्र और अक्सर पूछे जाने वाले प्रश्न'
            : 'Help Center & Frequently Asked Questions'}
        </h1>
        <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          {lang === 'hi'
            ? '52 जड़ी-बूटियों वाले ए के आयुर्वेदा च्यवनप्राश के सेवन की विधि, स्टोरेज निर्देश और पैन-इंडिया शिपिंग समय से जुड़ी सभी जानकारी।'
            : 'Quick answers on how to consume our 52-Herb AK Ayurveda Chyawanprash, proper glass-jar storage instructions, and Pan-India shipping times.'}
        </p>
      </div>

      {/* Quick-Jump Care Strip (3 Core Topics) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {(
          [
            {
              category: 'consumption' as const,
              icon: Utensils,
              titleEn: 'How to Consume',
              titleHi: 'सेवन करने की विधि',
              descEn: '1–2 tsp daily with warm milk, morning or bedtime',
              descHi: 'सुबह या रात गुनगुने दूध के साथ 1–2 चम्मच',
            },
            {
              category: 'storage' as const,
              icon: Archive,
              titleEn: 'Storage Instructions',
              titleHi: 'स्टोरेज व देखभाल',
              descEn: 'Cool dry place, clean dry spoon, never refrigerate',
              descHi: 'ठंडी सूखी जगह, सूखा चम्मच, फ्रिज में न रखें',
            },
            {
              category: 'shipping' as const,
              icon: Truck,
              titleEn: 'Shipping Times',
              titleHi: 'डिलीवरी व शिपिंग समय',
              descEn: 'Same-day Churu · 2–3 days Rajasthan · 4–6 days India',
              descHi: 'चूरू सेम-डे · राजस्थान 2–3 दिन · भारत 4–6 दिन',
            },
          ] as const
        ).map((card) => {
          const Icon = card.icon;
          const active = selectedCategory === card.category;
          return (
            <button
              key={card.category}
              type="button"
              onClick={() => handleSelectCategory(active ? 'all' : card.category)}
              className={`text-left rounded-xl border p-5 transition-colors cursor-pointer space-y-2 ${
                active
                  ? 'border-[#1B4332] bg-[#1B4332]/8 dark:bg-emerald-950/50'
                  : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] hover:border-stone-400 dark:hover:border-stone-600'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? card.titleHi : card.titleEn}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                {lang === 'hi' ? card.descHi : card.descEn}
              </p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Interactive FAQ Accordion Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Search & Topic Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'प्रश्न खोजें (जैसे: डिलीवरी, स्टोरेज, दूध, शुगर-फ्री)...'
                    : 'Search FAQs (e.g. shipping times, storage, how to consume)...'
                }
                aria-label={lang === 'hi' ? 'FAQ खोजें' : 'Search FAQs'}
                className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] pl-10 pr-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-stone-900 rounded-lg overflow-x-auto max-w-full">
                {FAQ_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-white dark:bg-[#161C18] text-stone-900 dark:text-stone-100 shadow-sm'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                    }`}
                  >
                    {lang === 'hi' ? cat.labelHi : cat.labelEn}
                  </button>
                ))}
              </div>

              {filteredFaqs.length > 1 && (
                <button
                  type="button"
                  onClick={handleToggleAll}
                  className="text-xs font-medium text-[#1B4332] dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  {allExpanded
                    ? lang === 'hi'
                      ? 'सभी बंद करें'
                      : 'Collapse All'
                    : lang === 'hi'
                      ? 'सभी खोलें'
                      : 'Expand All'}
                </button>
              )}
            </div>
          </div>

          {/* Accordion List */}
          {filteredFaqs.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-8 text-center space-y-3">
              <p className="text-sm text-stone-600 dark:text-stone-400">
                {lang === 'hi'
                  ? 'आपकी खोज से मेल खाने वाला कोई प्रश्न नहीं मिला।'
                  : 'No FAQ matched your search. Try another keyword or ask our Vaidya desk directly.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="text-xs font-semibold text-[#1B4332] dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {lang === 'hi' ? 'सभी प्रश्न दिखाएं' : 'Reset filters'}
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] divide-y divide-stone-200 dark:divide-stone-800 overflow-hidden">
              {filteredFaqs.map((item) => {
                const isOpen = openIds.includes(item.id);
                const meta = CATEGORY_META[item.category];
                const Icon = meta.icon;
                const tips = lang === 'hi' ? item.tipsHi : item.tipsEn;
                const panelId = `faq-panel-${item.id}`;
                const triggerId = `faq-trigger-${item.id}`;

                return (
                  <div key={item.id}>
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(item.id)}
                      className="w-full px-6 py-5 flex items-start justify-between gap-4 text-left hover:bg-stone-50/70 dark:hover:bg-stone-900/40 transition-colors cursor-pointer"
                    >
                      <div className="space-y-1 min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2D6A4F] dark:text-emerald-400">
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{lang === 'hi' ? meta.labelHi : meta.labelEn}</span>
                        </span>
                        <p className="font-display text-base sm:text-lg font-medium text-stone-900 dark:text-stone-100 leading-snug">
                          {lang === 'hi' ? item.qHi : item.qEn}
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 text-stone-500 shrink-0 mt-1 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#1B4332] dark:text-emerald-400' : ''
                        }`}
                      />
                    </button>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                        isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-6 pb-6 pt-1 space-y-4">
                          <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                            {lang === 'hi' ? item.aHi : item.aEn}
                          </p>

                          {tips && tips.length > 0 && (
                            <ul className="rounded-lg bg-[#FAF9F6] dark:bg-[#111613] border border-stone-200/80 dark:border-stone-800 p-4 space-y-2">
                              {tips.map((tip) => (
                                <li
                                  key={tip}
                                  className="flex items-start gap-2.5 text-xs leading-relaxed text-stone-700 dark:text-stone-300"
                                >
                                  <Check className="w-3.5 h-3.5 text-[#1B4332] dark:text-emerald-400 mt-0.5 shrink-0" />
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Churu Store Contact Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-5">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_INFO.logoUrl}
                alt="AK Ayurveda Churu"
                className="w-12 h-12 rounded-full object-cover border border-stone-200 dark:border-stone-700"
              />
              <div>
                <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? BRAND_INFO.nameHi : BRAND_INFO.nameEn}
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {lang === 'hi'
                    ? 'चूरू मुख्य औषधशाला व वितरण केंद्र'
                    : 'Churu Flagship Apothecary & Dispatch'}
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-stone-700 dark:text-stone-300">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 mt-1 shrink-0" />
                <span>{lang === 'hi' ? BRAND_INFO.addressHi : BRAND_INFO.addressEn}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                <a
                  href={`tel:+${BRAND_INFO.phoneRaw}`}
                  className="font-mono tabular-nums hover:underline"
                >
                  {BRAND_INFO.phone}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                <span>{lang === 'hi' ? BRAND_INFO.hoursHi : BRAND_INFO.hoursEn}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-100 dark:border-stone-800 flex flex-wrap gap-2.5">
              <a
                href={`https://wa.me/${BRAND_INFO.phoneRaw}?text=${encodeURIComponent(
                  'नमस्ते AK Ayurveda Churu, मुझे च्यवनप्राश के बारे में जानकारी चाहिए।'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Support</span>
              </a>
              <button
                type="button"
                onClick={onOpenConsult}
                className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {lang === 'hi' ? 'लाइव वैद्य चैट' : 'Live Vaidya Chat'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-3">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              {lang === 'hi' ? 'ऑफ़लाइन ऐप एक्सेस (PWA)' : 'Offline Mobile App Access (PWA)'}
            </h3>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              {lang === 'hi'
                ? 'AK Ayurveda को अपने फ़ोन की होम स्क्रीन पर इंस्टॉल करें ताकि बिना इंटरनेट के भी जड़ी-बूटी ज्ञानकोश और आपके ऑर्डर उपलब्ध रहें।'
                : 'Install AK Ayurveda on your home screen to browse herbs, wellness guides, and cached order records even offline.'}
            </p>
            <PWAInstallButton lang={lang} variant="button" />
          </div>
        </div>
      </div>
    </section>
  );
};
