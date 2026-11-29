import type { Product } from '@catalogue/shared';
import { Award } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../utils/format';
import { ProductImage } from './ProductImage';
import { RatingStars } from './RatingStars';

interface ProductCardProps {
  product: Product;
  badgeLabel?: string;
}

export function ProductCard({ product, badgeLabel }: ProductCardProps) {
  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-white p-6">
        {badgeLabel && (
          <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-[var(--color-brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-brand)]">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            {badgeLabel}
          </span>
        )}
        <ProductImage
          src={product.image}
          alt={product.title}
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 border-t border-[var(--color-border)] p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
              {product.category.name}
            </span>
            <RatingStars
              rate={product.rating.rate}
              count={product.rating.count}
              compact
            />
          </div>

          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-[var(--color-ink)] group-hover:text-[var(--color-brand)]">
            {product.title}
          </h3>
        </div>

        <div className="flex items-baseline justify-between pt-1">
          <span className="text-lg font-bold tracking-tight text-[var(--color-ink)]">
            {formatPrice(product.price, product.currency)}
          </span>
          <span className="text-xs font-medium text-[var(--color-brand)] opacity-85 group-hover:underline">
            View details &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
