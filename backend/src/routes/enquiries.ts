import { EnquiryRequestSchema } from '@catalogue/shared';
import { Router, type RequestHandler } from 'express';
import type { EnquiryService } from '../domain/services/enquiryService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export function createEnquiriesRouter(
  enquiryService: EnquiryService,
  rateLimiter?: RequestHandler,
): Router {
  const router = Router();
  const middlewares: RequestHandler[] = rateLimiter ? [rateLimiter] : [];

  router.post(
    '/enquiries',
    ...middlewares,
    asyncHandler(async (req, res) => {
      const input = EnquiryRequestSchema.parse(req.body);
      const confirmation = await enquiryService.submitEnquiry(input);
      res.status(201).json(confirmation);
    }),
  );

  return router;
}
