import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { loadConfig, type AppConfig } from './config/env.js';
import { NotFoundError } from './domain/errors.js';
import type { EmailProvider } from './domain/ports/emailProvider.js';
import type { ProductCatalogProvider } from './domain/ports/productCatalog.js';
import { CatalogService } from './domain/services/catalogService.js';
import { EnquiryService } from './domain/services/enquiryService.js';
import { FakeStoreProductProvider } from './infrastructure/catalog/fakeStoreProvider.js';
import { LocalSeedProductProvider } from './infrastructure/catalog/localSeedProvider.js';
import { LocalOutboxEmailProvider } from './infrastructure/email/localOutboxEmailProvider.js';
import { SmtpEmailProvider } from './infrastructure/email/smtpEmailProvider.js';
import { createErrorHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimiter.js';
import { createCatalogRouter } from './routes/catalog.js';
import { createDevInboxRouter } from './routes/devInbox.js';
import { createEnquiriesRouter } from './routes/enquiries.js';
import { createHealthRouter } from './routes/health.js';

export interface AppDependencies {
  config?: AppConfig;
  catalogProvider?: ProductCatalogProvider;
  emailProvider?: EmailProvider;
}

function createDefaultCatalogProvider(config: AppConfig): ProductCatalogProvider {
  const localSeed = new LocalSeedProductProvider();
  if (config.productProvider === 'local') {
    return localSeed;
  }

  return new FakeStoreProductProvider({
    baseUrl: config.fakeStoreApiUrl,
    cacheTtlMs: config.catalogCacheTtlMs,
    fallbackProvider: config.catalogFallbackToSeed ? localSeed : undefined,
  });
}

function createDefaultEmailProvider(config: AppConfig): EmailProvider {
  if (config.smtp) {
    return new SmtpEmailProvider(config.smtp);
  }

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const persistFilePath =
    config.nodeEnv === 'test'
      ? undefined
      : path.resolve(__dirname, '../../.local-inbox/emails.json');

  return new LocalOutboxEmailProvider({
    persistFilePath,
    quiet: config.nodeEnv === 'test',
  });
}

export function createApp(deps: AppDependencies = {}): {
  app: Express;
  config: AppConfig;
  catalogProvider: ProductCatalogProvider;
  emailProvider: EmailProvider;
} {
  const config = deps.config ?? loadConfig();
  const catalogProvider =
    deps.catalogProvider ?? createDefaultCatalogProvider(config);
  const emailProvider = deps.emailProvider ?? createDefaultEmailProvider(config);

  const catalogService = new CatalogService(
    catalogProvider,
    config.featuredProductIds,
  );
  const enquiryService = new EnquiryService(
    catalogProvider,
    emailProvider,
    config.salesInboxEmail,
    config.emailFrom,
  );

  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    }),
  );
  app.use(express.json({ limit: '64kb' }));

  const enquiryRateLimiter =
    config.nodeEnv === 'test'
      ? undefined
      : createRateLimiter({ windowMs: 60_000, maxRequests: 20 });

  app.use(
    '/api',
    createHealthRouter({
      catalogProviderName: catalogProvider.name,
      emailProviderName: emailProvider.name,
      devInboxEnabled: config.enableDevInbox,
    }),
  );
  app.use('/api', createCatalogRouter(catalogService));
  app.use('/api', createEnquiriesRouter(enquiryService, enquiryRateLimiter));

  if (config.enableDevInbox) {
    app.use(
      '/api',
      createDevInboxRouter({
        emailProvider,
        salesInboxEmail: config.salesInboxEmail,
      }),
    );
  }

  app.use((_req, _res, next) => {
    next(new NotFoundError('The requested endpoint does not exist.'));
  });

  app.use(createErrorHandler(config.nodeEnv === 'production'));

  return { app, config, catalogProvider, emailProvider };
}
