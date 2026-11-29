import React, { useMemo, useState } from 'react';
import { Bookmark, Search } from 'lucide-react';
import { BRAND_INFO, HERBS_CATALOG } from '../data/catalogData';
import type { Language } from '../types';
import { ImageWithFallback } from './ImageWithFallback';
import { ShareButton } from './ShareButton';

interface Props {
  lang: Language;
  bookmarkedHerbs: string[];
  onToggleBookmark: (herbId: string) => void;
  onOrderChyawanprash: () => void;
}

export const HerbsSection: React.FC<Props> = ({
  lang,
  bookmarkedHerbs,
  onToggleBookmark,
  onOrderChyawanprash,
}) => {
  const [query, setQuery] = useState('');
  const [doshaFilter, setDoshaFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HERBS_CATALOG.filter((h) => {
      const matchesDosha =
        doshaFilter === 'all' ||
        (doshaFilter === 'chyawanprash' ? h.inChyawanprash : h.dosha === doshaFilter);
      if (!matchesDosha) return false;
      if (!q) return true;
      return (
        h.nameEn.toLowerCase().includes(q) ||
        h.nameHi.toLowerCase().includes(q) ||
        h.sanskritName.toLowerCase().includes(q) ||
        h.botanicalName.toLowerCase().includes(q) ||
        h.summaryEn.toLowerCase().includes(q) ||
        h.summaryHi.toLowerCase().includes(q)
      );
    });
  }, [query, doshaFilter]);

  return (
    <section className="max-w-6xl mx-auto px-6 py-12 space-y-10">
      {/* Editorial Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
            {lang === 'hi' ? 'द्रव्यगुण विज्ञान · ऑफ़लाइन उपलब्ध' : 'Dravyaguna Encyclopedia · Available Offline'}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
            {lang === 'hi' ? 'आयुर्वेदिक जड़ी-बूटी ज्ञानकोश' : 'Ayurvedic Herbs Encyclopedia'}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-stone-600 dark:text-stone-300">
            {lang === 'hi'
              ? 'हमारे 52 जड़ी-बूटियों वाले ए के आयुर्वेदा च्यवनप्राश और शास्त्रीय औषधियों में प्रयुक्त प्रत्येक जड़ी-बूटी का वानस्पतिक परिचय, दोष संतुलन और स्वास्थ्य लाभ जानें।'
              : 'Explore the botanical identity, Dosha balance, and classical clinical benefits of the wild-harvested herbs crafted into 52-Herb AK Ayurveda Chyawanprash.'}
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={onOrderChyawanprash}
              className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#143326] transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'hi' ? '52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश ऑर्डर करें' : 'Order 52-Herb AK Ayurveda Chyawanprash'}
            </button>
          </div>
        </div>
        <div className="lg:col-span-6">
          <ImageWithFallback
            src={BRAND_INFO.herbsEditorialUrl}
            alt="Traditional Ayurvedic mortar and fresh Indian herbs"
            className="w-full h-64 lg:h-full rounded-2xl object-cover"
          />
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-6 border-t border-stone-200 dark:border-stone-800">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'जड़ी-बूटी खोजें (आँवला, अश्वगंधा, गिलोय, केसर)...'
                : 'Search herbs (Amla, Ashwagandha, Giloy, Kesar)...'
            }
            className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] pl-10 pr-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-stone-900 rounded-lg overflow-x-auto">
          {[
            { id: 'all', label: lang === 'hi' ? 'सभी (9)' : 'All (9)' },
            { id: 'chyawanprash', label: lang === 'hi' ? 'च्यवनप्राश घटक' : 'In Chyawanprash' },
            { id: 'tridosha', label: lang === 'hi' ? 'त्रिदोष शामक' : 'Tridosha' },
            { id: 'vata-kapha', label: lang === 'hi' ? 'वात-कफ' : 'Vata-Kapha' },
            { id: 'vata-pitta', label: lang === 'hi' ? 'वात-पित्त' : 'Vata-Pitta' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDoshaFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                doshaFilter === tab.id
                  ? 'bg-white dark:bg-[#161C18] text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Herbs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((herb) => {
          const isSaved = bookmarkedHerbs.includes(herb.id);
          const name = lang === 'hi' ? herb.nameHi : herb.nameEn;
          const summary = lang === 'hi' ? herb.summaryHi : herb.summaryEn;
          const benefits = lang === 'hi' ? herb.benefitsHi : herb.benefitsEn;
          const usage = lang === 'hi' ? herb.usageHi : herb.usageEn;

          return (
            <article
              key={herb.id}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    <span className="italic">{herb.botanicalName}</span>
                    {herb.inChyawanprash && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="text-[#1B4332] dark:text-emerald-400 font-medium">
                          {lang === 'hi' ? 'च्यवनप्राश घटक' : 'In Chyawanprash'}
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(herb.id)}
                    aria-label={isSaved ? 'Remove bookmark' : 'Bookmark herb'}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isSaved
                        ? 'text-[#1B4332] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50'
                        : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <h2 className="mt-2 font-display text-xl font-semibold text-stone-900 dark:text-stone-100">
                  {name}
                </h2>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                  {lang === 'hi' ? `संस्कृत: ${herb.sanskritName} · ऋतु: ${herb.seasonHi}` : `Sanskrit: ${herb.sanskritName} · Season: ${herb.seasonEn}`}
                </p>

                <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                  {summary}
                </p>

                <ul className="mt-4 space-y-1.5 text-xs text-stone-700 dark:text-stone-300 border-t border-stone-100 dark:border-stone-800 pt-4">
                  {benefits.map((b, i) => (
                    <li key={i} className="leading-relaxed">
                      • {b}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-3">
                <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2">{usage}</p>
                <ShareButton title={`${name} — AK Ayurveda`} text={summary} lang={lang} compact />
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-sm text-stone-500 dark:text-stone-400">
          {lang === 'hi' ? 'इस खोज के लिए कोई जड़ी-बूटी नहीं मिली।' : 'No herbs matched your search.'}
        </div>
      )}
    </section>
  );
};
