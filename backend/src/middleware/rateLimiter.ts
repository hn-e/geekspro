import type { RequestHandler } from 'express';
import { TooManyRequestsError } from '../domain/errors.js';

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
}): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const current = hits.get(key);

    if (!current || current.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (current.count >= options.maxRequests) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((current.resetAt - now) / 1000),
      );
      res.setHeader('Retry-After', String(retryAfterSeconds));
      next(new TooManyRequestsError());
      return;
    }

    current.count += 1;
    next();
  };
}
