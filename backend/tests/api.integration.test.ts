import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { LocalSeedProductProvider } from '../src/infrastructure/catalog/localSeedProvider.js';
import { LocalOutboxEmailProvider } from '../src/infrastructure/email/localOutboxEmailProvider.js';

function createTestServer() {
  const config = loadConfig({
    NODE_ENV: 'test',
    PORT: '4000',
    FEATURED_PRODUCT_IDS: '14,11,9,17,3',
    ENABLE_DEV_INBOX: 'true',
  });

  return createApp({
    config,
    catalogProvider: new LocalSeedProductProvider(),
    emailProvider: new LocalOutboxEmailProvider({ quiet: true }),
  });
}

describe('API integration routes', () => {
  it('GET /api/health returns ok and active provider names', async () => {
    const { app } = createTestServer();
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.providers).toEqual({
      catalog: 'local-seed',
      email: 'local-outbox',
    });
  });

  it('GET /api/products/featured returns the 5 configured featured products', async () => {
    const { app } = createTestServer();
    const res = await request(app).get('/api/products/featured');

    expect(res.status).toBe(200);
    expect(res.body.curationMode).toBe('configured');
    expect(res.body.products).toHaveLength(5);
    expect(res.body.products.map((p: { id: number }) => p.id)).toEqual([
      14, 11, 9, 17, 3,
    ]);
  });

  it('GET /api/categories and /api/categories/:slug serve organized category views', async () => {
    const { app } = createTestServer();

    const listRes = await request(app).get('/api/categories');
    expect(listRes.status).toBe(200);
    expect(listRes.body.categories).toHaveLength(4);

    const detailRes = await request(app).get('/api/categories/mens-clothing');
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.category.name).toBe("Men's Clothing");
    expect(detailRes.body.topRated).toHaveLength(2);
    expect(detailRes.body.additional).toHaveLength(2);

    const missingRes = await request(app).get('/api/categories/unknown');
    expect(missingRes.status).toBe(404);
  });

  it('GET /api/products?q=jacket filters matching products and /api/products/:id handles validation', async () => {
    const { app } = createTestServer();

    const searchRes = await request(app).get('/api/products?q=jacket');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.total).toBe(4);

    const detailRes = await request(app).get('/api/products/3');
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.product.title).toContain('Mens Cotton Jacket');

    const badIdRes = await request(app).get('/api/products/not-a-number');
    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/enquiries validates inputs, dispatches email, and records it in dev inbox', async () => {
    const { app } = createTestServer();

    const invalidRes = await request(app).post('/api/enquiries').send({
      productId: 3,
      name: 'A',
      email: 'invalid-email',
    });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');
    expect(invalidRes.body.error.details).toHaveProperty('name');
    expect(invalidRes.body.error.details).toHaveProperty('email');

    const validRes = await request(app).post('/api/enquiries').send({
      productId: 3,
      name: 'Jordan Lee',
      email: 'jordan@example.com',
      quantity: 3,
      message: 'Please send bulk pricing.',
    });
    expect(validRes.status).toBe(201);
    expect(validRes.body.message).toContain('Thank you, Jordan Lee');
    expect(validRes.body.deliveryMode).toBe('local-inbox');

    const inboxRes = await request(app).get('/api/dev/inbox');
    expect(inboxRes.status).toBe(200);
    expect(inboxRes.body.emails).toHaveLength(1);
    expect(inboxRes.body.emails[0].replyTo).toBe('jordan@example.com');
  });
});
