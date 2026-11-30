import type { CategoryDetailResponse } from '@catalogue/shared';
import { ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { ProductCard } from '../components/ProductCard';
import {
  EmptyState,
  ErrorBanner,
  ProductGridSkeleton,
} from '../components/StateFeedback';

export function CategoryPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [data, setData] = useState<CategoryDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCategory = useCallback(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    apiClient
      .getCategoryDetail(slug)
      .then((res) => setData(res))
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : 'Could not load category.',
        );
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    loadCategory();
  }, [loadCategory]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded bg-[var(--color-surface-subtle)]" />
        <ProductGridSkeleton count={4} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          message={error ?? 'Category not found.'}
          onRetry={loadCategory}
        />
        <Link
          to="/"
          className="inline-block text-sm font-medium text-[var(--color-brand)] hover:underline"
        >
          &larr; Return to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div>
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-muted)]"
        >
          <Link to="/" className="hover:text-[var(--color-ink)]">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-[var(--color-ink)]">{data.category.name}</span>
        </nav>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-ink)]">
          {data.category.name}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {data.totalCount} {data.totalCount === 1 ? 'product' : 'products'} in
          this collection
        </p>
      </div>

      <section aria-labelledby="category-top-rated-heading" className="space-y-4">
        <div>
          <h2
            id="category-top-rated-heading"
            className="text-xl font-bold tracking-tight text-[var(--color-ink)]"
          >
            Top Rated in {data.category.name}
          </h2>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Customer favourites with the highest review scores.
          </p>
        </div>

        {data.topRated.length === 0 ? (
          <EmptyState
            title="No top-rated items yet"
            description="Browse additional products in this category below."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.topRated.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                badgeLabel="Top Rated"
              />
            ))}
          </div>
        )}
      </section>

      {data.additional.length > 0 && (
        <section
          aria-labelledby="category-additional-heading"
          className="space-y-4 border-t border-[var(--color-border)] pt-8"
        >
          <div>
            <h2
              id="category-additional-heading"
              className="text-xl font-bold tracking-tight text-[var(--color-ink)]"
            >
              More in {data.category.name}
            </h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Additional products available in this category.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.additional.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
