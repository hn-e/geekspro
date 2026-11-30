import type { Product } from '@catalogue/shared';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';

const MOCK_PRODUCTS: Product[] = [
  {
    id: 1,
    slug: 'alpha-jacket',
    sku: 'MRD-0001',
    title: 'Alpha Outdoor Jacket',
    price: 89.99,
    currency: 'USD',
    description: 'Weather-resistant hiking jacket.',
    category: { slug: 'mens-clothing', name: "Men's Clothing" },
    image: 'https://example.com/1.png',
    rating: { rate: 4.9, count: 310 },
  },
  {
    id: 2,
    slug: 'beta-shirt',
    sku: 'MRD-0002',
    title: 'Beta Cotton Shirt',
    price: 29.5,
    currency: 'USD',
    description: 'Breathable everyday shirt.',
    category: { slug: 'mens-clothing', name: "Men's Clothing" },
    image: 'https://example.com/2.png',
    rating: { rate: 3.8, count: 95 },
  },
  {
    id: 3,
    slug: 'gamma-monitor',
    sku: 'MRD-0003',
    title: 'Gamma 4K Monitor',
    price: 499,
    currency: 'USD',
    description: 'Crisp studio display.',
    category: { slug: 'electronics', name: 'Electronics' },
    image: 'https://example.com/3.png',
    rating: { rate: 4.8, count: 220 },
  },
  {
    id: 4,
    slug: 'delta-ssd',
    sku: 'MRD-0004',
    title: 'Delta NVMe SSD 1TB',
    price: 99,
    currency: 'USD',
    description: 'High-speed internal drive.',
    category: { slug: 'electronics', name: 'Electronics' },
    image: 'https://example.com/4.png',
    rating: { rate: 4.6, count: 180 },
  },
  {
    id: 5,
    slug: 'epsilon-cable',
    sku: 'MRD-0005',
    title: 'Epsilon Braided USB-C Cable',
    price: 19,
    currency: 'USD',
    description: 'Durable charging cable.',
    category: { slug: 'electronics', name: 'Electronics' },
    image: 'https://example.com/5.png',
    rating: { rate: 3.7, count: 60 },
  },
  {
    id: 6,
    slug: 'zeta-bracelet',
    sku: 'MRD-0006',
    title: 'Zeta Silver Bracelet',
    price: 149,
    currency: 'USD',
    description: 'Handcrafted sterling silver piece.',
    category: { slug: 'jewelery', name: 'Jewellery' },
    image: 'https://example.com/6.png',
    rating: { rate: 4.7, count: 140 },
  },
];

function createFetchMock() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl = typeof input === 'string' ? input : input.toString();
    const url = new URL(rawUrl, 'http://localhost');

    if (url.pathname === '/api/health') {
      return new Response(
        JSON.stringify({
          status: 'ok',
          devInboxEnabled: true,
          providers: { catalog: 'local-seed', email: 'local-outbox' },
        }),
        { status: 200 },
      );
    }

    if (url.pathname === '/api/dev/inbox') {
      return new Response(
        JSON.stringify({
          salesInboxEmail: 'sales@meridian.test',
          deliveryMode: 'local-inbox',
          emails: [],
        }),
        { status: 200 },
      );
    }

    if (url.pathname === '/api/categories') {
      return new Response(
        JSON.stringify({
          categories: [
            { slug: 'electronics', name: 'Electronics', productCount: 3 },
            { slug: 'jewelery', name: 'Jewellery', productCount: 1 },
            { slug: 'mens-clothing', name: "Men's Clothing", productCount: 2 },
          ],
        }),
        { status: 200 },
      );
    }

    if (url.pathname === '/api/products/featured') {
      const top5 = [...MOCK_PRODUCTS]
        .sort((a, b) => b.rating.rate - a.rating.rate)
        .slice(0, 5);
      return new Response(
        JSON.stringify({ products: top5, curationMode: 'top-rated' }),
        { status: 200 },
      );
    }

    if (url.pathname === '/api/categories/electronics') {
      const electronics = MOCK_PRODUCTS.filter(
        (p) => p.category.slug === 'electronics',
      );
      return new Response(
        JSON.stringify({
          category: { slug: 'electronics', name: 'Electronics' },
          topRated: electronics.slice(0, 2),
          additional: electronics.slice(2),
          totalCount: electronics.length,
        }),
        { status: 200 },
      );
    }

    if (url.pathname === '/api/products') {
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      const matched = MOCK_PRODUCTS.filter((p) =>
        `${p.title} ${p.description} ${p.category.name}`
          .toLowerCase()
          .includes(q),
      );
      return new Response(
        JSON.stringify({ query: q, total: matched.length, products: matched }),
        { status: 200 },
      );
    }

    if (url.pathname.startsWith('/api/products/')) {
      const id = Number(url.pathname.split('/').pop());
      const product = MOCK_PRODUCTS.find((p) => p.id === id);
      if (!product) {
        return new Response(
          JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Not found' } }),
          { status: 404 },
        );
      }
      return new Response(
        JSON.stringify({ product, related: [] }),
        { status: 200 },
      );
    }

    if (url.pathname === '/api/enquiries' && init?.method === 'POST') {
      const body = JSON.parse(String(init.body)) as {
        productId: number;
        name: string;
      };
      return new Response(
        JSON.stringify({
          enquiryId: 'ENQ-TEST1234',
          productId: body.productId,
          productTitle: 'Alpha Outdoor Jacket',
          message: `Thank you, ${body.name}! Your enquiry for "Alpha Outdoor Jacket" has been received by our sales team.`,
          submittedAt: new Date().toISOString(),
          deliveryMode: 'local-inbox',
        }),
        { status: 201 },
      );
    }

    return new Response(JSON.stringify({ error: { message: 'Not handled' } }), {
      status: 404,
    });
  });
}

