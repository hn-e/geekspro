import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load optional .env from backend/ or repository root without failing if absent.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const booleanFromEnv = z
  .string()
  .optional()
  .transform((val) => {
    if (val === undefined || val === '') return undefined;
    return val.toLowerCase() === 'true' || val === '1';
  });

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  PRODUCT_PROVIDER: z.enum(['fakestore', 'local']).default('fakestore'),
  FAKESTORE_API_URL: z.string().url().default('https://fakestoreapi.com'),
  CATALOG_CACHE_TTL_MS: z.coerce.number().int().nonnegative().default(300_000),
  CATALOG_FALLBACK_TO_SEED: booleanFromEnv.transform((v) => v ?? true),
  FEATURED_PRODUCT_IDS: z
    .string()
    .optional()
    .transform((raw) => {
      if (!raw || !raw.trim()) return [];
      return raw
        .split(',')
        .map((item) => Number.parseInt(item.trim(), 10))
        .filter((num) => Number.isInteger(num) && num > 0);
    }),
  SALES_INBOX_EMAIL: z.string().email().default('sales@meridiancatalogue.example'),
  EMAIL_FROM: z.string().email().default('noreply@meridiancatalogue.example'),
  ENABLE_DEV_INBOX: booleanFromEnv,
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: booleanFromEnv.transform((v) => v ?? false),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
});

export interface AppConfig {
  port: number;
  nodeEnv: 'development' | 'test' | 'production';
  corsOrigins: string[];
  productProvider: 'fakestore' | 'local';
  fakeStoreApiUrl: string;
  catalogCacheTtlMs: number;
  catalogFallbackToSeed: boolean;
  featuredProductIds: number[];
  salesInboxEmail: string;
  emailFrom: string;
  enableDevInbox: boolean;
  smtp: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
  } | null;
}

export function loadConfig(rawEnv: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = EnvSchema.parse(rawEnv);
  const corsOrigins = parsed.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const enableDevInbox =
    parsed.ENABLE_DEV_INBOX ?? parsed.NODE_ENV !== 'production';

  const smtpHost = parsed.SMTP_HOST.trim();

  return {
    port: parsed.PORT,
    nodeEnv: parsed.NODE_ENV,
    corsOrigins,
    productProvider: parsed.PRODUCT_PROVIDER,
    fakeStoreApiUrl: parsed.FAKESTORE_API_URL.replace(/\/+$/, ''),
    catalogCacheTtlMs: parsed.CATALOG_CACHE_TTL_MS,
    catalogFallbackToSeed: parsed.CATALOG_FALLBACK_TO_SEED,
    featuredProductIds: parsed.FEATURED_PRODUCT_IDS,
    salesInboxEmail: parsed.SALES_INBOX_EMAIL,
    emailFrom: parsed.EMAIL_FROM,
    enableDevInbox,
    smtp: smtpHost
      ? {
          host: smtpHost,
          port: parsed.SMTP_PORT,
          secure: parsed.SMTP_SECURE,
          user: parsed.SMTP_USER,
          pass: parsed.SMTP_PASS,
        }
      : null,
  };
}
