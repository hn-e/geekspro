import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../domain/errors.js';

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void handler(req, res, next).catch(next);
  };
}

export function createErrorHandler(isProduction: boolean) {
  return (
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
  ): void => {
    if (err instanceof ZodError) {
      const details: Record<string, string[]> = {};
      for (const issue of err.issues) {
        const key = issue.path.join('.') || 'body';
        details[key] = details[key] ?? [];
        details[key].push(issue.message);
      }

      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Please check the submitted fields and try again.',
          details,
        },
      });
      return;
    }

    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      });
      return;
    }

    console.error('[UnhandledError]', err);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: isProduction
          ? 'An unexpected error occurred.'
          : err instanceof Error
            ? err.message
            : 'An unexpected error occurred.',
      },
    });
  };
}
