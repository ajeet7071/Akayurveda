import React, { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import type { Language } from '../types';

interface Props {
  title: string;
  text: string;
  lang: Language;
  compact?: boolean;
}

export const ShareButton: React.FC<Props> = ({ title, text, lang, compact = false }) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleNativeOrToggle = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch {
        // User cancelled or unsupported inside iframe — open inline social menu
      }
    }
    setOpen((prev) => !prev);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${title} — ${text} ${shareUrl}`);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1600);
    } catch {
      setOpen(false);
    }
  };

  const waHref = `https://wa.me/?text=${encodeURIComponent(`${title}\n${text}\n${shareUrl}`)}`;
  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(title)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${title} — ${text}`)}&url=${encodeURIComponent(shareUrl)}`;

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={handleNativeOrToggle}
        aria-label={lang === 'hi' ? 'शेयर करें' : 'Share'}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-2 text-xs' : 'px-3.5 py-2 text-xs font-medium'
        }`}
      >
        <Share2 className="w-3.5 h-3.5" />
        {!compact && <span>{lang === 'hi' ? 'शेयर करें' : 'Share'}</span>}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] shadow-lg p-1.5 z-40">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="block w-full text-left px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg"
          >
            WhatsApp
          </a>
          <a
            href={fbHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="block w-full text-left px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg"
          >
            Facebook
          </a>
          <a
            href={xHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="block w-full text-left px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg"
          >
            X (Twitter)
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center justify-between w-full text-left px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg cursor-pointer"
          >
            <span>{copied ? (lang === 'hi' ? 'कॉपी हो गया' : 'Copied') : (lang === 'hi' ? 'लिंक कॉपी करें' : 'Copy Link')}</span>
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}
    </div>
  );
};
