import type { ProductSearchResponse } from '@catalogue/shared';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { ProductCard } from '../components/ProductCard';
import {
  EmptyState,
  ErrorBanner,
  ProductGridSkeleton,
} from '../components/StateFeedback';

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') ?? '').trim();

  const [results, setResults] = useState<ProductSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runSearch = useCallback(() => {
    setLoading(true);
    setError(null);
    apiClient
      .searchProducts(query)
      .then((res) => setResults(res))
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : 'Failed to search products.',
        );
      })
      .finally(() => setLoading(false));
  }, [query]);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">
            {query ? `Search results for "${query}"` : 'All Products'}
          </h1>
          {!loading && results && (
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              {results.total} {results.total === 1 ? 'product' : 'products'}{' '}
              found
            </p>
          )}
        </div>
        <Link
          to="/"
          className="text-sm font-medium text-[var(--color-brand)] hover:underline"
        >
          &larr; Back to Featured
        </Link>
      </div>

      {loading ? (
        <ProductGridSkeleton count={6} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={runSearch} />
      ) : !results || results.products.length === 0 ? (
        <EmptyState
          title={`No products matching "${query}"`}
          description="Try a shorter keyword such as 'jacket', 'monitor', 'gold', or browse categories above."
          action={
            <Link
              to="/"
              className="inline-flex rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-brand-hover)]"
            >
              Browse Featured Products
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
