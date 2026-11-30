import { Router } from 'express';
import { z } from 'zod';
import type { CatalogService } from '../domain/services/catalogService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const ProductIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Product ID must be a positive integer'),
});

export function createCatalogRouter(catalogService: CatalogService): Router {
  const router = Router();

  router.get(
    '/products/featured',
    asyncHandler(async (_req, res) => {
      const payload = await catalogService.getFeaturedProducts(5);
      res.json(payload);
    }),
  );

  router.get(
    '/categories',
    asyncHandler(async (_req, res) => {
      const payload = await catalogService.getCategories();
      res.json(payload);
    }),
  );

  router.get(
    '/categories/:slug',
    asyncHandler(async (req, res) => {
      const payload = await catalogService.getCategoryDetail(req.params.slug);
      res.json(payload);
    }),
  );

  router.get(
    '/products',
    asyncHandler(async (req, res) => {
      const query = typeof req.query.q === 'string' ? req.query.q : '';
      const payload = await catalogService.searchProducts(query);
      res.json(payload);
    }),
  );

  router.get(
    '/products/:id',
    asyncHandler(async (req, res) => {
      const { id } = ProductIdParamSchema.parse(req.params);
      const payload = await catalogService.getProductDetail(id);
      res.json(payload);
    }),
  );

  return router;
}
