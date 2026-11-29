import type { ProductDetailResponse } from '@catalogue/shared';
import { ChevronRight, Mail } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { EnquiryModal } from '../components/EnquiryModal';
import { useStorefront } from '../components/Layout';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { RatingStars } from '../components/RatingStars';
import { ErrorBanner } from '../components/StateFeedback';
import { formatPrice } from '../utils/format';

export function ProductPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { openDevInbox, refreshInboxCount } = useStorefront();

  const [detail, setDetail] = useState<ProductDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const loadProduct = useCallback(() => {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setError('Invalid product ID.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    apiClient
      .getProductDetail(numericId)
      .then((res) => setDetail(res))
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : 'Unable to load product details.',
        );
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadProduct();
    setEnquiryOpen(false);
  }, [loadProduct]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2" aria-busy="true">
        <div className="aspect-square animate-pulse rounded-2xl bg-[var(--color-surface-subtle)]" />
        <div className="space-y-4">
          <div className="h-4 w-32 animate-pulse rounded bg-[var(--color-surface-subtle)]" />
          <div className="h-8 w-3/4 animate-pulse rounded bg-[var(--color-surface-subtle)]" />
          <div className="h-6 w-28 animate-pulse rounded bg-[var(--color-surface-subtle)]" />
          <div className="h-28 w-full animate-pulse rounded bg-[var(--color-surface-subtle)]" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          message={error ?? 'Product not found.'}
          onRetry={loadProduct}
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

  const { product, related } = detail;

  return (
    <div className="space-y-12">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--color-ink-muted)]"
      >
        <Link to="/" className="hover:text-[var(--color-ink)]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link
          to={`/category/${product.category.slug}`}
          className="hover:text-[var(--color-ink)]"
        >
          {product.category.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="line-clamp-1 text-[var(--color-ink)]">
          {product.title}
        </span>
      </nav>

      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 lg:grid-cols-2 lg:gap-12">
        <div className="flex aspect-square items-center justify-center rounded-xl bg-white p-8 ring-1 ring-[var(--color-border)]/70">
          <ProductImage
            src={product.image}
            alt={product.title}
            className="max-h-96 w-full object-contain"
          />
        </div>

        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                to={`/category/${product.category.slug}`}
                className="inline-flex rounded-full bg-[var(--color-brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-brand)] hover:underline"
              >
                {product.category.name}
              </Link>
              <span className="font-mono text-xs text-[var(--color-ink-muted)]">
                SKU: {product.sku}
              </span>
            </div>

            <h1 className="text-2xl font-bold leading-tight tracking-tight text-[var(--color-ink)] sm:text-3xl">
              {product.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4">
              <RatingStars
                rate={product.rating.rate}
                count={product.rating.count}
              />
            </div>

            <div className="border-y border-[var(--color-border)] py-4">
              <p className="text-3xl font-bold tracking-tight text-[var(--color-ink)]">
                {formatPrice(product.price, product.currency)}
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                Pricing and availability confirmed upon enquiry.
              </p>
            </div>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                Product Description
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink)]">
                {product.description}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setEnquiryOpen(true)}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--color-brand)] px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-brand-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]"
            >
              <Mail className="h-5 w-5" aria-hidden="true" />
              Enquire
            </button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="space-y-4">
          <h2
            id="related-heading"
            className="text-xl font-bold tracking-tight text-[var(--color-ink)]"
          >
            More in {product.category.name}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      <EnquiryModal
        product={product}
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        onSubmitted={refreshInboxCount}
        onOpenDevInbox={openDevInbox}
      />
    </div>
  );
}
