import { describe, expect, it, vi } from 'vitest';
import { UpstreamError } from '../src/domain/errors.js';
import { FakeStoreProductProvider } from '../src/infrastructure/catalog/fakeStoreProvider.js';
import { LocalSeedProductProvider } from '../src/infrastructure/catalog/localSeedProvider.js';

const SAMPLE_RAW = [
  {
    id: 5,
    title: 'Dragon Bracelet',
    price: 695,
    description: 'Handcrafted silver and gold bracelet.',
    category: 'jewelery',
    image: 'https://fakestoreapi.com/img/71pWzhdJNwL._AC_UL640_QL65_ML3_t.png',
    rating: { rate: 4.6, count: 400 },
  },
  {
    id: 3,
    title: 'Mens Cotton Jacket',
    price: 55.99,
    description: 'Warm outerwear jacket.',
    category: "men's clothing",
    image: 'https://fakestoreapi.com/img/71li-ujtlUL._AC_UX679_t.png',
    rating: { rate: 4.7, count: 500 },
  },
];

describe('FakeStoreProductProvider', () => {
  it('normalizes category names, slugs, and SKUs and caches repeated fetches', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(SAMPLE_RAW), { status: 200 }),
    );

    const provider = new FakeStoreProductProvider({
      baseUrl: 'https://fakestoreapi.com',
      cacheTtlMs: 60_000,
      fetchFn: fetchMock,
    });

    const [firstCall, secondCall] = await Promise.all([
      provider.getAllProducts(),
      provider.getAllProducts(),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(firstCall).toHaveLength(2);
    expect(secondCall).toHaveLength(2);

    expect(firstCall[0].category).toEqual({
      slug: 'jewelery',
      name: 'Jewellery',
    });
    expect(firstCall[1].category).toEqual({
      slug: 'mens-clothing',
      name: "Men's Clothing",
    });
    expect(firstCall[1].sku).toBe('MRD-0003');
  });

  it('returns null when Fake Store responds with empty body or null for missing ID', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('', { status: 200 }))
      .mockResolvedValueOnce(new Response('null', { status: 200 }));

    const provider = new FakeStoreProductProvider({
      baseUrl: 'https://fakestoreapi.com',
      fetchFn: fetchMock,
    });

    await expect(provider.getProductById(999)).resolves.toBeNull();
    await expect(provider.getProductById(998)).resolves.toBeNull();
  });

  it('uses fallbackProvider when upstream fails and fallback is configured', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error('Network down'));

    const provider = new FakeStoreProductProvider({
      baseUrl: 'https://fakestoreapi.com',
      fetchFn: fetchMock,
      fallbackProvider: new LocalSeedProductProvider(),
    });

    const products = await provider.getAllProducts();
    expect(products.length).toBeGreaterThan(0);
  });

  it('throws UpstreamError when upstream fails and no fallback is configured', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('Server Error', { status: 503 }));

    const provider = new FakeStoreProductProvider({
      baseUrl: 'https://fakestoreapi.com',
      fetchFn: fetchMock,
    });

    await expect(provider.getAllProducts()).rejects.toThrow(UpstreamError);
  });
});
