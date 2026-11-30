import type { Product } from '@catalogue/shared';
import { z } from 'zod';
import { UpstreamError } from '../../domain/errors.js';
import type { ProductCatalogProvider } from '../../domain/ports/productCatalog.js';
import {
  normalizeProduct,
  RawCatalogItemSchema,
} from './normalizeProduct.js';

export interface FakeStoreProviderOptions {
  baseUrl: string;
  cacheTtlMs?: number;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
  fallbackProvider?: ProductCatalogProvider;
}

export class FakeStoreProductProvider implements ProductCatalogProvider {
  readonly name = 'fakestore-api';

  private readonly baseUrl: string;
  private readonly cacheTtlMs: number;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;
  private readonly fallbackProvider?: ProductCatalogProvider;

  private allProductsCache: { data: Product[]; expiresAt: number } | null = null;
  private inflightAll: Promise<Product[]> | null = null;
  private itemCache = new Map<number, { data: Product; expiresAt: number }>();

  constructor(options: FakeStoreProviderOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.cacheTtlMs = options.cacheTtlMs ?? 300_000;
    this.timeoutMs = options.timeoutMs ?? 8_000;
    this.fetchFn = options.fetchFn ?? fetch;
    this.fallbackProvider = options.fallbackProvider;
  }

  async getAllProducts(): Promise<Product[]> {
    const now = Date.now();
    if (this.allProductsCache && this.allProductsCache.expiresAt > now) {
      return this.allProductsCache.data;
    }

    if (this.inflightAll) {
      return this.inflightAll;
    }

    this.inflightAll = this.fetchAllFromUpstream()
      .finally(() => {
        this.inflightAll = null;
      });

    return this.inflightAll;
  }

  async getProductById(id: number): Promise<Product | null> {
    const now = Date.now();

    if (this.allProductsCache && this.allProductsCache.expiresAt > now) {
      return this.allProductsCache.data.find((p) => p.id === id) ?? null;
    }

    const cachedItem = this.itemCache.get(id);
    if (cachedItem && cachedItem.expiresAt > now) {
      return cachedItem.data;
    }

    try {
      const response = await this.fetchFn(`${this.baseUrl}/products/${id}`, {
        signal: AbortSignal.timeout(this.timeoutMs),
        headers: { Accept: 'application/json' },
      });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new UpstreamError(
          `Upstream product API returned status ${response.status}`,
        );
      }

      // Fake Store API returns empty body or "null" for nonexistent product IDs.
      const bodyText = (await response.text()).trim();
      if (!bodyText || bodyText === 'null') {
        return null;
      }

      const rawJson: unknown = JSON.parse(bodyText);
      const parsed = RawCatalogItemSchema.parse(rawJson);
      const product = normalizeProduct(parsed);

      if (this.cacheTtlMs > 0) {
        this.itemCache.set(id, {
          data: product,
          expiresAt: Date.now() + this.cacheTtlMs,
        });
      }

      return product;
    } catch (error) {
      if (this.allProductsCache) {
        console.warn(
          `[FakeStoreProductProvider] Upstream lookup failed for #${id}; serving stale cache.`,
          error instanceof Error ? error.message : error,
        );
        return this.allProductsCache.data.find((p) => p.id === id) ?? null;
      }

      if (this.fallbackProvider) {
        console.warn(
          `[FakeStoreProductProvider] Upstream lookup failed for #${id}; falling back to ${this.fallbackProvider.name}.`,
          error instanceof Error ? error.message : error,
        );
        return this.fallbackProvider.getProductById(id);
      }

      if (error instanceof UpstreamError) throw error;
      throw new UpstreamError('Failed to retrieve product from upstream catalogue.');
    }
  }

  private async fetchAllFromUpstream(): Promise<Product[]> {
    try {
      const response = await this.fetchFn(`${this.baseUrl}/products`, {
        signal: AbortSignal.timeout(this.timeoutMs),
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new UpstreamError(
          `Upstream product API returned status ${response.status}`,
        );
      }

      const rawJson: unknown = await response.json();
      const parsedItems = z.array(RawCatalogItemSchema).parse(rawJson);
      const products = parsedItems.map(normalizeProduct);

      if (this.cacheTtlMs > 0) {
        const expiresAt = Date.now() + this.cacheTtlMs;
        this.allProductsCache = { data: products, expiresAt };
        for (const product of products) {
          this.itemCache.set(product.id, { data: product, expiresAt });
        }
      }

      return products;
    } catch (error) {
      if (this.allProductsCache) {
        console.warn(
          '[FakeStoreProductProvider] Upstream catalog fetch failed; serving stale cache.',
          error instanceof Error ? error.message : error,
        );
        return this.allProductsCache.data;
      }

      if (this.fallbackProvider) {
        console.warn(
          `[FakeStoreProductProvider] Upstream catalog fetch failed; falling back to ${this.fallbackProvider.name}.`,
          error instanceof Error ? error.message : error,
        );
        return this.fallbackProvider.getAllProducts();
      }

      if (error instanceof UpstreamError) throw error;
      throw new UpstreamError('Failed to fetch product catalogue from upstream API.');
    }
  }
}
