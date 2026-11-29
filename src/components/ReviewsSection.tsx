import React, { useState } from 'react';
import { Star, ThumbsUp } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Language, Product, ReviewRecord } from '../types';
import { createProductReview, formatFirestoreDate, upvoteReviewHelpful } from '../services/storeService';

interface Props {
  lang: Language;
  reviews: ReviewRecord[];
  products: Product[];
  user: User | null;
  currentPoints: number;
  onSignIn: () => Promise<void>;
}

export const ReviewsSection: React.FC<Props> = ({
  lang,
  reviews,
  products,
  user,
  currentPoints,
  onSignIn,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || 'ak-royal-chyawanprash-1kg');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await onSignIn();
      return;
    }
    if (comment.trim().length < 4) return;
    setSubmitting(true);
    try {
      const prod = products.find((p) => p.id === selectedProductId) || products[0];
      await createProductReview(
        user,
        prod.id,
        lang === 'hi' ? prod.nameHi : prod.nameEn,
        rating,
        comment.trim(),
        currentPoints
      );
      setComment('');
      setShowForm(false);
      setStatusMsg(
        lang === 'hi'
          ? 'धन्यवाद! आपका रिव्यू प्रकाशित हो गया और +25 आयुर्वेद पॉइंट्स जुड़ गए।'
          : 'Thank you! Your review is live and +25 AyurPoints have been credited.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpful = async (review: ReviewRecord) => {
    if (review.id.startsWith('seed-')) return;
    if (!user) {
      await onSignIn();
      return;
    }
    await upvoteReviewHelpful(review.id, review.helpfulCount);
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-16 border-t border-stone-200 dark:border-stone-800 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
            {lang === 'hi' ? `औसत रेटिंग ${avgRating} / 5 · ${reviews.length} सत्यापित समीक्षाएँ` : `Average ${avgRating} / 5 · ${reviews.length} Verified Reviews`}
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100">
            {lang === 'hi' ? 'ग्राहकों के अनुभव और रेटिंग' : 'Customer Ratings & Feedback'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="rounded-lg border border-stone-300 dark:border-stone-700 px-5 py-2.5 text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {showForm
            ? lang === 'hi'
              ? 'रद्द करें'
              : 'Cancel'
            : lang === 'hi'
              ? 'अपना रिव्यू लिखें (+25 पॉइंट्स)'
              : 'Write a Review (+25 pts)'}
        </button>
      </div>

      {statusMsg && (
        <p className="text-sm font-medium text-[#1B4332] dark:text-emerald-400">{statusMsg}</p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-stone-600 dark:text-stone-400 block mb-1.5">
                {lang === 'hi' ? 'उत्पाद चुनें' : 'Select Product'}
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#111613] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {lang === 'hi' ? p.nameHi : p.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-stone-600 dark:text-stone-400 block mb-1.5">
                {lang === 'hi' ? 'रेटिंग चुनें' : 'Your Rating'}
              </label>
              <div className="flex items-center gap-1.5 py-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating
                          ? 'text-amber-600 dark:text-amber-400 fill-amber-600 dark:fill-amber-400'
                          : 'text-stone-300 dark:text-stone-700'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <textarea
            required
            rows={3}
            minLength={4}
            maxLength={600}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'स्वाद, शुद्धता और डिलीवरी का अपना अनुभव लिखें...'
                : 'Share your experience with taste, purity, and delivery...'
            }
            className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-4 py-3 text-sm text-stone-900 dark:text-stone-100"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#1B4332] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-50 cursor-pointer"
            >
              {user
                ? submitting
                  ? lang === 'hi'
                    ? 'सेव हो रहा है...'
                    : 'Submitting...'
                  : lang === 'hi'
                    ? 'रिव्यू सबमिट करें'
                    : 'Submit Review'
                : lang === 'hi'
                  ? 'गूगल साइन इन करके सबमिट करें'
                  : 'Sign In & Submit'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {reviews.slice(0, 6).map((rev) => (
          <article
            key={rev.id}
            className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s <= rev.rating
                          ? 'text-amber-600 dark:text-amber-400 fill-amber-600 dark:fill-amber-400'
                          : 'text-stone-300 dark:text-stone-700'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  {formatFirestoreDate(rev.createdAt, lang)}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                “{rev.comment}”
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                  {rev.userName}
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                  {rev.productName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleHelpful(rev)}
                className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-[#1B4332] dark:hover:text-emerald-400 cursor-pointer shrink-0"
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{rev.helpfulCount}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
