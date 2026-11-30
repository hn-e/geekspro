import { Package } from 'lucide-react';
import { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ProductImage({ src, alt, className = '' }: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[var(--color-surface-subtle)] text-[var(--color-ink-muted)] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="h-10 w-10 opacity-40" aria-hidden="true" />
        <span className="text-xs font-medium opacity-70">Preview unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
