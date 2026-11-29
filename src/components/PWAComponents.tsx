import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import type { Language } from '../types';

export const PWAInstallButton: React.FC<{ lang: Language; variant?: 'compact' | 'button' }> = ({
  lang,
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'compact'
            ? 'inline-flex items-center gap-1 text-xs font-medium text-emerald-100 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>{lang === 'hi' ? 'ऐप इंस्टॉल करें' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-sm rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
                {lang === 'hi' ? 'AK Ayurveda ऐप इंस्टॉल करें' : 'Install AK Ayurveda App'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              {isIOS
                ? lang === 'hi'
                  ? '1. Safari में नीचे Share बटन दबाएँ।\n2. "Add to Home Screen" चुनें ताकि आप ऑफ़लाइन मोड में भी जड़ी-बूटियाँ और ऑर्डर देख सकें।'
                  : '1. Tap the Share button in Safari.\n2. Scroll down and tap "Add to Home Screen" for instant offline access.'
                : lang === 'hi'
                  ? 'अपने ब्राउज़र मेनू (⋮) में जाकर "Install App" या "Add to Home Screen" चुनें। इससे वेबसाइट ऑफ़लाइन मोड में भी तुरंत खुलेगी।'
                  : 'Open your browser menu (⋮) and choose "Install App" or "Add to Home Screen" to use AK Ayurveda seamlessly even offline.'}
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#1B4332] py-2.5 text-sm font-medium text-white hover:bg-[#143326] transition-colors cursor-pointer"
            >
              {lang === 'hi' ? 'समझ गया' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ lang: Language }> = ({ lang }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-800 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {lang === 'hi'
          ? 'ऑफ़लाइन मोड सक्रिय — सहेजा गया डेटा उपलब्ध है'
          : 'Offline Mode — Viewing cached catalog & herbs'}
      </span>
    </div>
  );
};
