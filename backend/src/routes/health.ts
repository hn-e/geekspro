import { Router } from 'express';

export function createHealthRouter(deps: {
  catalogProviderName: string;
  emailProviderName: string;
  devInboxEnabled: boolean;
}): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      providers: {
        catalog: deps.catalogProviderName,
        email: deps.emailProviderName,
      },
      devInboxEnabled: deps.devInboxEnabled,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
