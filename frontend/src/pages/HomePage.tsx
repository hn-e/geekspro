import type { FeaturedProductsResponse } from '@catalogue/shared';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useStorefront } from '../components/Layout';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import {
  EmptyState,
  ErrorBanner,
  ProductGridSkeleton,
} from '../components/StateFeedback';

export function HomePage() {
  const { categories } = useStorefront();
  const [featured, setFeatured] = useState<FeaturedProductsResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeatured = useCallback(() => {
    setLoading(true);
    setError(null);
    apiClient
      .getFeaturedProducts()
      .then((res) => setFeatured(res))
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : 'Could not load featured products.',
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadFeatured();
  }, [loadFeatured]);

  return (
    <div className="space-y-12">
      <section className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-brand)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Curated Selection
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--color-ink)] sm:text-4xl">
            Thoughtfully sourced essentials, ready to enquire.
          </h1>
          <p className="text-base leading-relaxed text-[var(--color-ink-muted)]">
            Browse our top-rated featured products, explore collections by
            category, or search for a specific item to send a direct enquiry to
            our sales team.
          </p>
        </div>
      </section>

      {categories.length > 0 && (
        <section aria-labelledby="categories-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="categories-heading"
              className="text-xl font-bold tracking-tight text-[var(--color-ink)]"
            >
              Shop by Category
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.slug}
                to={`/category/${category.slug}`}
                className="group flex items-center gap-4 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-all hover:border-zinc-300 hover:shadow-sm"
              >
                {category.previewImage && (
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white p-1.5 ring-1 ring-[var(--color-border)]">
                    <ProductImage
                      src={category.previewImage}
                      alt={category.name}
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-brand)]">
                    {category.name}
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    {category.productCount} products
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[var(--color-ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--color-brand)]"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="featured-heading" className="space-y-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2
              id="featured-heading"
              className="text-2xl font-bold tracking-tight text-[var(--color-ink)]"
            >
              Top Rated Featured Products
            </h2>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              {featured?.curationMode === 'configured'
                ? '5 hand-picked featured items curated for the storefront.'
                : 'Our 5 highest-rated products across the catalogue.'}
            </p>
          </div>
        </div>

        {loading ? (
          <ProductGridSkeleton count={5} />
        ) : error ? (
          <ErrorBanner message={error} onRetry={loadFeatured} />
        ) : !featured || featured.products.length === 0 ? (
          <EmptyState
            title="No featured products available"
            description="Check back soon as we update our featured catalogue."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                badgeLabel="Top Rated"
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
