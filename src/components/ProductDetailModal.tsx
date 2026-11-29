import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Heart, ShoppingBag, Sparkles, Truck, X } from 'lucide-react';
import { BRAND_INFO } from '../data/catalogData';
import type { Language, Product } from '../types';
import { ImageWithFallback } from './ImageWithFallback';
import { ShareButton } from './ShareButton';

interface Props {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, openCheckout?: boolean) => void;
  lang: Language;
  isWishlisted?: boolean;
  onToggleWishlist?: (product: Product) => void;
}

const WhatsAppSvgIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 7c0 5.45-4.44 9.89-9.88 9.89Zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.08-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
  </svg>
);

export const ProductDetailModal: React.FC<Props> = ({
  product,
  onClose,
  onAddToCart,
  lang,
  isWishlisted = false,
  onToggleWishlist,
}) => {
  const [waMenuOpen, setWaMenuOpen] = useState(false);

  useEffect(() => {
    setWaMenuOpen(false);
  }, [product?.id]);

  if (!product) return null;

  const title = lang === 'hi' ? product.nameHi : product.nameEn;
  const description = lang === 'hi' ? product.descriptionHi : product.descriptionEn;
  const highlights = lang === 'hi' ? product.highlightsHi : product.highlightsEn;
  const dosage = lang === 'hi' ? product.dosageHi : product.dosageEn;
  const savings = Math.max(0, product.mrp - product.price);

  const buildWhatsAppUrl = (message: string) =>
    `https://wa.me/${BRAND_INFO.phoneRaw}?text=${encodeURIComponent(message)}`;

  const consumptionMessage =
    lang === 'hi'
      ? `नमस्ते AK Ayurveda चूरू, मैं "${product.nameHi}" (${product.weight}) के सेवन की विधि, सही मात्रा और समय के बारे में जानकारी लेना चाहता/चाहती हूँ।`
      : `Hello AK Ayurveda Churu, I have a question about consuming "${product.nameEn}" (${product.weight}) — recommended dosage, best time to take it, and suitability for my family.`;

  const deliveryMessage =
    lang === 'hi'
      ? `नमस्ते AK Ayurveda चूरू, मैं "${product.nameHi}" (${product.weight}) की डिलीवरी अवधि या अपने ऑर्डर की डिलीवरी स्थिति (Delivery Status) के बारे में जानना चाहता/चाहती हूँ।`
      : `Hello AK Ayurveda Churu, I would like to ask about delivery time or check my order delivery status for "${product.nameEn}" (${product.weight}).`;

  const generalMessage =
    lang === 'hi'
      ? `नमस्ते AK Ayurveda चूरू, मुझे "${product.nameHi}" (${product.weight}, ₹${product.price}) के बारे में कुछ जानकारी चाहिए।`
      : `Hello AK Ayurveda Churu, I have a quick question about "${product.nameEn}" (${product.weight}, ₹${product.price}).`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-3xl rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-[#161C18] overflow-hidden shadow-2xl my-auto"
      >
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative bg-stone-100 dark:bg-stone-900">
            <ImageWithFallback
              src={product.imageUrl}
              alt={title}
              className="w-full h-72 md:h-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  <span>{product.weight}</span>
                  <span aria-hidden="true"> · </span>
                  <span>
                    {product.stock > 0
                      ? lang === 'hi'
                        ? `उपलब्ध (${product.stock})`
                        : `In Stock (${product.stock})`
                      : lang === 'hi'
                        ? 'स्टॉक समाप्त'
                        : 'Out of Stock'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h2 className="mt-2 font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
                {title}
              </h2>

              <div className="mt-3 flex items-baseline gap-3">
                <span className="font-mono text-2xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                  ₹{product.price}
                </span>
                {savings > 0 && (
                  <>
                    <span className="font-mono text-sm line-through text-stone-400 tabular-nums">
                      ₹{product.mrp}
                    </span>
                    <span className="text-xs font-medium text-[#1B4332] dark:text-emerald-400">
                      {lang === 'hi' ? `₹${savings} बचत` : `Save ₹${savings}`}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                {product.price >= BRAND_INFO.freeShippingThreshold
                  ? lang === 'hi'
                    ? 'सभी कर एवं मुफ्त डिलीवरी सहित'
                    : 'Inclusive of all taxes & free delivery'
                  : lang === 'hi'
                    ? 'सभी कर सहित · ₹599+ ऑर्डर पर मुफ्त डिलीवरी'
                    : 'Inclusive of all taxes · Free delivery on ₹599+'}
              </p>

              <p className="mt-4 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                {description}
              </p>

              {highlights && highlights.length > 0 && (
                <ul className="mt-4 space-y-2 text-xs text-stone-700 dark:text-stone-300">
                  {highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#1B4332] dark:text-emerald-400 mt-0.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              {dosage && (
                <div className="mt-4 pt-4 border-t border-stone-200 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-400">
                  <span className="font-semibold text-stone-900 dark:text-stone-200">
                    {lang === 'hi' ? 'सेवन विधि: ' : 'Recommended Dosage: '}
                  </span>
                  {dosage}
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  onAddToCart(product, true);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{lang === 'hi' ? 'अभी ऑर्डर करें' : 'Order Now'}</span>
              </button>
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  onAddToCart(product, false);
                  onClose();
                }}
                className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2.5 text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {lang === 'hi' ? 'बैग में जोड़ें' : 'Add to Bag'}
              </button>
              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product)}
                  aria-pressed={isWishlisted}
                  aria-label={
                    isWishlisted
                      ? lang === 'hi'
                        ? 'विशलिस्ट से हटाएँ'
                        : 'Remove from Wishlist'
                      : lang === 'hi'
                        ? 'विशलिस्ट में सहेजें'
                        : 'Save to Wishlist'
                  }
                  className={`inline-flex items-center justify-center rounded-lg border p-2.5 transition-colors cursor-pointer ${
                    isWishlisted
                      ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                      : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-rose-600 dark:hover:text-rose-400'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>
              )}
              <ShareButton title={title} text={description} lang={lang} compact />
            </div>
          </div>
        </div>
      </div>

      {/* Floating WhatsApp Quick-Chat Widget for Product Details */}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-2.5">
        {waMenuOpen && (
          <div
            role="menu"
            aria-label={lang === 'hi' ? 'व्हाट्सऐप सहायता विषय चुनें' : 'Choose WhatsApp inquiry topic'}
            className="w-72 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] shadow-2xl overflow-hidden"
          >
            <div className="bg-[#1B4332] px-4 py-3 text-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">
                  {lang === 'hi' ? 'AK Ayurveda व्हाट्सऐप सहायता' : 'AK Ayurveda WhatsApp Desk'}
                </p>
                <p className="text-[11px] text-emerald-100/90 truncate">
                  {lang === 'hi' ? 'सीधे चूरू स्टोर से प्रश्न पूछें' : 'Pre-filled chat with our Churu team'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWaMenuOpen(false)}
                aria-label="Close WhatsApp menu"
                className="p-1 rounded-md text-emerald-100 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 space-y-1.5">
              <a
                href={buildWhatsAppUrl(consumptionMessage)}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                className="flex items-start gap-2.5 rounded-lg p-2.5 text-left hover:bg-stone-100 dark:hover:bg-stone-800/80 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi' ? 'च्यवनप्राश सेवन विधि व मात्रा पूछें' : 'Chyawanprash Consumption & Dosage'}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    {lang === 'hi'
                      ? 'सही समय, दूध/शहद और उम्र के अनुसार सलाह'
                      : 'Best timing, dosage & family guidance'}
                  </p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
              </a>

              <a
                href={buildWhatsAppUrl(deliveryMessage)}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                className="flex items-start gap-2.5 rounded-lg p-2.5 text-left hover:bg-stone-100 dark:hover:bg-stone-800/80 transition-colors"
              >
                <Truck className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi' ? 'डिलीवरी समय व ऑर्डर स्टेटस पूछें' : 'Delivery Time & Order Status'}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    {lang === 'hi'
                      ? 'पिनकोड डिलीवरी, डिस्पैच व ट्रैकिंग सहायता'
                      : 'Pincode ETA, dispatch & tracking help'}
                  </p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
              </a>

              <a
                href={buildWhatsAppUrl(generalMessage)}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 dark:border-stone-700 px-3 py-2 text-xs font-medium text-[#1B4332] dark:text-emerald-400 hover:bg-stone-50 dark:hover:bg-stone-800/60 transition-colors"
              >
                <span>{lang === 'hi' ? 'सीधा व्हाट्सऐप चैट खोलें' : 'Open General WhatsApp Chat'}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setWaMenuOpen((prev) => !prev)}
          aria-expanded={waMenuOpen}
          aria-label={
            lang === 'hi'
              ? 'व्हाट्सऐप पर च्यवनप्राश सेवन या डिलीवरी के बारे में पूछें'
              : 'Ask on WhatsApp about Chyawanprash consumption or delivery status'
          }
          title={lang === 'hi' ? 'व्हाट्सऐप पर पूछें' : 'Ask on WhatsApp'}
          className="inline-flex items-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white px-4 py-3 text-xs font-semibold shadow-xl transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <WhatsAppSvgIcon className="w-5 h-5 shrink-0" />
          <span className="hidden sm:inline">
            {lang === 'hi' ? 'व्हाट्सऐप पर पूछें' : 'Ask on WhatsApp'}
          </span>
        </button>
      </div>
    </div>
  );
};

