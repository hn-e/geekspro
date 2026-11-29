import type { Category, Product } from '@catalogue/shared';
import { z } from 'zod';

export const RawCatalogItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  price: z.number().nonnegative(),
  description: z.string().default(''),
  category: z.string().min(1),
  image: z.string().url(),
  rating: z
    .object({
      rate: z.number().min(0).max(5).default(0),
      count: z.number().int().nonnegative().default(0),
    })
    .default({ rate: 0, count: 0 }),
});

export type RawCatalogItem = z.infer<typeof RawCatalogItemSchema>;

const CATEGORY_MAP: Record<string, Category> = {
  electronics: { slug: 'electronics', name: 'Electronics' },
  jewelery: { slug: 'jewelery', name: 'Jewellery' },
  "men's clothing": { slug: 'mens-clothing', name: "Men's Clothing" },
  "women's clothing": { slug: 'womens-clothing', name: "Women's Clothing" },
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toTitleCase(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function normalizeCategory(rawCategory: string): Category {
  const key = rawCategory.trim().toLowerCase();
  const mapped = CATEGORY_MAP[key];
  if (mapped) return mapped;

  return {
    slug: slugify(key) || 'general',
    name: toTitleCase(rawCategory),
  };
}

export function normalizeProduct(raw: RawCatalogItem): Product {
  return {
    id: raw.id,
    slug: slugify(raw.title) || `product-${raw.id}`,
    sku: `MRD-${String(raw.id).padStart(4, '0')}`,
    title: raw.title.trim(),
    price: Number(raw.price.toFixed(2)),
    currency: 'USD',
    description: raw.description.trim(),
    category: normalizeCategory(raw.category),
    image: raw.image,
    rating: {
      rate: Number(raw.rating.rate.toFixed(1)),
      count: raw.rating.count,
    },
  };
}
