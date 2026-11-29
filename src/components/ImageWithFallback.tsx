import React, { useState } from 'react';
import { Leaf } from 'lucide-react';

interface Props {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ImageWithFallback: React.FC<Props> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-stone-100 via-emerald-50/60 to-amber-50/50 dark:from-stone-900 dark:via-emerald-950/40 dark:to-stone-900 text-stone-600 dark:text-stone-300 p-6 text-center ${className}`}
      >
        <Leaf className="w-8 h-8 text-[#2D6A4F] dark:text-emerald-400 mb-2 opacity-80" />
        <span className="font-display text-sm font-medium">{fallbackTitle || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