describe('Storefront acceptance flows', () => {
  let fetchMock: ReturnType<typeof createFetchMock>;

  beforeEach(() => {
    fetchMock = createFetchMock();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('renders 5 top-rated featured products on the home page', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Top Rated Featured Products/i }),
    ).toBeInTheDocument();

    expect(await screen.findByText('Alpha Outdoor Jacket')).toBeInTheDocument();
    expect(screen.getByText('Gamma 4K Monitor')).toBeInTheDocument();
    expect(screen.getByText('Zeta Silver Bracelet')).toBeInTheDocument();
    expect(screen.getByText('Delta NVMe SSD 1TB')).toBeInTheDocument();
    expect(screen.getByText('Beta Cotton Shirt')).toBeInTheDocument();
    expect(screen.queryByText('Epsilon Braided USB-C Cable')).not.toBeInTheDocument();
  });

  it('displays top-rated and additional products when clicking a category link', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const categoryNavLink = await screen.findByRole('link', {
      name: 'Electronics',
    });
    await user.click(categoryNavLink);

    expect(
      await screen.findByRole('heading', { name: /Top Rated in Electronics/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /More in Electronics/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Gamma 4K Monitor')).toBeInTheDocument();
    expect(screen.getByText('Epsilon Braided USB-C Cable')).toBeInTheDocument();
  });

  it('filters to matching products when entering a search term and clicking Search', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const searchInput = await screen.findByRole('searchbox', {
      name: /Search products/i,
    });
    await user.type(searchInput, 'jacket');
    await user.click(screen.getByRole('button', { name: /^Search$/i }));

    expect(
      await screen.findByRole('heading', { name: /Search results for "jacket"/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Alpha Outdoor Jacket')).toBeInTheDocument();
    expect(screen.queryByText('Gamma 4K Monitor')).not.toBeInTheDocument();
  });

  it('opens product details on tile click and completes the enquiry flow with Thank you message', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const productLink = await screen.findByRole('link', {
      name: /Alpha Outdoor Jacket/i,
    });
    await user.click(productLink);

    expect(
      await screen.findByRole('heading', { name: 'Alpha Outdoor Jacket' }),
    ).toBeInTheDocument();

    const enquireButton = screen.getByRole('button', { name: /Enquire/i });
    await user.click(enquireButton);

    // Attempt empty submission first to verify validation feedback
    await user.click(screen.getByRole('button', { name: /Submit Enquiry/i }));
    expect(
      await screen.findByText(/Please enter your name/i),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Full Name/i), 'Alex Taylor');
    await user.type(screen.getByLabelText(/Email Address/i), 'alex@example.com');
    await user.type(
      screen.getByLabelText(/Questions or Delivery Notes/i),
      'Interested in bulk pricing.',
    );

    await user.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    expect(
      await screen.findByRole('heading', { name: /Thank you for your enquiry/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/ENQ-TEST1234/)).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/enquiries',
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });
});
