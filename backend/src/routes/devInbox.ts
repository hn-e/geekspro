import { Router } from 'express';
import type { EmailProvider } from '../domain/ports/emailProvider.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export function createDevInboxRouter(deps: {
  emailProvider: EmailProvider;
  salesInboxEmail: string;
}): Router {
  const router = Router();

  router.get(
    '/dev/inbox',
    asyncHandler(async (_req, res) => {
      const emails = deps.emailProvider.listSentEmails
        ? await deps.emailProvider.listSentEmails()
        : [];

      res.json({
        salesInboxEmail: deps.salesInboxEmail,
        deliveryMode: deps.emailProvider.deliveryMode,
        emails,
      });
    }),
  );

  router.delete(
    '/dev/inbox',
    asyncHandler(async (_req, res) => {
      if (deps.emailProvider.clearSentEmails) {
        await deps.emailProvider.clearSentEmails();
      }
      res.status(204).send();
    }),
  );

  return router;
}
