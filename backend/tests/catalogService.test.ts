import { describe, expect, it } from 'vitest';
import { NotFoundError } from '../src/domain/errors.js';
import { CatalogService } from '../src/domain/services/catalogService.js';
import { LocalSeedProductProvider } from '../src/infrastructure/catalog/localSeedProvider.js';

describe('CatalogService', () => {
  const provider = new LocalSeedProductProvider();

  it('returns 5 highest-rated featured products by default', async () => {
    const service = new CatalogService(provider);
    const result = await service.getFeaturedProducts(5);

    expect(result.curationMode).toBe('top-rated');
    expect(result.products).toHaveLength(5);
    expect(result.products.every((p) => p.isFeatured)).toBe(true);

    // Ensure descending order by rating.rate
    for (let i = 1; i < result.products.length; i += 1) {
      expect(result.products[i - 1].rating.rate).toBeGreaterThanOrEqual(
        result.products[i].rating.rate,
      );
    }
  });

  it('respects configured featuredProductIds and preserves order', async () => {
    const service = new CatalogService(provider, [1, 5, 9, 14, 20]);
    const result = await service.getFeaturedProducts(5);

    expect(result.curationMode).toBe('configured');
    expect(result.products.map((p) => p.id)).toEqual([1, 5, 9, 14, 20]);
  });

  it('tops up featured products when fewer than 5 valid IDs are configured', async () => {
    const service = new CatalogService(provider, [1, 99999]);
    const result = await service.getFeaturedProducts(5);

    expect(result.curationMode).toBe('configured');
    expect(result.products).toHaveLength(5);
    expect(result.products[0].id).toBe(1);
    expect(new Set(result.products.map((p) => p.id)).size).toBe(5);
  });

  it('splits category detail into topRated and additional products', async () => {
    const service = new CatalogService(provider);
    const result = await service.getCategoryDetail('electronics');

    expect(result.category.slug).toBe('electronics');
    expect(result.topRated).toHaveLength(2);
    expect(result.additional).toHaveLength(4);
    expect(result.totalCount).toBe(6);

    const topIds = new Set(result.topRated.map((p) => p.id));
    expect(result.additional.every((p) => !topIds.has(p.id))).toBe(true);
    expect(result.topRated[0].rating.rate).toBeGreaterThanOrEqual(
      result.additional[0].rating.rate,
    );
  });

  it('throws NotFoundError for unknown category slug', async () => {
    const service = new CatalogService(provider);
    await expect(service.getCategoryDetail('non-existent')).rejects.toThrow(
      NotFoundError,
    );
  });

  it('filters products accurately on search term including multi-word tokens', async () => {
    const service = new CatalogService(provider);

    const jacketResults = await service.searchProducts('jacket');
    expect(jacketResults.total).toBe(4);
    expect(jacketResults.products.map((p) => p.id)).toEqual([3, 17, 16, 15]);
    expect(
      jacketResults.products.every((p) =>
        `${p.title} ${p.description} ${p.category.name}`
          .toLowerCase()
          .includes('jacket'),
      ),
    ).toBe(true);

    const mensJacketResults = await service.searchProducts('mens jacket');
    expect(mensJacketResults.total).toBe(1);
    expect(mensJacketResults.products[0].id).toBe(3);

    // Ensure "ring" matches actual rings without false-matching "spring" or "wearing"
    const ringResults = await service.searchProducts('ring');
    expect(ringResults.products.map((p) => p.id)).toEqual([6, 7]);

    const noMatches = await service.searchProducts('xylophone-unobtainium');
    expect(noMatches.total).toBe(0);
    expect(noMatches.products).toEqual([]);
  });

  it('returns product detail with related items excluding itself', async () => {
    const service = new CatalogService(provider);
    const detail = await service.getProductDetail(11);

    expect(detail.product.id).toBe(11);
    expect(detail.related.length).toBeGreaterThan(0);
    expect(detail.related.every((p) => p.id !== 11)).toBe(true);
    expect(
      detail.related.every((p) => p.category.slug === detail.product.category.slug),
    ).toBe(true);
  });
});
