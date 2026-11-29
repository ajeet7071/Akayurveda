import React, { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { BLOG_POSTS } from '../data/catalogData';
import type { BlogPost, Language } from '../types';
import { ImageWithFallback } from './ImageWithFallback';
import { ShareButton } from './ShareButton';

interface Props {
  lang: Language;
  onOrderChyawanprash: () => void;
}

export const BlogSection: React.FC<Props> = ({ lang, onOrderChyawanprash }) => {
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  return (
    <section className="max-w-6xl mx-auto px-6 py-12 space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
          {lang === 'hi' ? 'स्वास्थ्य और दिनचर्या पत्रिका' : 'Ayurvedic Wellness Journal'}
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
          {lang === 'hi' ? 'आयुर्वेद स्वास्थ्य ब्लॉग' : 'Classical Health & Immunity Guides'}
        </h1>
        <p className="mt-3 text-base text-stone-600 dark:text-stone-300">
          {lang === 'hi'
            ? 'हमारे चूरू के वैद्यों द्वारा लिखित प्रामाणिक स्वास्थ्य लेख — च्यवनप्राश सेवन विधि, 52 जड़ी-बूटियों का विज्ञान और मौसमी देखभाल।'
            : 'Authentic essays from our Churu Vaidyas on Chyawanprash rituals, 52-herb science, and seasonal Dinacharya.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {BLOG_POSTS.map((post) => {
          const title = lang === 'hi' ? post.titleHi : post.titleEn;
          const excerpt = lang === 'hi' ? post.excerptHi : post.excerptEn;
          const cat = lang === 'hi' ? post.categoryHi : post.categoryEn;
          const date = lang === 'hi' ? post.dateHi : post.dateEn;
          const readTime = lang === 'hi' ? post.readTimeHi : post.readTimeEn;

          return (
            <article
              key={post.id}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-stone-100 dark:bg-stone-900 overflow-hidden">
                <ImageWithFallback
                  src={post.imageUrl}
                  alt={title}
                  className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    <span>{cat}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{date}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{readTime}</span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-semibold text-stone-900 dark:text-stone-100">
                    {title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                    {excerpt}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setActivePost(post)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    <span>{lang === 'hi' ? 'पूरा लेख पढ़ें' : 'Read Article'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <ShareButton title={title} text={excerpt} lang={lang} compact />
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Article Reader Modal */}
      {activePost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 overflow-y-auto">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-2xl rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-[#161C18] overflow-hidden shadow-2xl my-auto max-h-[90vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-[#111613]">
              <div className="text-xs text-stone-500 dark:text-stone-400 truncate">
                <span>{lang === 'hi' ? activePost.categoryHi : activePost.categoryEn}</span>
                <span aria-hidden="true"> · </span>
                <span>{lang === 'hi' ? activePost.authorHi : activePost.authorEn}</span>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close article"
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 sm:p-8 space-y-5">
              <ImageWithFallback
                src={activePost.imageUrl}
                alt={lang === 'hi' ? activePost.titleHi : activePost.titleEn}
                className="w-full h-56 rounded-xl object-cover"
              />
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100">
                {lang === 'hi' ? activePost.titleHi : activePost.titleEn}
              </h2>
              <div className="space-y-4 text-base leading-relaxed text-stone-700 dark:text-stone-300">
                {(lang === 'hi' ? activePost.bodyHi : activePost.bodyEn).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              <div className="pt-6 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
                <ShareButton
                  title={lang === 'hi' ? activePost.titleHi : activePost.titleEn}
                  text={lang === 'hi' ? activePost.excerptHi : activePost.excerptEn}
                  lang={lang}
                />
                <button
                  type="button"
                  onClick={() => {
                    setActivePost(null);
                    onOrderChyawanprash();
                  }}
                  className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#143326] transition-colors cursor-pointer"
                >
                  {lang === 'hi' ? 'ए के आयुर्वेदा च्यवनप्राश ऑर्डर करें' : 'Order AK Ayurveda Chyawanprash'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
